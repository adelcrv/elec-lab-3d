import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const SRC_MODEL = path.join(ROOT, 'disjoncteur_406771.js');
const UNITY_MODELS_DIR = path.join(ROOT, 'unity', 'ElectricalLab3D', 'Assets', 'Models');
const UNITY_TEX_DIR = path.join(ROOT, 'unity', 'ElectricalLab3D', 'Assets', 'Textures', 'Modelec');
const SRC_TEX_DIR = path.join(ROOT, 'textures', 'Modelec');

fs.mkdirSync(UNITY_MODELS_DIR, { recursive: true });
fs.mkdirSync(UNITY_TEX_DIR, { recursive: true });

const data = JSON.parse(fs.readFileSync(SRC_MODEL, 'utf8'));
const { vertices, normals, faces } = data;
const PIVOT = { x: 62.5, y: 41.5, z: 0 };

function triplanarUV(px, py, pz, nx, ny, nz) {
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
  if (ax >= ay && ax >= az) return [pz * 0.015, py * 0.015];
  if (ay >= ax && ay >= az) return [px * 0.015, pz * 0.015];
  return [px * 0.015, py * 0.015];
}

function buildObj(filename, targetMats, pivotShift) {
  const lines = [`# Exported from disjoncteur_406771.js (${filename})`, `mtllib breaker.mtl`];
  const groups = new Map();
  for (const m of targetMats) groups.set(m, []);

  let vCounter = 1;
  const vLines = [];
  const vtLines = [];
  const vnLines = [];

  for (let i = 0; i < faces.length; i += 8) {
    const vIdx = [faces[i + 1], faces[i + 2], faces[i + 3]];
    const matIdx = faces[i + 4];
    const nIdx = [faces[i + 5], faces[i + 6], faces[i + 7]];
    if (!groups.has(matIdx)) continue;

    const tri = [];
    for (let k = 0; k < 3; k++) {
      const vi = vIdx[k] * 3;
      const ni = nIdx[k] * 3;
      const vx = vertices[vi] - pivotShift.x;
      const vy = vertices[vi + 1] - pivotShift.y;
      const vz = vertices[vi + 2] - pivotShift.z;
      const nx = normals[ni];
      const ny = normals[ni + 1];
      const nz = normals[ni + 2];
      const [u, v] = triplanarUV(vx, vy, vz, nx, ny, nz);

      vLines.push(`v ${vx.toFixed(4)} ${vy.toFixed(4)} ${vz.toFixed(4)}`);
      vtLines.push(`vt ${u.toFixed(5)} ${v.toFixed(5)}`);
      vnLines.push(`vn ${nx.toFixed(5)} ${ny.toFixed(5)} ${nz.toFixed(5)}`);
      tri.push(`${vCounter}/${vCounter}/${vCounter}`);
      vCounter++;
    }
    groups.get(matIdx).push(`f ${tri.join(' ')}`);
  }

  lines.push(...vLines, ...vtLines, ...vnLines);
  for (const [matIdx, faceLines] of groups.entries()) {
    if (faceLines.length === 0) continue;
    lines.push(`g mat_${matIdx}`, `usemtl mat_${matIdx}`, ...faceLines);
  }
  const outPath = path.join(UNITY_MODELS_DIR, filename);
  fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
  return { outPath, tris: (vCounter - 1) / 3 };
}

const mtlContent = [
  '# Materials for Legrand DNX3 C10 Breaker',
  'newmtl mat_0',
  'Kd 0.80 0.84 0.88',
  'newmtl mat_1',
  'Kd 0.15 0.16 0.18',
  'newmtl mat_2',
  'Kd 0.96 0.97 0.98'
].join('\n') + '\n';
fs.writeFileSync(path.join(UNITY_MODELS_DIR, 'breaker.mtl'), mtlContent, 'utf8');

const bodyRes = buildObj('breaker_body.obj', [0, 2], { x: 0, y: 0, z: 0 });
const leverRes = buildObj('breaker_lever.obj', [1], PIVOT);

const modelecTextures = [
  'Modelec Matt White.jpg',
  'Modelec Matt Black.jpg',
  'Modelec Stabilized steel.jpg',
  'Modelec Brushed Nickel.jpg',
  'Modelec Brushed Brass.jpg',
  'Modelec Gun Metal.jpg'
];

for (const texName of modelecTextures) {
  const src = path.join(SRC_TEX_DIR, texName);
  const dst = path.join(UNITY_TEX_DIR, texName);
  fs.copyFileSync(src, dst);
}

console.log('Exported:', bodyRes, leverRes, `Textures copied: ${modelecTextures.length}`);
