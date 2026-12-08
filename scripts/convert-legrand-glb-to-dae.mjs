import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const draco3d = require('C:/Users/adel/.gemini/antigravity/brain/f4541922-c8c7-4d2f-b7df-79fe7a790661/scratch/draco-tools/node_modules/draco3dgltf');

const SRC_DIR = path.resolve('android-filament/app/src/main/assets/models/legrand');
const OUT_DIR = path.resolve('unity/ElectricalLab3D/Assets/Models/Legrand');
fs.mkdirSync(OUT_DIR, { recursive: true });

const decoderModule = await draco3d.createDecoderModule({});

function readAccessorArray(g, bin, accIdx) {
  const acc = g.accessors[accIdx];
  const bv = g.bufferViews[acc.bufferView];
  const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const compCount = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : acc.type === 'VEC4' ? 4 : 1;
  const count = acc.count * compCount;
  const buf = bin.subarray(byteOffset, byteOffset + count * 4);
  if (acc.componentType === 5126) {
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) out[i] = buf.readFloatLE(i * 4);
    return out;
  }
  if (acc.componentType === 5123) {
    const u16 = new Uint16Array(count);
    for (let i = 0; i < count; i++) u16[i] = bin.readUInt16LE(byteOffset + i * 2);
    return u16;
  }
  if (acc.componentType === 5125) {
    const u32 = new Uint32Array(count);
    for (let i = 0; i < count; i++) u32[i] = bin.readUInt32LE(byteOffset + i * 4);
    return u32;
  }
  if (acc.componentType === 5121) {
    return new Uint8Array(bin.subarray(byteOffset, byteOffset + count));
  }
  return new Float32Array(0);
}

function decodeDracoPrimitive(g, bin, dracoExt) {
  const bv = g.bufferViews[dracoExt.bufferView];
  const encoded = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
  const decoder = new decoderModule.Decoder();
  const buffer = new decoderModule.DecoderBuffer();
  buffer.Init(new Int8Array(encoded), encoded.byteLength);

  const geomType = decoder.GetEncodedGeometryType(buffer);
  const mesh = new decoderModule.Mesh();
  const status = geomType === decoderModule.TRIANGULAR_MESH
    ? decoder.DecodeBufferToMesh(buffer, mesh)
    : null;
  if (!status || !status.ok()) {
    decoderModule.destroy(mesh);
    decoderModule.destroy(buffer);
    decoderModule.destroy(decoder);
    throw new Error('Draco decode failed');
  }

  const numPts = mesh.num_points();
  const numFaces = mesh.num_faces();

  const posId = dracoExt.attributes.POSITION !== undefined
    ? dracoExt.attributes.POSITION
    : decoder.GetAttributeId(mesh, decoderModule.POSITION);
  const posAttr = decoder.GetAttributeByUniqueId(mesh, posId);
  const posArr = new decoderModule.DracoFloat32Array();
  decoder.GetAttributeFloatForAllPoints(mesh, posAttr, posArr);
  const pos = new Float32Array(numPts * 3);
  for (let i = 0; i < numPts * 3; i++) pos[i] = posArr.GetValue(i);
  decoderModule.destroy(posArr);

  let norm = null;
  const normId = dracoExt.attributes.NORMAL !== undefined
    ? dracoExt.attributes.NORMAL
    : decoder.GetAttributeId(mesh, decoderModule.NORMAL);
  if (normId >= 0) {
    const normAttr = decoder.GetAttributeByUniqueId(mesh, normId);
    if (normAttr) {
      const normArr = new decoderModule.DracoFloat32Array();
      decoder.GetAttributeFloatForAllPoints(mesh, normAttr, normArr);
      norm = new Float32Array(numPts * 3);
      for (let i = 0; i < numPts * 3; i++) norm[i] = normArr.GetValue(i);
      decoderModule.destroy(normArr);
    }
  }

  const indices = new Uint32Array(numFaces * 3);
  const face = new decoderModule.DracoInt32Array();
  for (let f = 0; f < numFaces; f++) {
    decoder.GetFaceFromMesh(mesh, f, face);
    indices[f * 3] = face.GetValue(0);
    indices[f * 3 + 1] = face.GetValue(1);
    indices[f * 3 + 2] = face.GetValue(2);
  }
  decoderModule.destroy(face);
  decoderModule.destroy(mesh);
  decoderModule.destroy(buffer);
  decoderModule.destroy(decoder);

  return { pos, norm, indices };
}

function mat4FromNode(n) {
  if (n.matrix) return n.matrix;
  const t = n.translation || [0, 0, 0];
  const r = n.rotation || [0, 0, 0, 1];
  const s = n.scale || [1, 1, 1];
  const [x, y, z, w] = r;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return [
    (1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1
  ];
}
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function xfPos(m, x, y, z) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}
function xfNorm(m, x, y, z) {
  const nx = m[0] * x + m[4] * y + m[8] * z;
  const ny = m[1] * x + m[5] * y + m[9] * z;
  const nz = m[2] * x + m[6] * y + m[10] * z;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

function classifyMaterial(mat) {
  const pbr = mat?.pbrMetallicRoughness || {};
  const col = pbr.baseColorFactor || [0.88, 0.89, 0.91, 1.0];
  const lum = 0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2];
  const alpha = col[3] ?? 1.0;
  if (alpha < 0.95) return { id: 'Mat_Polycarbonate', col: [0.68, 0.80, 0.90, 0.36] };
  const isNeutral = Math.abs(col[0] - col[1]) < 0.05 && Math.abs(col[1] - col[2]) < 0.05;
  if (!isNeutral) {
    if (col[0] > 0.55 && col[1] < 0.35 && col[2] < 0.35) return { id: 'Mat_RedBadge', col: [0.85, 0.14, 0.12, 1.0] };
    if (col[1] > col[0] && col[1] > col[2]) return { id: 'Mat_EarthGreen', col: [0.16, 0.62, 0.32, 1.0] };
    if (col[0] > 0.65 && col[1] > 0.50 && col[2] < 0.35) return { id: 'Mat_Brass', col: [0.85, 0.66, 0.24, 1.0] };
    return { id: 'Mat_LegrandAccent', col };
  }
  if (lum <= 0.30) return { id: 'Mat_DarkPolymer', col: [0.18, 0.20, 0.23, 1.0] };
  if (lum > 0.30 && lum < 0.72) return { id: 'Mat_Steel', col: [0.76, 0.78, 0.82, 1.0] };
  return { id: 'Mat_RAL7035', col: [0.92, 0.93, 0.95, 1.0] };
}

function collectGroups(g, bin) {
  const groups = { main: new Map(), handle: new Map() };
  const addTriBucket = (targetMap, matInfo) => {
    if (!targetMap.has(matInfo.id)) {
      targetMap.set(matInfo.id, { info: matInfo, pos: [], norm: [], tri: [] });
    }
    return targetMap.get(matInfo.id);
  };

  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const visit = (ni, pm, inHandle) => {
    const n = g.nodes[ni];
    const m = mul(pm, mat4FromNode(n));
    const isRcdHandle = g.nodes.some(x => x.name === 'rcd_dx3_411611_root') && n.mesh === 36;
    const nowHandle = inHandle || n.name === 'manetteB' || isRcdHandle;
    const targetMap = nowHandle ? groups.handle : groups.main;

    if (n.mesh !== undefined) {
      for (const p of g.meshes[n.mesh].primitives) {
        const matInfo = classifyMaterial(g.materials?.[p.material]);
        const bucket = addTriBucket(targetMap, matInfo);
        const draco = p.extensions?.KHR_draco_mesh_compression;
        let dec;
        if (draco) {
          dec = decodeDracoPrimitive(g, bin, draco);
        } else {
          const pos = readAccessorArray(g, bin, p.attributes.POSITION);
          const norm = p.attributes.NORMAL !== undefined ? readAccessorArray(g, bin, p.attributes.NORMAL) : null;
          const indices = p.indices !== undefined ? readAccessorArray(g, bin, p.indices) : null;
          dec = { pos, norm, indices };
        }
        const vCount = dec.pos.length / 3;
        const baseIdx = bucket.pos.length / 3;
        const scale = 10.0; // glTF meters -> Unity 100mm = 1.0 unit
        for (let i = 0; i < vCount; i++) {
          const wp = xfPos(m, dec.pos[i * 3], dec.pos[i * 3 + 1], dec.pos[i * 3 + 2]);
          // Rotate 180 deg in XZ / mirror X cleanly? Wait: in glTF (+X right, +Y up, +Z front), Collada Y_UP matches glTF right-handed!
          bucket.pos.push(-wp[0] * scale, wp[1] * scale, -wp[2] * scale);
          if (dec.norm) {
            const wn = xfNorm(m, dec.norm[i * 3], dec.norm[i * 3 + 1], dec.norm[i * 3 + 2]);
            bucket.norm.push(-wn[0], wn[1], -wn[2]);
          } else {
            bucket.norm.push(0, 0, 1);
          }
        }
        const idxCount = dec.indices ? dec.indices.length : vCount;
        for (let k = 0; k < idxCount; k++) {
          bucket.tri.push(baseIdx + (dec.indices ? dec.indices[k] : k));
        }
      }
    }
    for (const c of (n.children || [])) visit(c, m, nowHandle);
  };
  for (const r of (g.scenes?.[0]?.nodes || [0])) visit(r, I, false);
  return groups;
}

function buildMeshXml(geomId, bucketMap) {
  const pos = [], norm = [];
  let vBase = 0;
  const parts = [];
  for (const [matId, b] of bucketMap.entries()) {
    if (b.tri.length === 0) continue;
    for (let i = 0; i < b.pos.length; i++) pos.push(b.pos[i].toFixed(5));
    for (let i = 0; i < b.norm.length; i++) norm.push(b.norm[i].toFixed(5));
    const pIdx = [];
    for (let i = 0; i < b.tri.length; i++) pIdx.push(vBase + b.tri[i]);
    parts.push({ matId, count: b.tri.length / 3, pIdx });
    vBase += b.pos.length / 3;
  }
  const meshParts = parts.map(pt =>
    `        <triangles material="${pt.matId}" count="${pt.count}">\n` +
    `          <input semantic="VERTEX" source="#${geomId}-v" offset="0"/>\n` +
    `          <input semantic="NORMAL" source="#${geomId}-norm" offset="0"/>\n` +
    `          <p>${pt.pIdx.join(' ')}</p>\n` +
    `        </triangles>`
  ).join('\n');

  return {
    matIds: parts.map(p => p.matId),
    xml:
      `    <geometry id="${geomId}" name="${geomId}">\n` +
      `      <mesh>\n` +
      `        <source id="${geomId}-pos"><float_array id="${geomId}-pos-arr" count="${pos.length}">${pos.join(' ')}</float_array><technique_common><accessor source="#${geomId}-pos-arr" count="${pos.length / 3}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>\n` +
      `        <source id="${geomId}-norm"><float_array id="${geomId}-norm-arr" count="${norm.length}">${norm.join(' ')}</float_array><technique_common><accessor source="#${geomId}-norm-arr" count="${norm.length / 3}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>\n` +
      `        <vertices id="${geomId}-v"><input semantic="POSITION" source="#${geomId}-pos"/></vertices>\n` +
      meshParts + '\n' +
      `      </mesh>\n` +
      `    </geometry>`
  };
}

function writeCollada(name, groups) {
  const allMats = new Map();
  for (const map of [groups.main, groups.handle]) {
    for (const [id, b] of map.entries()) allMats.set(id, b.info);
  }

  const effectsXml = [...allMats.values()].map(m =>
    `    <effect id="${m.id}-fx"><profile_COMMON><technique sid="common"><phong>` +
    `<diffuse><color>${m.col[0].toFixed(3)} ${m.col[1].toFixed(3)} ${m.col[2].toFixed(3)} ${m.col[3].toFixed(3)}</color></diffuse>` +
    `</phong></technique></profile_COMMON></effect>`
  ).join('\n');
  const matsXml = [...allMats.values()].map(m =>
    `    <material id="${m.id}" name="${m.id}"><instance_effect url="#${m.id}-fx"/></material>`
  ).join('\n');

  const geometries = [];
  const sceneNodes = [];

  if (groups.main.size > 0) {
    const m = buildMeshXml(`${name}_body_geom`, groups.main);
    geometries.push(m.xml);
    const binds = m.matIds.map(id => `<instance_material symbol="${id}" target="#${id}"/>`).join('');
    sceneNodes.push(`      <node id="${name}_body" name="${name}_body"><instance_geometry url="#${name}_body_geom"><bind_material><technique_common>${binds}</technique_common></bind_material></instance_geometry></node>`);
  }
  if (groups.handle.size > 0) {
    // Re-center handle vertices around its CAD lever hinge so localRotation tilts the toggle cleanly
    let minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity, minX = Infinity, maxX = -Infinity;
    for (const b of groups.handle.values()) {
      for (let i = 0; i < b.pos.length; i += 3) {
        minX = Math.min(minX, b.pos[i]); maxX = Math.max(maxX, b.pos[i]);
        minY = Math.min(minY, b.pos[i + 1]); maxY = Math.max(maxY, b.pos[i + 1]);
        minZ = Math.min(minZ, b.pos[i + 2]); maxZ = Math.max(maxZ, b.pos[i + 2]);
      }
    }
    const px = (minX + maxX) * 0.5, py = (minY + maxY) * 0.5, pz = maxZ;
    for (const b of groups.handle.values()) {
      for (let i = 0; i < b.pos.length; i += 3) {
        b.pos[i] -= px; b.pos[i + 1] -= py; b.pos[i + 2] -= pz;
      }
    }
    const h = buildMeshXml(`${name}_handle_geom`, groups.handle);
    geometries.push(h.xml);
    const binds = h.matIds.map(id => `<instance_material symbol="${id}" target="#${id}"/>`).join('');
    sceneNodes.push(
      `      <node id="manetteB" name="manetteB"><translate>${px.toFixed(5)} ${py.toFixed(5)} ${pz.toFixed(5)}</translate>` +
      `<instance_geometry url="#${name}_handle_geom"><bind_material><technique_common>${binds}</technique_common></bind_material></instance_geometry></node>`
    );
  }

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/COLLADASchema" version="1.4.1">
  <asset><unit name="meter" meter="1.0"/><up_axis>Y_UP</up_axis></asset>
  <library_effects>
${effectsXml}
  </library_effects>
  <library_materials>
${matsXml}
  </library_materials>
  <library_geometries>
${geometries.join('\n')}
  </library_geometries>
  <library_visual_scenes>
    <visual_scene id="Scene" name="Scene">
${sceneNodes.join('\n')}
    </visual_scene>
  </library_visual_scenes>
  <scene><instance_visual_scene url="#Scene"/></scene>
</COLLADA>`;
  const outPath = path.join(OUT_DIR, `${name}.dae`);
  fs.writeFileSync(outPath, xml, 'utf8');
  return (fs.statSync(outPath).size / 1024).toFixed(1);
}

for (const file of fs.readdirSync(SRC_DIR).filter(f => f.endsWith('.glb'))) {
  const b = fs.readFileSync(path.join(SRC_DIR, file));
  const jlen = b.readUInt32LE(12);
  const g = JSON.parse(b.subarray(20, 20 + jlen).toString('utf8'));
  const bin = b.subarray(20 + jlen + 8);
  const groups = collectGroups(g, bin);
  const kb = writeCollada(file.replace('.glb', ''), groups);
  console.log('Exported Collada:', file.replace('.glb', '.dae'), kb + ' KB');
}
