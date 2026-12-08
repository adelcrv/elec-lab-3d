import * as THREE from 'three';
import { ASSETS_MANIFEST } from '../config/assetsManifest.js';

const { size: ATLAS_SIZE, paddingPx: ATLAS_PAD, rects: ATLAS_RECTS } = ASSETS_MANIFEST.atlas;

export function getAtlasUVRect(key, flipY = true) {
  const { x, y, w, h } = ATLAS_RECTS[key];
  const pad = ATLAS_PAD ?? 1;
  const u0 = (x + pad) / ATLAS_SIZE;
  const u1 = (x + w - pad) / ATLAS_SIZE;
  if (flipY) {
    const vTop = 1 - (y + pad) / ATLAS_SIZE;
    const vBottom = 1 - (y + h - pad) / ATLAS_SIZE;
    return { u0, v0: vBottom, u1, v1: vTop };
  }
  const vTop = (y + pad) / ATLAS_SIZE;
  const vBottom = (y + h - pad) / ATLAS_SIZE;
  return { u0, v0: vBottom, u1, v1: vTop };
}

const atlasMatCache = new WeakMap();

function getSharedAtlasMaterial(atlasTexture) {
  let mat = atlasMatCache.get(atlasTexture);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      transparent: true,
      roughness: 0.55,
      metalness: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    atlasMatCache.set(atlasTexture, mat);
  }
  return mat;
}

export function createAtlasDecalMesh(atlasTexture, tl, tr, bl, br, key, normalOffset = 0.06) {
  const vTL = new THREE.Vector3(...tl);
  const vTR = new THREE.Vector3(...tr);
  const vBL = new THREE.Vector3(...bl);
  const vBR = new THREE.Vector3(...br);

  const e1 = new THREE.Vector3().subVectors(vBR, vBL);
  const e2 = new THREE.Vector3().subVectors(vTL, vBL);
  const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
  const shift = n.clone().multiplyScalar(normalOffset);
  vTL.add(shift);
  vTR.add(shift);
  vBL.add(shift);
  vBR.add(shift);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    vBL.x, vBL.y, vBL.z, vBR.x, vBR.y, vBR.z, vTR.x, vTR.y, vTR.z,
    vBL.x, vBL.y, vBL.z, vTR.x, vTR.y, vTR.z, vTL.x, vTL.y, vTL.z
  ], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([
    n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z,
    n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z
  ], 3));
  const { u0, v0, u1, v1 } = getAtlasUVRect(key, atlasTexture.flipY);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([
    u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1
  ], 2));

  return new THREE.Mesh(g, getSharedAtlasMaterial(atlasTexture));
}
