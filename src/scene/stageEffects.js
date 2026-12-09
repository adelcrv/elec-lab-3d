import * as THREE from 'three';

/**
 * Infinite-feel anti-aliased precision workshop floor grid using screen-space derivatives (fwidth).
 * Ported architecturally from RoverKit's GLSL workbench grid shader and adapted to ElecLab 3D (mm scale).
 */
export function createPrecisionGridFloor({
  y = -265,
  size = 3200,
  minorStepMm = 50,
  majorEvery = 5,
  fadeRadiusMm = 1350,
  minorColor = 0x334155,
  majorColor = 0x38bdf8,
  maxOpacity = 0.42
} = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uCenter: { value: new THREE.Vector3(0, y, 0) },
    uMinorStep: { value: minorStepMm },
    uMajorEvery: { value: majorEvery },
    uFadeRadius: { value: fadeRadiusMm },
    uMinorColor: { value: new THREE.Color(minorColor) },
    uMajorColor: { value: new THREE.Color(majorColor) },
    uOpacity: { value: maxOpacity }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCenter;
      uniform float uMinorStep;
      uniform float uMajorEvery;
      uniform float uFadeRadius;
      uniform vec3 uMinorColor;
      uniform vec3 uMajorColor;
      uniform float uOpacity;
      varying vec3 vWorldPos;

      float gridLineMask(vec2 coord, float widthScale) {
        vec2 deriv = max(fwidth(coord), vec2(1e-4));
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / (deriv * widthScale);
        float d = min(grid.x, grid.y);
        return 1.0 - min(d, 1.0);
      }

      void main() {
        vec2 rel = vWorldPos.xz - uCenter.xz;
        float minorMask = gridLineMask(rel / uMinorStep, 1.15);
        float majorMask = gridLineMask(rel / (uMinorStep * uMajorEvery), 1.45);
        float dist = length(rel);
        float radialFade = smoothstep(uFadeRadius, uFadeRadius * 0.16, dist);

        float alpha = max(minorMask * 0.38, majorMask * 0.85) * radialFade * uOpacity;
        if (alpha < 0.005) discard;
        vec3 col = mix(uMinorColor, uMajorColor, clamp(majorMask, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.name = 'precision_fwidth_grid';
  mesh.userData.noBatch = true;
  mesh.userData.noShadowCull = true;
  mesh.renderOrder = -2;
  return {
    mesh,
    setCenter(x, z) {
      uniforms.uCenter.value.set(x, y, z);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    }
  };
}

/**
 * Culls shadow casting from tiny fasteners, screw heads, and decorative hardware pins
 * whose bounding sphere radius falls below minRadiusMm (inspired by RoverKit xl()).
 */
export function applySmallPartShadowCulling(root, { minRadiusMm = 7.5, isMobile = false } = {}) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material || obj.userData?.noShadowCull) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const isTransparentOrBasic = mats.some((m) => m.transparent || m.visible === false || m.isMeshBasicMaterial);
    const skipMobileShadow = isMobile && (obj.isInstancedMesh || obj.geometry?.type === 'TubeGeometry');
    if (isTransparentOrBasic || skipMobileShadow) {
      obj.castShadow = false;
      obj.receiveShadow = !mats.some((m) => m.visible === false || m.isMeshBasicMaterial);
      return;
    }
    const geo = obj.geometry;
    let smallPart = false;
    if (geo && !obj.userData?.forceCastShadow) {
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const r = geo.boundingSphere?.radius ?? 0;
      if (r > 0 && r < minRadiusMm && !obj.userData?.isWire) {
        smallPart = true;
      }
    }
    obj.castShadow = !smallPart;
    obj.receiveShadow = true;
  });
}

/**
 * Raycasts from camera to the active electrical focal point and softly fades intervening
 * enclosures/doors (panelDoorGroup, junction covers) so internal wiring never disappears.
 */
export function createOcclusionFader({ camera, fadedOpacity = 0.22 } = {}) {
  const raycaster = new THREE.Raycaster();
  const rayDir = new THREE.Vector3();
  const entries = new Map();

  function registerTarget(rootObj, key = rootObj?.uuid) {
    if (!rootObj) return;
    const matRecords = [];
    rootObj.traverse((child) => {
      if (!child.isMesh || !child.material || child.userData?.noOcclusionFade) return;
      const list = Array.isArray(child.material) ? child.material : [child.material];
      const cloned = list.map((m) => {
        if (m.visible === false) return m;
        const c = m.clone();
        c.userData = {
          ...(m.userData || {}),
          _baseOpacity: m.opacity ?? 1,
          _baseTransparent: Boolean(m.transparent),
          _baseDepthWrite: m.depthWrite !== false
        };
        return c;
      });
      child.material = Array.isArray(child.material) ? cloned : cloned[0];
      cloned.forEach((m) => {
        if (m.visible !== false) matRecords.push(m);
      });
    });
    if (matRecords.length > 0) {
      entries.set(key, { obj: rootObj, mats: matRecords, currentOpacity: 1 });
    }
  }

  function step(dt, goalWorldPos) {
    if (!camera || !goalWorldPos || entries.size === 0) return false;
    rayDir.subVectors(goalWorldPos, camera.position);
    const maxDist = rayDir.length();
    if (maxDist < 1) return false;
    rayDir.divideScalar(maxDist);

    raycaster.set(camera.position, rayDir);
    raycaster.near = 1;
    raycaster.far = maxDist - 12;

    const occludingKeys = new Set();
    const visibleRoots = [];
    const ownerByMesh = new WeakMap();
    entries.forEach((entry, key) => {
      if (!entry.obj.visible) return;
      entry.obj.traverse((ch) => {
        if (ch.isMesh && ch.visible && ch.material?.visible !== false) {
          ownerByMesh.set(ch, key);
          visibleRoots.push(ch);
        }
      });
    });

    if (visibleRoots.length > 0) {
      const hits = raycaster.intersectObjects(visibleRoots, false);
      for (let i = 0; i < hits.length; i++) {
        const k = ownerByMesh.get(hits[i].object);
        if (k) occludingKeys.add(k);
      }
    }

    let moving = false;
    const rate = Math.min(1, Math.max(0.12, dt * 10));
    entries.forEach((entry, key) => {
      const wantFade = occludingKeys.has(key);
      const nextRatio = entry.currentOpacity + ((wantFade ? fadedOpacity : 1) - entry.currentOpacity) * rate;
      if (Math.abs(nextRatio - entry.currentOpacity) > 0.008) {
        entry.currentOpacity = nextRatio;
        moving = true;
      } else {
        entry.currentOpacity = wantFade ? fadedOpacity : 1;
      }
      const isFaded = entry.currentOpacity < 0.985;
      for (let i = 0; i < entry.mats.length; i++) {
        const m = entry.mats[i];
        const baseOp = m.userData._baseOpacity ?? 1;
        const baseTrans = Boolean(m.userData._baseTransparent);
        const baseDepth = m.userData._baseDepthWrite !== false;
        const targetOp = Math.min(baseOp, entry.currentOpacity);
        if (Math.abs(m.opacity - targetOp) > 0.004 || m.transparent !== (baseTrans || isFaded)) {
          m.opacity = targetOp;
          m.transparent = baseTrans || isFaded;
          m.depthWrite = isFaded ? false : baseDepth;
          m.needsUpdate = true;
        }
      }
    });
    return moving;
  }

  return { registerTarget, step };
}

/**
 * Global Transparent / X-Ray enclosure controller for Lab 3D housings (breakers, switches, JBoxes)
 * revealing live internal electromechanical assemblies without hiding wires, screws, or terminals.
 */
export function createLabXrayController({
  enclosureRoots = [],
  internalGroups = [],
  ghostOpacity = 0.22
} = {}) {
  let enabled = false;
  const saved = [];
  const cloneMats = [];

  function makeGhostMat(orig) {
    if (!orig) return orig;
    if (Array.isArray(orig)) return orig.map(makeGhostMat);
    if (orig.visible === false) return orig;
    const g = orig.clone();
    g.transparent = true;
    g.opacity = Math.min(orig.opacity ?? 1, ghostOpacity);
    g.depthWrite = false;
    cloneMats.push(g);
    return g;
  }

  function restoreAll() {
    while (saved.length > 0) {
      const { mesh, origMat, origCast, origRecv } = saved.pop();
      mesh.material = origMat;
      mesh.castShadow = origCast;
      mesh.receiveShadow = origRecv;
    }
    while (cloneMats.length > 0) {
      cloneMats.pop().dispose();
    }
  }

  function setEnabled(nextVal) {
    const val = Boolean(nextVal);
    if (val === enabled) return enabled;
    enabled = val;
    restoreAll();

    for (const grp of internalGroups) {
      if (grp) grp.visible = enabled;
    }

    if (enabled) {
      for (const root of enclosureRoots) {
        if (!root) continue;
        root.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          if (obj.userData?.isInternalMechanism || obj.userData?.isWire || obj.userData?.skipXray) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          if (mats.every((m) => m.visible === false)) return;
          saved.push({
            mesh: obj,
            origMat: obj.material,
            origCast: obj.castShadow,
            origRecv: obj.receiveShadow
          });
          obj.material = makeGhostMat(obj.material);
          obj.castShadow = false;
          obj.receiveShadow = false;
        });
      }
    }
    return enabled;
  }

  return {
    isEnabled: () => enabled,
    setEnabled,
    toggle() {
      return setEnabled(!enabled);
    }
  };
}
