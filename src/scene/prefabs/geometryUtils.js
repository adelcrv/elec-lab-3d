import * as THREE from 'three';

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
