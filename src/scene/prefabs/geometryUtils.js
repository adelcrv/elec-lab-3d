import * as THREE from '../../../vendor/three/build/three.module.js';

/**
 * Assigns world-aligned triplanar UV coordinates to planar/extruded box geometry
 * so grain & plastic micro-textures tile uniformly across board panels and enclosures.
 */
export function addTriplanarUVs(geo) {
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  if (!posAttr || !normAttr) return geo;
  const pos = posAttr.array;
  const norm = normAttr.array;
  const uvs = new Float32Array((pos.length / 3) * 2);
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
    const ax = Math.abs(norm[i]);
    const ay = Math.abs(norm[i + 1]);
    const az = Math.abs(norm[i + 2]);
    if (ax >= ay && ax >= az) {
      uvs[j] = pos[i + 2];
      uvs[j + 1] = pos[i + 1];
    } else if (ay >= ax && ay >= az) {
      uvs[j] = pos[i];
      uvs[j + 1] = pos[i + 2];
    } else {
      uvs[j] = pos[i];
      uvs[j + 1] = pos[i + 1];
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Creates a rounded stadium-pill solid ExtrudeGeometry centered at origin.
 */
export function createStadiumExtrudeGeo(wideMm, thickMm, lenMm, curveSegments = 10) {
  const r = Math.max(1.5, thickMm * 0.5);
  const halfFlat = Math.max(0.4, wideMm * 0.5 - r);
  const shape = new THREE.Shape();
  shape.absarc(halfFlat, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.absarc(-halfFlat, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lenMm,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.35,
    bevelSegments: 2,
    curveSegments
  });
  geo.translate(0, 0, -lenMm * 0.5);
  return geo;
}

/**
 * Creates a hollow stadium-pill ring collar ExtrudeGeometry.
 */
export function createStadiumRingGeo(wideMm, thickMm, ringThickness = 1.2, curveSegments = 10) {
  const rOut = Math.max(2.0, thickMm * 0.5);
  const halfFlat = Math.max(0.4, wideMm * 0.5 - rOut);
  const shape = new THREE.Shape();
  shape.absarc(halfFlat, 0, rOut, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.absarc(-halfFlat, 0, rOut, Math.PI * 0.5, Math.PI * 1.5, false);
  shape.closePath();

  const rIn = Math.max(1.0, rOut - ringThickness);
  const hole = new THREE.Path();
  hole.absarc(halfFlat, 0, rIn, -Math.PI * 0.5, Math.PI * 0.5, false);
  hole.absarc(-halfFlat, 0, rIn, Math.PI * 0.5, Math.PI * 1.5, false);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.3, bevelEnabled: false, curveSegments });
  geo.translate(0, 0, -0.65);
  return geo;
}

/**
 * Shared chamfered orthogonal + semicircular hop-over CurvePath builder
 * used by both Lab 3D (`wiringManager.js`) and Workshop 3D (`workshopSceneBuilder.js`).
 */
export function buildChamferedOrthoCurve(pts, { cornerRadius = 3.6 } = {}) {
  const vectors = [];
  const arcFlags = [];
  for (const p of pts || []) {
    const v = new THREE.Vector3(p[0], p[1], p[2]);
    const isArc = p[3] === 'arc';
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) continue;
    if (vectors.length === 0 || vectors[vectors.length - 1].distanceTo(v) > 0.05) {
      vectors.push(v);
      arcFlags.push(isArc);
    }
  }
  if (vectors.length < 2) {
    return { curvePath: null, vectors, cornerCount: 0, hopCount: 0 };
  }

  const curvePath = new THREE.CurvePath();
  let cursor = vectors[0].clone();
  let cornerCount = 0;
  let hopCount = 0;

  for (let i = 1; i < vectors.length - 1; i++) {
    if (arcFlags[i]) {
      const arcPts = [vectors[i].clone()];
      let j = i + 1;
      while (j < vectors.length && arcFlags[j]) {
        arcPts.push(vectors[j].clone());
        j++;
      }
      if (cursor.distanceTo(arcPts[0]) > 0.05) {
        curvePath.add(new THREE.LineCurve3(cursor, arcPts[0]));
      }
      if (arcPts.length >= 2) {
        curvePath.add(new THREE.CatmullRomCurve3(arcPts, false, 'centripetal', 0.5));
        hopCount += 1;
      }
      cursor = arcPts[arcPts.length - 1].clone();
      i = j - 1;
      continue;
    }

    const corner = vectors[i];
    const next = vectors[i + 1];
    const inVec = new THREE.Vector3().subVectors(corner, cursor);
    const outVec = new THREE.Vector3().subVectors(next, corner);
    const inLen = inVec.length();
    const outLen = outVec.length();
    if (inLen < 0.01 || outLen < 0.01) continue;

    inVec.normalize();
    outVec.normalize();
    const r = Math.min(cornerRadius, inLen * 0.42, outLen * 0.42);
    const pBefore = corner.clone().addScaledVector(inVec, -r);
    const pAfter = corner.clone().addScaledVector(outVec, r);

    if (cursor.distanceTo(pBefore) > 0.05) {
      curvePath.add(new THREE.LineCurve3(cursor, pBefore));
    }
    curvePath.add(new THREE.QuadraticBezierCurve3(pBefore, corner, pAfter));
    cornerCount += 1;
    cursor = pAfter;
  }

  const last = vectors[vectors.length - 1];
  if (cursor.distanceTo(last) > 0.05) {
    curvePath.add(new THREE.LineCurve3(cursor, last));
  }

  return { curvePath, vectors, cornerCount, hopCount };
}

/**
 * Merges static non-instanced meshes sharing material/shadow/attribute signature into one BufferGeometry,
 * flipping triangle winding order automatically when mirrored transforms have negative determinant (RoverKit bl()).
 */
export function mergeGroupGeometriesWithMirror(meshes, invRoot) {
  if (!meshes || meshes.length < 2) return null;
  const firstGeo = meshes[0].geometry;
  const hasNormal = Boolean(firstGeo.getAttribute('normal'));
  const hasUv = Boolean(firstGeo.getAttribute('uv'));
  const baked = [];
  let totalVerts = 0;
  const relMat = new THREE.Matrix4();

  for (let i = 0; i < meshes.length; i++) {
    relMat.multiplyMatrices(invRoot, meshes[i].matrixWorld);
    const det = relMat.determinant();
    if (Math.abs(det) < 1e-8) continue;
    const src = meshes[i].geometry;
    if (Boolean(src.getAttribute('normal')) !== hasNormal || Boolean(src.getAttribute('uv')) !== hasUv) continue;
    const g = src.index ? src.toNonIndexed() : src.clone();
    const pos = g.getAttribute('position');
    if (!pos || pos.count === 0) continue;

    g.applyMatrix4(relMat);
    if (det < 0) {
      const pArr = g.getAttribute('position').array;
      const nArr = hasNormal ? g.getAttribute('normal').array : null;
      const uArr = hasUv ? g.getAttribute('uv').array : null;
      for (let v = 0; v + 2 < pos.count; v += 3) {
        const b3 = (v + 1) * 3;
        const c3 = (v + 2) * 3;
        for (let k = 0; k < 3; k++) {
          const tmpP = pArr[b3 + k]; pArr[b3 + k] = pArr[c3 + k]; pArr[c3 + k] = tmpP;
          if (nArr) {
            const tmpN = nArr[b3 + k]; nArr[b3 + k] = nArr[c3 + k]; nArr[c3 + k] = tmpN;
          }
        }
        if (uArr) {
          const b2 = (v + 1) * 2;
          const c2 = (v + 2) * 2;
          for (let k = 0; k < 2; k++) {
            const tmpU = uArr[b2 + k]; uArr[b2 + k] = uArr[c2 + k]; uArr[c2 + k] = tmpU;
          }
        }
      }
    }
    totalVerts += pos.count;
    baked.push({ srcMesh: meshes[i], geo: g, count: pos.count });
  }
  if (baked.length < 2 || totalVerts === 0) return null;

  const posArr = new Float32Array(totalVerts * 3);
  const normArr = hasNormal ? new Float32Array(totalVerts * 3) : null;
  const uvArr = hasUv ? new Float32Array(totalVerts * 2) : null;
  let off3 = 0;
  let off2 = 0;
  for (let i = 0; i < baked.length; i++) {
    const { geo, count } = baked[i];
    posArr.set(geo.getAttribute('position').array.subarray(0, count * 3), off3);
    if (normArr) normArr.set(geo.getAttribute('normal').array.subarray(0, count * 3), off3);
    if (uvArr) uvArr.set(geo.getAttribute('uv').array.subarray(0, count * 2), off2);
    off3 += count * 3;
    off2 += count * 2;
    geo.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  if (normArr) merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  if (uvArr) merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  merged.computeBoundingSphere();
  return { merged, mergedMeshes: baked.map((b) => b.srcMesh) };
}

export function batchStaticGroup(rootGroup, excludeSet, allowRootHidden = false) {
  if (!rootGroup) return 0;
  rootGroup.updateMatrixWorld(true);
  const invRoot = rootGroup.matrixWorld.clone().invert();
  const buckets = new Map();
  const walk = (obj) => {
    if (!obj || excludeSet?.has(obj) || obj.userData?.noBatch) return;
    if (!obj.visible && !(allowRootHidden && obj === rootGroup)) return;
    if (obj.isInstancedMesh) return;
    if (obj.isMesh) {
      const mat = obj.material;
      const g = obj.geometry;
      if (
        obj.visible &&
        mat &&
        !Array.isArray(mat) &&
        mat.visible !== false &&
        g &&
        g.getAttribute('position')?.itemSize === 3 &&
        (!g.morphAttributes || Object.keys(g.morphAttributes).length === 0)
      ) {
        const hasN = g.getAttribute('normal') ? 1 : 0;
        const hasU = g.getAttribute('uv') ? 1 : 0;
        const key = `${mat.uuid}|${obj.renderOrder}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${hasN}${hasU}`;
        let list = buckets.get(key);
        if (!list) { list = []; buckets.set(key, list); }
        list.push(obj);
      }
    }
    const ch = obj.children;
    for (let i = 0; i < ch.length; i++) walk(ch[i]);
  };
  walk(rootGroup);

  let mergedBatches = 0;
  buckets.forEach((items) => {
    if (items.length < 2) return;
    const res = mergeGroupGeometriesWithMirror(items, invRoot);
    if (!res) return;
    const rep = items[0];
    const batchMesh = new THREE.Mesh(res.merged, rep.material);
    batchMesh.name = 'batched_static';
    batchMesh.castShadow = rep.castShadow;
    batchMesh.receiveShadow = rep.receiveShadow;
    batchMesh.renderOrder = rep.renderOrder;
    rootGroup.add(batchMesh);
    for (let i = 0; i < res.mergedMeshes.length; i++) {
      const m = res.mergedMeshes[i];
      if (m.parent) m.parent.remove(m);
    }
    mergedBatches++;
  });
  return mergedBatches;
}
