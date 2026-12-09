import * as THREE from '../../vendor/three/build/three.module.js';

/**
 * Inextensible wire-morphing & assembly playback helper ported from RoverKit (Ua/Va/Ja/Ya).
 * Preserves exact physical segment lengths by SLERP-interpolating unit tangent directions
 * from an outward lifted pose into the final routed wire geometry with zero per-frame GC.
 */

const _vFrom = new THREE.Vector3();
const _vTo = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vPrev = new THREE.Vector3();
const _vTan = new THREE.Vector3();
const _vNorm = new THREE.Vector3();
const _vBi = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vAlt = new THREE.Vector3(0, 0, 1);
const _qStep = new THREE.Quaternion();

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function easeOutCubic(t) {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

/**
 * Allocates an in-place updatable tube BufferGeometry around a polyline of Vector3 samples.
 */
export function createSlerpWireMorph(samples, radius = 1.25, radialSegs = 7, liftDir = new THREE.Vector3(1, 0.12, 0)) {
  if (!samples || samples.length < 2) return null;

  const count = samples.length;
  const anchor = samples[0].clone();
  const segCount = count - 1;
  const segLens = new Float32Array(segCount);
  const restDirs = new Float32Array(segCount * 3);
  const startDirs = new Float32Array(segCount * 3);

  const lifted = liftDir.clone().normalize();
  for (let i = 0; i < segCount; i++) {
    _vTo.subVectors(samples[i + 1], samples[i]);
    const len = Math.max(1e-4, _vTo.length());
    segLens[i] = len;
    _vTo.divideScalar(len);
    restDirs[i * 3] = _vTo.x;
    restDirs[i * 3 + 1] = _vTo.y;
    restDirs[i * 3 + 2] = _vTo.z;

    // Start pose fans smoothly outward (+X away from panel) with a slight vertical fan
    _vFrom.copy(lifted).addScaledVector(_vTo, 0.18).normalize();
    startDirs[i * 3] = _vFrom.x;
    startDirs[i * 3 + 1] = _vFrom.y;
    startDirs[i * 3 + 2] = _vFrom.z;
  }

  const ringStride = radialSegs + 1;
  const vertCount = count * ringStride;
  const posArr = new Float32Array(vertCount * 3);
  const normArr = new Float32Array(vertCount * 3);
  const indices = [];
  for (let i = 0; i < segCount; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  geo.setIndex(indices);

  const cosRing = new Float32Array(ringStride);
  const sinRing = new Float32Array(ringStride);
  for (let j = 0; j < ringStride; j++) {
    const theta = (j / radialSegs) * Math.PI * 2;
    cosRing[j] = Math.cos(theta);
    sinRing[j] = Math.sin(theta);
  }

  const curPts = Array.from({ length: count }, () => new THREE.Vector3());

  function update(progress01) {
    const p = clamp01(progress01);
    curPts[0].copy(anchor);

    for (let i = 0; i < segCount; i++) {
      // Sequential fold wave from anchor terminal toward far terminal
      const delay = (i / Math.max(1, segCount)) * 0.42;
      const localT = easeOutCubic((p - delay) / (1 - delay));
      _vFrom.set(startDirs[i * 3], startDirs[i * 3 + 1], startDirs[i * 3 + 2]);
      _vTo.set(restDirs[i * 3], restDirs[i * 3 + 1], restDirs[i * 3 + 2]);

      const dot = THREE.MathUtils.clamp(_vFrom.dot(_vTo), -1, 1);
      if (dot > 0.9995) {
        _vDir.copy(_vTo);
      } else {
        _qStep.setFromUnitVectors(_vFrom, _vTo);
        const angle = Math.acos(dot) * localT;
        _vDir.copy(_vFrom).lerp(_vTo, localT);
        if (_vDir.lengthSq() > 1e-6 && angle > 1e-4) {
          _qStep.setFromAxisAngle(
            _vBi.crossVectors(_vFrom, _vTo).normalize(),
            angle
          );
          _vDir.copy(_vFrom).applyQuaternion(_qStep).normalize();
        } else {
          _vDir.copy(_vTo);
        }
      }

      curPts[i + 1].copy(curPts[i]).addScaledVector(_vDir, segLens[i]);
    }

    // Parallel-transport framing along curPts to build tube ring vertices in-place
    for (let i = 0; i < count; i++) {
      if (i === 0) {
        _vTan.subVectors(curPts[1], curPts[0]);
      } else if (i === count - 1) {
        _vTan.subVectors(curPts[count - 1], curPts[count - 2]);
      } else {
        _vTan.subVectors(curPts[i + 1], curPts[i - 1]);
      }
      if (_vTan.lengthSq() < 1e-8) _vTan.set(1, 0, 0);
      else _vTan.normalize();

      if (i === 0) {
        const ref = Math.abs(_vTan.dot(_vUp)) < 0.9 ? _vUp : _vAlt;
        _vNorm.crossVectors(_vTan, ref).normalize();
      } else {
        _qStep.setFromUnitVectors(_vPrev, _vTan);
        _vNorm.applyQuaternion(_qStep).normalize();
      }
      _vPrev.copy(_vTan);
      _vBi.crossVectors(_vTan, _vNorm).normalize();

      const center = curPts[i];
      for (let j = 0; j < ringStride; j++) {
        const c = cosRing[j];
        const s = sinRing[j];
        const nx = _vNorm.x * c + _vBi.x * s;
        const ny = _vNorm.y * c + _vBi.y * s;
        const nz = _vNorm.z * c + _vBi.z * s;
        const idx = (i * ringStride + j) * 3;
        normArr[idx] = nx;
        normArr[idx + 1] = ny;
        normArr[idx + 2] = nz;
        posArr[idx] = center.x + nx * radius;
        posArr[idx + 1] = center.y + ny * radius;
        posArr[idx + 2] = center.z + nz * radius;
      }
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingSphere();
  }

  update(1);
  return { geo, update, dispose: () => geo.dispose() };
}
