import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/**
 * Manages Exploded View layer separation (RoverKit [E]) and toggleable CSS2DObject terminal badges (RoverKit Ul()).
 */
export function createExplodedViewController(targets = []) {
  let exploded = false;
  let t = 0;

  const entries = targets
    .filter((item) => item && item.obj)
    .map((item) => ({
      obj: item.obj,
      baseX: item.obj.position.x,
      baseY: item.obj.position.y,
      baseZ: item.obj.position.z,
      dx: item.dx ?? 0,
      dy: item.dy ?? 0,
      dz: item.dz ?? 0
    }));

  return {
    isExploded: () => exploded,
    setExploded(val) {
      exploded = Boolean(val);
    },
    toggle() {
      exploded = !exploded;
      return exploded;
    },
    step(dt) {
      const target = exploded ? 1 : 0;
      const diff = target - t;
      if (Math.abs(diff) < 0.002) {
        if (t !== target) {
          t = target;
          for (const e of entries) {
            e.obj.position.set(e.baseX + e.dx * t, e.baseY + e.dy * t, e.baseZ + e.dz * t);
          }
        }
        return false;
      }
      const alpha = Math.min(1, Math.max(0.12, dt * 11));
      t += diff * alpha;
      for (const e of entries) {
        e.obj.position.set(e.baseX + e.dx * t, e.baseY + e.dy * t, e.baseZ + e.dz * t);
      }
      return true;
    }
  };
}

/**
 * Toggleable CSS2D terminal & device callout layer mounted cleanly above the WebGL canvas.
 */
export function createPinLabelsController({ parentRoot }) {
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.className = 'css2d-pin-layer';
  labelRenderer.domElement.setAttribute('dir', 'ltr');
  labelRenderer.domElement.style.position = 'fixed';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.direction = 'ltr';
  labelRenderer.domElement.style.pointerEvents = 'none';
  labelRenderer.domElement.style.zIndex = '8';
  labelRenderer.domElement.style.display = 'none';
  document.body.appendChild(labelRenderer.domElement);

  let enabled = false;
  let currentSec = 1;
  const labels = [];

  function addPin(text, pos, kind = 'neutral', sections = [1, 2, 3]) {
    const el = document.createElement('div');
    el.className = `pin3d-badge pin3d-${kind}`;
    el.textContent = text;
    const obj = new CSS2DObject(el);
    obj.position.set(pos[0], pos[1], pos[2]);
    obj.visible = false;
    parentRoot.add(obj);
    labels.push({ obj, sections });
    return obj;
  }

  // Core DIN rail & junction pins
  addPin('230V~ L', [62, 232, 8], 'phase', [1, 2, 3]);
  addPin('N (المحايد)', [62, 232, 20], 'neutral', [1, 2, 3]);
  addPin('30mA ID', [74, 198, 22], 'rcd', [1, 2, 3]);
  addPin('C10 MCB', [72, 198, -22], 'mcb', [1, 2, 3]);
  addPin('WAGO 221', [22, 102, -4], 'wago', [1, 2, 3]);

  // Section 1 pins
  addPin('L • قاطعة', [22, -76, -150], 'phase', [1]);
  addPin('L + N مصباح', [24, -104, 44], 'load', [1]);

  // Section 2 pins
  addPin('مزدوجة 1+2', [24, -76, -158], 'phase', [2]);
  addPin('مصباح 1', [24, -156, 76], 'load', [2]);
  addPin('مصباح 2', [24, -156, -96], 'load', [2]);

  // Section 3 pins
  addPin('ق1 ذهاب/إياب', [24, -142, 130], 'phase', [3]);
  addPin('ق2 ذهاب/إياب', [24, -142, -150], 'return', [3]);
  addPin('مصباح', [24, -176, -10], 'load', [3]);

  function refreshVisibility(isWorkshop) {
    labelRenderer.domElement.style.display = enabled && !isWorkshop ? 'block' : 'none';
    for (const item of labels) {
      item.obj.visible = enabled && !isWorkshop && item.sections.includes(currentSec);
    }
  }

  return {
    isEnabled: () => enabled,
    setEnabled(val, isWorkshop = false) {
      enabled = Boolean(val);
      refreshVisibility(isWorkshop);
    },
    setSection(secId, isWorkshop = false) {
      currentSec = secId;
      refreshVisibility(isWorkshop);
    },
    setWorkshopMode(isWorkshop) {
      refreshVisibility(isWorkshop);
    },
    resize(w, h) {
      labelRenderer.setSize(w, h);
    },
    render(scene, camera) {
      if (enabled) labelRenderer.render(scene, camera);
    }
  };
}
