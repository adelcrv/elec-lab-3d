import * as THREE from 'three';

export const FINISH_PRESETS = [
  { id: 'white',  label: 'أبيض مطفي',  file: 'Modelec Matt White.jpg',     color: 0xf8fafc, metal: 0.04, rough: 0.46, logo: '#64748b', shadow: 0xdbe0e6 },
  { id: 'black',  label: 'أسود مطفي',  file: 'Modelec Matt Black.jpg',     color: 0x383c42, metal: 0.08, rough: 0.56, logo: '#e2e8f0', shadow: 0x1f2937 },
  { id: 'nickel', label: 'نيكل مصقول', file: 'Modelec Brushed Nickel.jpg', color: 0xe2e8f0, metal: 0.82, rough: 0.28, logo: '#1e293b', shadow: 0x94a3b8 },
  { id: 'brass',  label: 'نحاس مصقول', file: 'Modelec Brushed Brass.jpg',  color: 0xf5d07a, metal: 0.84, rough: 0.26, logo: '#3f2e12', shadow: 0x926c24 },
  { id: 'gun',    label: 'فولاذي داكن', file: 'Modelec Gun Metal.jpg',      color: 0x9ca3af, metal: 0.78, rough: 0.34, logo: '#f1f5f9', shadow: 0x374151 }
];

export const BOARD_FINISH_PRESETS = [
  { id: 'dark_black',     label: 'أسود قاتم' },
  { id: 'emerald_glass',  label: 'أخضر زمردي زجاجي' },
  { id: 'orange',         label: 'برتقالي' },
  { id: 'varnished_wood', label: 'بني خشبي مطلي بالبرنيق' }
];

export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function roundedRectPath(w, h, r) {
  const p = new THREE.Path();
  const x = -w / 2, y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

export function drawNeutralBadge() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0284c7';
  ctx.font = '900 190px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', 128, 136);
  return c;
}

export function drawLeverFaceCanvas(text, barColor) {
  const c = document.createElement('canvas');
  c.width = 750; c.height = 250;
  const ctx = c.getContext('2d');
  ctx.fillStyle = barColor;
  ctx.fillRect(40, 62, 670, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 104px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 375, 165);
  return c;
}

export function drawBackTermBadge(txt, col) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = col;
  ctx.font = '900 84px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, 64, 68);
  return c;
}

function createBoardTextures(maxAniso) {
  const S = 512;
  const col = document.createElement('canvas');
  col.width = S; col.height = S;
  const cCtx = col.getContext('2d');
  cCtx.fillStyle = '#1f2633';
  cCtx.fillRect(0, 0, S, S);

  // Subtle architectural powder-coated steel / composite workshop grain
  const img = cCtx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    const brush = Math.sin(y * 0.42) * 1.8;
    for (let x = 0; x < S; x++) {
      const n = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) - 0.5;
      const micro = n * 9 + brush;
      const i = (y * S + x) * 4;
      d[i]     = Math.max(18, Math.min(72, 31 + micro));
      d[i + 1] = Math.max(22, Math.min(82, 38 + micro));
      d[i + 2] = Math.max(30, Math.min(98, 51 + micro));
      d[i + 3] = 255;
    }
  }
  cCtx.putImageData(img, 0, 0);
  cCtx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  cCtx.lineWidth = 1;
  for (let p = 0; p <= S; p += 128) {
    cCtx.beginPath(); cCtx.moveTo(p, 0); cCtx.lineTo(p, S); cCtx.stroke();
    cCtx.beginPath(); cCtx.moveTo(0, p); cCtx.lineTo(S, p); cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(col);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.008, 0.008);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);

  const rough = document.createElement('canvas');
  rough.width = 256; rough.height = 256;
  const rCtx = rough.getContext('2d');
  const rImg = rCtx.createImageData(256, 256);
  for (let i = 0; i < rImg.data.length; i += 4) {
    const v = 165 + (((i * 2654435761) >>> 24) % 45);
    rImg.data[i] = v; rImg.data[i + 1] = v; rImg.data[i + 2] = v; rImg.data[i + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);
  const roughMap = new THREE.CanvasTexture(rough);
  roughMap.wrapS = THREE.RepeatWrapping;
  roughMap.wrapT = THREE.RepeatWrapping;
  roughMap.repeat.set(0.014, 0.014);

  // Neutral grayscale subtle texture for pure tinted finishes (matte black / bright orange)
  const neutralCvs = document.createElement('canvas');
  neutralCvs.width = S; neutralCvs.height = S;
  const nCtx = neutralCvs.getContext('2d');
  const nImg = nCtx.createImageData(S, S);
  const nd = nImg.data;
  for (let y = 0; y < S; y++) {
    const brush = Math.sin(y * 0.42) * 4;
    for (let x = 0; x < S; x++) {
      const n = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) - 0.5;
      const g = Math.max(195, Math.min(255, Math.round(232 + n * 16 + brush)));
      const i = (y * S + x) * 4;
      nd[i] = g; nd[i + 1] = g; nd[i + 2] = g; nd[i + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  const neutralMap = new THREE.CanvasTexture(neutralCvs);
  neutralMap.wrapS = THREE.RepeatWrapping;
  neutralMap.wrapT = THREE.RepeatWrapping;
  neutralMap.repeat.set(0.008, 0.008);
  neutralMap.colorSpace = THREE.SRGBColorSpace;
  neutralMap.anisotropy = Math.min(8, maxAniso);

  // Procedural walnut/oak wood grain + bump texture for varnished wood finish
  const woodCvs = document.createElement('canvas');
  woodCvs.width = S; woodCvs.height = S;
  const wCtx = woodCvs.getContext('2d');
  const wImg = wCtx.createImageData(S, S);
  const wd = wImg.data;
  const wbCvs = document.createElement('canvas');
  wbCvs.width = S; wbCvs.height = S;
  const wbCtx = wbCvs.getContext('2d');
  const wbImg = wbCtx.createImageData(S, S);
  const wbd = wbImg.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const ringWave = Math.sin(y * 0.025 + Math.sin(x * 0.015) * 4.5 + Math.sin((x + y) * 0.03) * 2.0);
      const fiber = Math.sin(y * 0.45 + ringWave * 3.0) * 0.5 + 0.5;
      const grain = 0.55 * (ringWave * 0.5 + 0.5) + 0.45 * fiber;
      const speck = (((Math.sin(x * 91.7 + y * 23.1) * 43758.5453) % 1) - 0.5) * 10;
      const i = (y * S + x) * 4;
      wd[i]     = Math.max(42, Math.min(185, Math.round(78 + grain * 68 + speck)));
      wd[i + 1] = Math.max(20, Math.min(115, Math.round(38 + grain * 42 + speck * 0.6)));
      wd[i + 2] = Math.max(8, Math.min(62, Math.round(16 + grain * 22 + speck * 0.3)));
      wd[i + 3] = 255;
      const bumpV = Math.max(60, Math.min(240, Math.round(115 + grain * 95)));
      wbd[i] = bumpV; wbd[i + 1] = bumpV; wbd[i + 2] = bumpV; wbd[i + 3] = 255;
    }
  }
  wCtx.putImageData(wImg, 0, 0);
  wbCtx.putImageData(wbImg, 0, 0);

  const woodMap = new THREE.CanvasTexture(woodCvs);
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(0.0045, 0.0028);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.anisotropy = Math.min(8, maxAniso);

  const woodBumpMap = new THREE.CanvasTexture(wbCvs);
  woodBumpMap.wrapS = THREE.RepeatWrapping;
  woodBumpMap.wrapT = THREE.RepeatWrapping;
  woodBumpMap.repeat.set(0.0045, 0.0028);
  woodBumpMap.anisotropy = Math.min(8, maxAniso);

  return { map, roughMap, neutralMap, woodMap, woodBumpMap };
}

/**
 * ينشئ سجل الخامات الموحّد مع تحميل صور Modelec الحقيقية وخامات PBR الفيزيائية.
 */
export function createMaterialSystem(renderer, opts = {}) {
  const isMobile = !!opts.isMobile;
  const rawAniso = renderer.capabilities.getMaxAnisotropy();
  const maxAniso = isMobile ? Math.min(4, rawAniso) : rawAniso;
  const texLoader = new THREE.TextureLoader();

  function loadModelecTex(file, repeatScale = 0.015, isColor = true) {
    const t = texLoader.load('./textures/Modelec/' + encodeURIComponent(file));
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatScale, repeatScale);
    t.anisotropy = Math.min(isMobile ? 4 : 8, maxAniso);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const texWhiteExt = loadModelecTex('Modelec Matt White.jpg', 0.015, true);
  const texWhiteUnit = loadModelecTex('Modelec Matt White.jpg', 0.022, true);
  const texBlackExt = loadModelecTex('Modelec Matt Black.jpg', 0.015, true);
  const texSteelExt = loadModelecTex('Modelec Stabilized steel.jpg', 0.018, true);
  const texNickelUnit = loadModelecTex('Modelec Brushed Nickel.jpg', 1.4, true);
  const texNickelFine = loadModelecTex('Modelec Brushed Nickel.jpg', 4.0, true);
  const texBrassUnit = loadModelecTex('Modelec Brushed Brass.jpg', 1.4, true);
  const boardTex = createBoardTextures(maxAniso);

  // CAD Legrand Body / Lever / Dark Insert materials
  const materials = [
    new THREE.MeshStandardMaterial({
      color: 0xd0d7e2, map: texSteelExt, bumpMap: texSteelExt, bumpScale: 0.08,
      metalness: 0.85, roughness: 0.28, envMapIntensity: 1.15
    }),
    new THREE.MeshStandardMaterial({
      color: 0x1e2228, map: texBlackExt, bumpMap: texBlackExt, bumpScale: 0.10,
      metalness: 0.04, roughness: 0.40
    }),
    new THREE.MeshStandardMaterial({
      color: 0xf1f3f6, map: texWhiteExt, bumpMap: texWhiteExt, bumpScale: 0.09,
      metalness: 0.02, roughness: 0.34
    })
  ];

  function createDecalMesh(tl, tr, bl, br, canvas, normalOffset = 0.06) {
    const vTL = new THREE.Vector3(...tl);
    const vTR = new THREE.Vector3(...tr);
    const vBL = new THREE.Vector3(...bl);
    const vBR = new THREE.Vector3(...br);

    const e1 = new THREE.Vector3().subVectors(vBR, vBL);
    const e2 = new THREE.Vector3().subVectors(vTL, vBL);
    const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
    const shift = n.clone().multiplyScalar(normalOffset);
    vTL.add(shift); vTR.add(shift); vBL.add(shift); vBR.add(shift);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      vBL.x, vBL.y, vBL.z, vBR.x, vBR.y, vBR.z, vTR.x, vTR.y, vTR.z,
      vBL.x, vBL.y, vBL.z, vTR.x, vTR.y, vTR.z, vTL.x, vTL.y, vTL.z
    ], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([
      n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z,
      n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z
    ], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso);

    const mat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, roughness: 0.55, metalness: 0.0,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    return { mesh: new THREE.Mesh(g, mat), tex };
  }

  const platineMat = isMobile
    ? new THREE.MeshStandardMaterial({
      color: 0x0d1016, map: boardTex.neutralMap, bumpMap: boardTex.map, bumpScale: 0.14,
      roughnessMap: boardTex.roughMap, roughness: 0.78, metalness: 0.08, envMapIntensity: 0.55
    })
    : new THREE.MeshPhysicalMaterial({
      color: 0x0d1016, map: boardTex.neutralMap, bumpMap: boardTex.map, bumpScale: 0.14,
      roughnessMap: boardTex.roughMap, roughness: 0.78, metalness: 0.08,
      clearcoat: 0.08, clearcoatRoughness: 0.55, envMapIntensity: 0.55
    });
  const platineTrimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8, map: texNickelUnit, bumpMap: texNickelUnit, bumpScale: 0.04,
    metalness: 0.62, roughness: 0.34, envMapIntensity: 1.25
  });

  function setBoardFinish(finishId) {
    if (finishId === 'emerald_glass') {
      platineMat.color.setHex(0x059669);
      platineMat.emissive.setHex(0x022c22);
      platineMat.emissiveIntensity = 0.22;
      platineMat.map = null;
      platineMat.bumpMap = null;
      platineMat.roughnessMap = null;
      platineMat.roughness = 0.05;
      platineMat.metalness = 0.04;
      if (!isMobile) {
        platineMat.clearcoat = 1.0;
        platineMat.clearcoatRoughness = 0.03;
        platineMat.ior = 1.52;
        platineMat.reflectivity = 0.98;
      }
      platineMat.envMapIntensity = 1.75;
      platineMat.transparent = true;
      platineMat.opacity = 0.72;
      platineMat.depthWrite = false;
      platineTrimMat.color.setHex(0x34d399);
    } else if (finishId === 'orange') {
      platineMat.color.setHex(0xea580c);
      platineMat.emissive.setHex(0x000000);
      platineMat.emissiveIntensity = 0;
      platineMat.map = boardTex.neutralMap;
      platineMat.bumpMap = boardTex.map;
      platineMat.bumpScale = 0.12;
      platineMat.roughnessMap = boardTex.roughMap;
      platineMat.roughness = 0.42;
      platineMat.metalness = 0.06;
      if (!isMobile) {
        platineMat.clearcoat = 0.35;
        platineMat.clearcoatRoughness = 0.22;
      }
      platineMat.envMapIntensity = 1.0;
      platineMat.transparent = false;
      platineMat.opacity = 1.0;
      platineMat.depthWrite = true;
      platineTrimMat.color.setHex(0x334155);
    } else if (finishId === 'varnished_wood') {
      platineMat.color.setHex(0xffffff);
      platineMat.emissive.setHex(0x000000);
      platineMat.emissiveIntensity = 0;
      platineMat.map = boardTex.woodMap;
      platineMat.bumpMap = boardTex.woodBumpMap;
      platineMat.bumpScale = 0.18;
      platineMat.roughnessMap = null;
      platineMat.roughness = 0.24;
      platineMat.metalness = 0.02;
      if (!isMobile) {
        platineMat.clearcoat = 1.0;
        platineMat.clearcoatRoughness = 0.06;
        platineMat.ior = 1.54;
        platineMat.reflectivity = 0.94;
      }
      platineMat.envMapIntensity = 1.45;
      platineMat.transparent = false;
      platineMat.opacity = 1.0;
      platineMat.depthWrite = true;
      platineTrimMat.color.setHex(0x4a2511);
    } else {
      // dark_black — أسود قاتم
      platineMat.color.setHex(0x0d1016);
      platineMat.emissive.setHex(0x000000);
      platineMat.emissiveIntensity = 0;
      platineMat.map = boardTex.neutralMap;
      platineMat.bumpMap = boardTex.map;
      platineMat.bumpScale = 0.14;
      platineMat.roughnessMap = boardTex.roughMap;
      platineMat.roughness = 0.78;
      platineMat.metalness = 0.08;
      if (!isMobile) {
        platineMat.clearcoat = 0.08;
        platineMat.clearcoatRoughness = 0.55;
      }
      platineMat.envMapIntensity = 0.55;
      platineMat.transparent = false;
      platineMat.opacity = 1.0;
      platineMat.depthWrite = true;
      platineTrimMat.color.setHex(0x94a3b8);
    }
    platineMat.needsUpdate = true;
    platineTrimMat.needsUpdate = true;
  }

  return {
    isMobile,
    loadModelecTex,
    texWhiteExt, texWhiteUnit, texBlackExt, texSteelExt, texNickelUnit, texBrassUnit,
    materials,
    createDecalMesh,
    platineMat,
    platineTrimMat,
    setBoardFinish,
    brassMat: new THREE.MeshStandardMaterial({
      color: 0xd9a843, map: texBrassUnit, bumpMap: texBrassUnit, bumpScale: 0.05,
      metalness: 0.92, roughness: 0.24, envMapIntensity: 1.25
    }),
    screwMetalMat: new THREE.MeshStandardMaterial({
      color: 0xe6ebf2, map: texNickelUnit, bumpMap: texNickelUnit, bumpScale: 0.04,
      metalness: 0.94, roughness: 0.20, envMapIntensity: 1.3
    }),
    slotMat: new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.85, metalness: 0.1 }),
    hitMat: new THREE.MeshBasicMaterial({ visible: false }),
    portSocketMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.80, metalness: 0.08 }),
    neutralCollarMat: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36, metalness: 0.04 }),
    phaseCollarMat: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36, metalness: 0.04 }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9, map: texNickelUnit, metalness: 0.96, roughness: 0.12, envMapIntensity: 1.35
    }),
    redInsulMat: new THREE.MeshStandardMaterial({
      color: 0xdc2626, roughness: 0.36, metalness: 0.02
    }),
    yellowGripMat: new THREE.MeshStandardMaterial({
      color: 0xfacc15, roughness: 0.40, metalness: 0.02
    }),
    panelMat: new THREE.MeshStandardMaterial({
      color: 0xedf0f4, map: texWhiteUnit, bumpMap: texWhiteUnit, bumpScale: 0.08,
      roughness: 0.38, metalness: 0.02
    }),
    panelBackMat: new THREE.MeshStandardMaterial({
      color: 0xd5dbe3, map: texWhiteUnit, roughness: 0.62, metalness: 0.04
    }),
    dinRailMat: new THREE.MeshStandardMaterial({
      color: 0xd0d8e3, map: texNickelUnit, bumpMap: texNickelUnit, bumpScale: 0.05,
      metalness: 0.68, roughness: 0.28, envMapIntensity: 1.45
    }),
    panelDoorMat: isMobile
      ? new THREE.MeshStandardMaterial({
        color: 0xdbe6f2, roughness: 0.08, metalness: 0.0,
        envMapIntensity: 1.35, transparent: true, opacity: 0.22, depthWrite: false
      })
      : new THREE.MeshPhysicalMaterial({
        color: 0xdbe6f2, roughness: 0.06, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05,
        ior: 1.49, reflectivity: 0.9, envMapIntensity: 1.35, transparent: true, opacity: 0.22, depthWrite: false
      }),
    plateWhiteMat: new THREE.MeshStandardMaterial({
      color: 0xf8fafc, map: texWhiteExt, bumpMap: texWhiteExt, bumpScale: 0.16,
      metalness: 0.03, roughness: 0.40
    }),
    rockerWhiteMat: new THREE.MeshStandardMaterial({
      color: 0xffffff, map: texWhiteExt, bumpMap: texWhiteExt, bumpScale: 0.12,
      metalness: 0.03, roughness: 0.34
    }),
    innerShadowMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.08 }),
    metalFrameMat: new THREE.MeshStandardMaterial({
      color: 0xd1d5db, map: texSteelExt, bumpMap: texSteelExt, bumpScale: 0.10,
      metalness: 0.86, roughness: 0.28, envMapIntensity: 1.2
    }),
    mechDarkMat: new THREE.MeshStandardMaterial({
      color: 0x28313e, map: texBlackExt, roughness: 0.68, metalness: 0.08
    }),
    term1Mat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.05 }),
    // Industrial RAL7035 Plexo grey IP55 junction box + polycarbonate transparent cover
    jBoxBodyMat: new THREE.MeshStandardMaterial({
      color: 0xc5ccd4, map: texWhiteExt, bumpMap: texWhiteExt, bumpScale: 0.12,
      roughness: 0.46, metalness: 0.03
    }),
    jBoxInnerMat: new THREE.MeshStandardMaterial({
      color: 0x475569, map: texBlackExt, roughness: 0.76, metalness: 0.06
    }),
    jBoxRubberMat: new THREE.MeshStandardMaterial({
      color: 0x1e2228, map: texBlackExt, roughness: 0.88, metalness: 0.02
    }),
    jBoxLidMat: isMobile
      ? new THREE.MeshStandardMaterial({
        color: 0xdfe9f2, roughness: 0.09, metalness: 0.0,
        envMapIntensity: 1.45, transparent: true, opacity: 0.20, depthWrite: false
      })
      : new THREE.MeshPhysicalMaterial({
        color: 0xdfe9f2, roughness: 0.07, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05,
        ior: 1.49, reflectivity: 0.92, envMapIntensity: 1.45, transparent: true, opacity: 0.20, depthWrite: false
      }),
    wagoCopperMat: new THREE.MeshStandardMaterial({
      color: 0xd97724, map: texBrassUnit, metalness: 0.96, roughness: 0.18, envMapIntensity: 1.35
    }),
    wagoLeverMat: new THREE.MeshStandardMaterial({
      color: 0xf97316, roughness: 0.22, metalness: 0.04, envMapIntensity: 1.1
    }),
    wagoSocketMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.08 }),
    lampRimMat: new THREE.MeshStandardMaterial({
      color: 0xf4f6f8, map: texWhiteExt, bumpMap: texWhiteExt, bumpScale: 0.10,
      roughness: 0.34, metalness: 0.04
    }),
    lampMetalMat: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, map: texNickelFine, bumpMap: texNickelFine, bumpScale: 0.02,
      metalness: 0.72, roughness: 0.22, envMapIntensity: 1.4
    }),
    ictaMat: new THREE.MeshStandardMaterial({
      color: 0x2b313a, map: texBlackExt, roughness: 0.54, metalness: 0.04
    }),
    ictaInnerMat: new THREE.MeshStandardMaterial({
      color: 0x11151a, roughness: 0.85, metalness: 0.04, side: THREE.DoubleSide
    }),
    driviaAmberMat: new THREE.MeshStandardMaterial({
      color: 0xeab308, roughness: 0.32, metalness: 0.08
    }),
    driviaGreenMat: new THREE.MeshStandardMaterial({
      color: 0x16a34a, roughness: 0.36, metalness: 0.04
    })
  };
}
