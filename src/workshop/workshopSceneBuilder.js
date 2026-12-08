import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { detectWirePointCollisions } from '../core-js/engine/pointTracer.js';
import { roundedRectPath, roundedRectShape } from '../scene/materials.js';
import { createAtlasDecalMesh } from '../scene/labelsAtlasMap.js';
import {
  BOARD_CENTER_Z,
  DIN_RAIL_X,
  DIN_RAIL_Y,
  DIN_SLOT_PITCH_MM,
  FIELD_RAIL_1_Y,
  FIELD_RAIL_2_Y,
  getComponentWorldPos,
  getDinSlotWorldPos,
  getEarthSlotWorldPos,
  getFieldSlotWorldPos,
  getFrontPopOutWorldPos,
  getJBoxEdgePoints,
  getMountXForKind,
  getShortTermBadge
} from './workshopRouter.js';
import {
  DIN_TOTAL_SLOTS,
  EARTH_RAIL_SLOTS,
  FIELD_RAIL_SLOTS,
  getCatalogItem,
  WIRE_COLOR_OPTIONS,
  WIRE_DIAMETER_OPTIONS
} from './workshopTypes.js';

function addTriplanarUVs(geo) {
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  if (!posAttr || !normAttr) return;
  const pos = posAttr.array;
  const norm = normAttr.array;
  const uvs = new Float32Array((pos.length / 3) * 2);
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
    const nx = Math.abs(norm[i]);
    const ny = Math.abs(norm[i + 1]);
    const nz = Math.abs(norm[i + 2]);
    if (nx >= ny && nx >= nz) {
      uvs[j] = pos[i + 2];
      uvs[j + 1] = pos[i + 1];
    } else if (ny >= nx && ny >= nz) {
      uvs[j] = pos[i];
      uvs[j + 1] = pos[i + 2];
    } else {
      uvs[j] = pos[i];
      uvs[j + 1] = pos[i + 1];
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export async function buildWorkshopScene({ parentGroup, matSys }) {
  const isMobile = Boolean(matSys.isMobile);
  const disposableGeos = [];
  const disposableMats = [];
  const trackGeo = (g) => { disposableGeos.push(g); return g; };
  const trackMat = (m) => { disposableMats.push(m); return m; };

  const texLoader = new THREE.TextureLoader();
  const atlasTex = texLoader.load('./assets/textures/labels_atlas.png');
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = isMobile ? 2 : 4;

  const gltfLoader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/gltf/');
  gltfLoader.setDRACOLoader(dracoLoader);

  const [breakerRes, boxGltf, plastronGltf, earthGltf] = await Promise.all([
    fetch('./disjoncteur_406771.js'),
    gltfLoader.loadAsync('./assets/models/drivia_box.glb'),
    gltfLoader.loadAsync('./assets/models/drivia_plastron.glb'),
    gltfLoader.loadAsync('./assets/models/drivia_earth_bar.glb')
  ]);
  if (!breakerRes.ok) throw new Error(`HTTP ${breakerRes.status}`);
  const breakerData = await breakerRes.json();

  const rigRoot = new THREE.Group();
  rigRoot.position.set(0, -42, 10);
  parentGroup.add(rigRoot);

  // 1. Workboard (Platine) + 4 Corner Handles + 2 Side Scroll Sliders
  const workboardMeshes = [];
  const controlHandleHits = [];

  const boardGeo = trackGeo(new THREE.BoxGeometry(4, 680, 460));
  addTriplanarUVs(boardGeo);
  const mainBoard = new THREE.Mesh(boardGeo, matSys.platineMat);
  mainBoard.position.set(-42.5, 42, -10);

  const trimGeo = trackGeo(new THREE.BoxGeometry(3, 692, 472));
  addTriplanarUVs(trimGeo);
  const trimFrame = new THREE.Mesh(trimGeo, matSys.platineTrimMat);
  trimFrame.position.set(-44.5, 42, -10);
  rigRoot.add(trimFrame, mainBoard);
  workboardMeshes.push(trimFrame, mainBoard);

  const handleBaseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.72 }));
  const rotAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.25 }));
  const scrollAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.25 }));

  const puckGeo = trackGeo(new THREE.CylinderGeometry(10.5, 11.2, 8, 20));
  puckGeo.rotateZ(Math.PI / 2);
  const rotRingGeo = trackGeo(new THREE.TorusGeometry(8.2, 1.45, 8, 24));
  rotRingGeo.rotateY(Math.PI / 2);
  const dotGeo = trackGeo(new THREE.SphereGeometry(2.3, 10, 8));
  const cornerHitGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 20, 14));
  cornerHitGeo.rotateZ(Math.PI / 2);

  [
    { id: 'rot_tl', y: 364, z: 204 },
    { id: 'rot_tr', y: 364, z: -224 },
    { id: 'rot_bl', y: -280, z: 204 },
    { id: 'rot_br', y: -280, z: -224 }
  ].forEach(({ id, y, z }) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(-42.5, y, z);
    const puck = new THREE.Mesh(puckGeo, handleBaseMat);
    const ringF = new THREE.Mesh(rotRingGeo, rotAccentMat);
    ringF.position.x = 4.2;
    const ringB = new THREE.Mesh(rotRingGeo, rotAccentMat);
    ringB.position.x = -4.2;
    const dotF = new THREE.Mesh(dotGeo, rotAccentMat);
    dotF.position.x = 4.6;
    const hitM = new THREE.Mesh(cornerHitGeo, matSys.hitMat);
    hitM.userData.controlHandle = { kind: 'rotate', id, group: hGrp, accentMat: rotAccentMat };
    hGrp.add(puck, ringF, ringB, dotF, hitM);
    rigRoot.add(hGrp);
    controlHandleHits.push(hitM);
  });

  const scrollBodyGeo = trackGeo(new THREE.BoxGeometry(10, 56, 14));
  const scrollBarGeo = trackGeo(new THREE.BoxGeometry(11.2, 30, 5.5));
  const arrowUpGeo = trackGeo(new THREE.ConeGeometry(4.0, 7.5, 12));
  const arrowDownGeo = trackGeo(new THREE.ConeGeometry(4.0, 7.5, 12));
  arrowDownGeo.rotateX(Math.PI);
  const sideHitGeo = trackGeo(new THREE.BoxGeometry(26, 76, 32));

  [
    { id: 'scroll_left', z: 229 },
    { id: 'scroll_right', z: -249 }
  ].forEach(({ id, z }) => {
    const sGrp = new THREE.Group();
    sGrp.position.set(-42.5, 42, z);
    const body = new THREE.Mesh(scrollBodyGeo, handleBaseMat);
    const bar = new THREE.Mesh(scrollBarGeo, scrollAccentMat);
    const up = new THREE.Mesh(arrowUpGeo, scrollAccentMat);
    up.position.y = 20;
    const dn = new THREE.Mesh(arrowDownGeo, scrollAccentMat);
    dn.position.y = -20;
    const hitM = new THREE.Mesh(sideHitGeo, matSys.hitMat);
    hitM.userData.controlHandle = { kind: 'scroll', id, group: sGrp, accentMat: scrollAccentMat };
    sGrp.add(body, bar, up, dn, hitM);
    rigRoot.add(sGrp);
    controlHandleHits.push(hitM);
  });

  const guideCircleGeo = trackGeo(new THREE.TorusGeometry(Math.hypot(322, 214), 1.3, 8, 72));
  guideCircleGeo.rotateY(Math.PI / 2);
  const rotationGuideCircle = new THREE.Mesh(
    guideCircleGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, depthWrite: false }))
  );
  rotationGuideCircle.position.set(-37.5, 42, -10);
  rotationGuideCircle.visible = false;
  rigRoot.add(rotationGuideCircle);

  // Two perforated mounting battens (field_rail_1 & field_rail_2)
  const boltGeo = trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 2.2, 16));
  boltGeo.rotateZ(Math.PI / 2);
  const perfHoleGeo = trackGeo(new THREE.BoxGeometry(1.5, 6, 12));
  [FIELD_RAIL_1_Y, FIELD_RAIL_2_Y].forEach((ry) => {
    const battenGeo = trackGeo(new THREE.BoxGeometry(11, 20, 405));
    addTriplanarUVs(battenGeo);
    const batten = new THREE.Mesh(battenGeo, matSys.dinRailMat);
    batten.position.set(-35, ry, BOARD_CENTER_Z);
    rigRoot.add(batten);
    workboardMeshes.push(batten);

    for (let z = -188; z <= 168; z += 22) {
      const slot = new THREE.Mesh(perfHoleGeo, matSys.innerShadowMat);
      slot.position.set(-29.2, ry, z);
      rigRoot.add(slot);
      workboardMeshes.push(slot);
    }

    [170, -190].forEach((rz) => {
      const rb = new THREE.Mesh(boltGeo, matSys.screwMetalMat);
      rb.position.set(-28.4, ry, rz);
      rigRoot.add(rb);
      workboardMeshes.push(rb);
    });
  });

  // 2. Legrand Drivia GLBs (Box, Plastron, Earth Bar)
  function wrapCadModelToThree(rootObj, mode) {
    const wrap = new THREE.Group();
    const rx = new THREE.Group();
    rx.rotation.x = -Math.PI / 2;
    rx.add(rootObj);
    wrap.add(rx);
    wrap.rotation.y = Math.PI / 2;
    wrap.scale.setScalar(1000);

    wrap.traverse((obj) => {
      if (!obj.isMesh) return;
      disposableGeos.push(obj.geometry);
      if (!obj.geometry.attributes.uv) addTriplanarUVs(obj.geometry);
      const oldMat = obj.material;
      const col = oldMat?.color;
      const alpha = oldMat?.opacity ?? 1;
      if (alpha < 0.98) {
        obj.material = matSys.panelDoorMat;
        obj.renderOrder = 10;
        return;
      }
      if (col) {
        const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
        const isNeutral = Math.abs(col.r - col.g) < 0.05 && Math.abs(col.g - col.b) < 0.05;
        if (mode === 'drivia_box' && isNeutral && lum > 0.7 && lum < 0.93) {
          obj.material = matSys.dinRailMat;
        } else if (!isNeutral && col.r > 0.75 && col.g > 0.5 && col.b < 0.35) {
          obj.material = matSys.driviaAmberMat;
        } else if (!isNeutral && col.g > col.r && col.g > col.b) {
          obj.material = matSys.driviaGreenMat;
        } else if (isNeutral && lum < 0.55) {
          obj.material = matSys.screwMetalMat;
        } else if (mode === 'earth_bar' && isNeutral && lum >= 0.55) {
          obj.material = matSys.dinRailMat;
        } else {
          obj.material = matSys.panelMat;
        }
      }
    });
    return wrap;
  }

  const tableauGroup = new THREE.Group();
  tableauGroup.position.set(-38.7, 71.1, BOARD_CENTER_Z);
  tableauGroup.scale.set(1, 1, 1.24);
  tableauGroup.add(wrapCadModelToThree(boxGltf.scene, 'drivia_box'));

  const earthBarRaw = wrapCadModelToThree(earthGltf.scene, 'earth_bar');
  earthBarRaw.scale.multiply(new THREE.Vector3(1, 1, 1.24));
  earthBarRaw.updateMatrixWorld(true);
  const earthCenter = new THREE.Box3().setFromObject(earthBarRaw).getCenter(new THREE.Vector3());
  earthBarRaw.position.sub(earthCenter);
  const earthBarTemplate = new THREE.Group();
  earthBarTemplate.add(earthBarRaw);

  const panelDoorGroup = new THREE.Group();
  panelDoorGroup.position.set(101.7, 251.9, 0);
  const plastronWrap = wrapCadModelToThree(plastronGltf.scene, 'plastron');
  plastronWrap.position.set(-101.7, -251.9, 0);
  panelDoorGroup.add(plastronWrap);
  panelDoorGroup.visible = false;
  tableauGroup.add(panelDoorGroup);
  rigRoot.add(tableauGroup);

  // 2b. Visible 230V~ 50Hz Mains Supply Entry Header Block (Boîtier d'arrivée L / N / PE)
  const mainsSupplyGroup = new THREE.Group();
  mainsSupplyGroup.position.set(14, 334, 108);
  const supplyBoxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.25 }));
  const supplyBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 26, 88)), supplyBoxMat);
  const supplyTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(35.2, 4, 89.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }))
  );
  supplyTrim.position.y = 11.5;
  const supplyLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.3, 10, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.4 }))
  );
  supplyLed.position.set(17.5, 4, 35);
  mainsSupplyGroup.add(supplyBody, supplyTrim, supplyLed);

  (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 80;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 80);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 74);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ مصدر التغذية 230V~', 128, 30);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('N (أزرق) • L (أحمر) • PE', 128, 58);
    const tex = new THREE.CanvasTexture(c);
    const plateMat = trackMat(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    const plate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(78, 22)), plateMat);
    plate.rotation.y = Math.PI / 2;
    plate.position.set(17.3, -1, -3);
    mainsSupplyGroup.add(plate);
  })();

  [
    { dz: 19, dx: 4, hex: 0x2563eb },
    { dz: 1, dx: 4, hex: 0xdc2626 },
    { dz: -22, dx: -10, hex: 0x16a34a }
  ].forEach((gl) => {
    const gland = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.2, 3.6, 6, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: gl.hex, roughness: 0.35 }))
    );
    gland.position.set(gl.dx, -15, gl.dz);
    mainsSupplyGroup.add(gland);
  });
  rigRoot.add(mainsSupplyGroup);

  // 3. Pre-parse Real MCB CAD (`disjoncteur_406771.js`)
  const PIVOT = new THREE.Vector3(62.5, 41.5, 0);
  const bodyBuckets = { 0: { pos: [], norm: [] }, 2: { pos: [], norm: [] } };
  const leverBucket = { pos: [], norm: [] };
  const { vertices, normals, faces } = breakerData;
  for (let i = 0; i < faces.length; i += 8) {
    const vIdx = [faces[i + 1], faces[i + 2], faces[i + 3]];
    const matIdx = faces[i + 4];
    const nIdx = [faces[i + 5], faces[i + 6], faces[i + 7]];
    for (let k = 0; k < 3; k++) {
      const vi = vIdx[k] * 3;
      const ni = nIdx[k] * 3;
      if (matIdx === 1) {
        leverBucket.pos.push(vertices[vi] - PIVOT.x, vertices[vi + 1] - PIVOT.y, vertices[vi + 2] - PIVOT.z);
        leverBucket.norm.push(normals[ni], normals[ni + 1], normals[ni + 2]);
      } else if (bodyBuckets[matIdx]) {
        bodyBuckets[matIdx].pos.push(vertices[vi], vertices[vi + 1], vertices[vi + 2]);
        bodyBuckets[matIdx].norm.push(normals[ni], normals[ni + 1], normals[ni + 2]);
      }
    }
  }
  const mcbBodyGeo = trackGeo(new THREE.BufferGeometry());
  const bodyPos = [];
  const bodyNorm = [];
  let bOff = 0;
  [0, 2].forEach((matIdx) => {
    const b = bodyBuckets[matIdx];
    const vc = b.pos.length / 3;
    if (vc > 0) {
      mcbBodyGeo.addGroup(bOff, vc, matIdx);
      bodyPos.push(...b.pos);
      bodyNorm.push(...b.norm);
      bOff += vc;
    }
  });
  mcbBodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
  mcbBodyGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bodyNorm, 3));
  addTriplanarUVs(mcbBodyGeo);

  const mcbLeverGeo = trackGeo(new THREE.BufferGeometry());
  mcbLeverGeo.setAttribute('position', new THREE.Float32BufferAttribute(leverBucket.pos, 3));
  mcbLeverGeo.setAttribute('normal', new THREE.Float32BufferAttribute(leverBucket.norm, 3));
  addTriplanarUVs(mcbLeverGeo);

  const tempBodyMesh = new THREE.Mesh(mcbBodyGeo, matSys.materials);
  const mcbCenter = new THREE.Box3().setFromObject(tempBodyMesh).getCenter(new THREE.Vector3());

  // Shared Lab geometries
  const collarGeo = trackGeo(new THREE.CylinderGeometry(3.02, 3.02, 0.25, 20));
  collarGeo.rotateZ(Math.PI / 2);
  const screwHeadGeo = trackGeo(new THREE.CylinderGeometry(2.58, 2.58, 1.2, 20));
  screwHeadGeo.rotateZ(Math.PI / 2);
  const screwSlot1Geo = trackGeo(new THREE.BoxGeometry(0.42, 4.4, 0.72));

  const swPlateShape = roundedRectShape(73.4, 73.4, 2.4);
  swPlateShape.holes.push(roundedRectPath(48.0, 48.0, 1.0));
  const swPlateGeo = trackGeo(new THREE.ExtrudeGeometry(swPlateShape, {
    depth: 6.5, bevelEnabled: true, bevelThickness: 1.3, bevelSize: 1.3, bevelSegments: 3
  }));
  const swBezelShape = roundedRectShape(48.2, 48.2, 0.8);
  swBezelShape.holes.push(roundedRectPath(45.6, 45.6, 0.6));
  const swBezelGeo = trackGeo(new THREE.ExtrudeGeometry(swBezelShape, { depth: 5.8, bevelEnabled: false }));
  const swRockerGeo = trackGeo(new THREE.ExtrudeGeometry(roundedRectShape(43.4, 43.4, 1.0), {
    depth: 5.5, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 2
  }));
  const swHalfRockerGeo = trackGeo(new THREE.ExtrudeGeometry(roundedRectShape(20.6, 43.4, 0.9), {
    depth: 5.5, bevelEnabled: true, bevelThickness: 0.75, bevelSize: 0.75, bevelSegments: 2
  }));
  const swSupportShape = roundedRectShape(70, 70, 3.0);
  swSupportShape.holes.push(roundedRectPath(44, 44, 2.0));
  const swSupportGeo = trackGeo(new THREE.ExtrudeGeometry(swSupportShape, { depth: 1.5, bevelEnabled: false }));

  const rcdProfile = new THREE.Shape();
  rcdProfile.moveTo(-34.8, -41.5);
  rcdProfile.lineTo(15.4, -41.5);
  rcdProfile.lineTo(15.4, -22.5);
  rcdProfile.lineTo(31.0, -21.0);
  rcdProfile.lineTo(32.0, -8.1);
  rcdProfile.lineTo(34.8, -1.0);
  rcdProfile.lineTo(34.8, 1.0);
  rcdProfile.lineTo(32.0, 8.1);
  rcdProfile.lineTo(31.0, 21.0);
  rcdProfile.lineTo(15.4, 22.5);
  rcdProfile.lineTo(15.4, 41.5);
  rcdProfile.lineTo(-34.8, 41.5);
  rcdProfile.closePath();

  // VDE 1000V Screwdriver
  const screwdriverGroup = new THREE.Group();
  const tipBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 3.5, 0.52)), matSys.chromeMat);
  tipBlade.position.x = 0.75;
  const tipShaftGeo = trackGeo(new THREE.CylinderGeometry(1.02, 0.9, 6.2, 16));
  tipShaftGeo.rotateZ(Math.PI / 2);
  const tipShaft = new THREE.Mesh(tipShaftGeo, matSys.chromeMat);
  tipShaft.position.x = 4.2;
  const insulGeo = trackGeo(new THREE.CylinderGeometry(1.5, 1.5, 29.0, 16));
  insulGeo.rotateZ(Math.PI / 2);
  const insulShaft = new THREE.Mesh(insulGeo, matSys.redInsulMat);
  insulShaft.position.x = 21.5;
  const guardGeo = trackGeo(new THREE.CylinderGeometry(4.1, 2.1, 4.0, 16));
  guardGeo.rotateZ(Math.PI / 2);
  const guard = new THREE.Mesh(guardGeo, matSys.yellowGripMat);
  guard.position.x = 38.0;
  const gripBodyGeo = trackGeo(new THREE.CylinderGeometry(4.4, 4.9, 32.0, 18));
  gripBodyGeo.rotateZ(Math.PI / 2);
  const gripBody = new THREE.Mesh(gripBodyGeo, matSys.redInsulMat);
  gripBody.position.x = 56.0;
  const endCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.4, 16, 12)), matSys.yellowGripMat);
  endCap.position.x = 72.0;
  screwdriverGroup.add(tipBlade, tipShaft, insulShaft, guard, gripBody, endCap);
  screwdriverGroup.visible = false;
  rigRoot.add(screwdriverGroup);

  const dynamicCompGroup = new THREE.Group();
  const dynamicWiresGroup = new THREE.Group();
  const dynamicSlotsGroup = new THREE.Group();
  const dynamicTermsGroup = new THREE.Group();
  const dynamicWireHandlesGroup = new THREE.Group();
  const dynamicPreviewGroup = new THREE.Group();
  const shortSparkGroup = new THREE.Group();
  rigRoot.add(
    dynamicCompGroup,
    dynamicWiresGroup,
    dynamicSlotsGroup,
    dynamicTermsGroup,
    dynamicWireHandlesGroup,
    dynamicPreviewGroup,
    shortSparkGroup
  );

  // Invisible board wiring plane inside rigRoot for exact custom waypoint placement
  const wirePlaneGeo = trackGeo(new THREE.PlaneGeometry(520, 740));
  wirePlaneGeo.rotateY(Math.PI / 2);
  const wirePlaneFrontMesh = new THREE.Mesh(wirePlaneGeo, matSys.hitMat);
  wirePlaneFrontMesh.position.set(-12, 42, -10);
  const wirePlaneRearMesh = new THREE.Mesh(wirePlaneGeo, matSys.hitMat);
  wirePlaneRearMesh.position.set(-49, 42, -10);
  wirePlaneRearMesh.rotation.y = Math.PI;
  rigRoot.add(wirePlaneFrontMesh, wirePlaneRearMesh);

  let dynGeos = [];
  let dynMats = [];
  const trackDynGeo = (g) => { dynGeos.push(g); return g; };
  const trackDynMat = (m) => { dynMats.push(m); return m; };

  let previewGeos = [];
  let previewMats = [];
  const trackPrevGeo = (g) => { previewGeos.push(g); return g; };
  const trackPrevMat = (m) => { previewMats.push(m); return m; };

  const slotOpenMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.34, depthWrite: false }));
  const termIdleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.25, transparent: true, opacity: 0.92 }));
  const termSelectedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x00e676, emissive: 0x00e676, emissiveIntensity: 1.15, roughness: 0.2, transparent: true, opacity: 0.98, depthTest: false }));
  const termRoleMatMap = {
    L: trackMat(new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 0.85, roughness: 0.25 })),
    N: trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85, roughness: 0.25 })),
    PE: trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.85, roughness: 0.25 })),
    SWITCHED_RETURN: trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 0.85, roughness: 0.25 })),
    COIL: trackMat(new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.85, roughness: 0.25 })),
    CONTACT: trackMat(new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.85, roughness: 0.25 }))
  };
  const wireHandleMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, depthTest: false }));
  const grommetIdleMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.86, depthTest: false }));
  const grommetOpenMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.95, depthTest: false }));
  const grommetSelectedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.98, depthTest: false }));
  const jBoxSleeveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.08 }));
  const wireSelectedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9, roughness: 0.25 }));
  const wireHaloMatMap = {
    error: trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.46, depthWrite: false })),
    non_conforme: trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.44, depthWrite: false })),
    suggestion: trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, depthWrite: false }))
  };
  const termSeverityMatMap = {
    error: trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444, depthTest: false })),
    non_conforme: trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316, depthTest: false })),
    suggestion: trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, depthTest: false }))
  };
  const rearBadgeRoleMatMap = {
    L: trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 })),
    N: trackMat(new THREE.MeshBasicMaterial({ color: 0x3b82f6 })),
    PE: trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e })),
    SWITCHED_RETURN: trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316 })),
    COIL: trackMat(new THREE.MeshBasicMaterial({ color: 0xa855f7 })),
    CONTACT: trackMat(new THREE.MeshBasicMaterial({ color: 0xa855f7 }))
  };
  const wireMatCache = new Map();
  const getWireMat = (color, hex) => {
    let m = wireMatCache.get(color);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.36, metalness: 0.02, envMapIntensity: 0.85 }));
      wireMatCache.set(color, m);
    }
    return m;
  };

  const beadGeo = trackGeo(new THREE.SphereGeometry(1.75, 6, 5));
  const beadMatBlue = trackMat(new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
  const beadMatAmber = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const blueBeadInst = new THREE.InstancedMesh(beadGeo, beadMatBlue, 32);
  const amberBeadInst = new THREE.InstancedMesh(beadGeo, beadMatAmber, 32);
  blueBeadInst.count = 0;
  amberBeadInst.count = 0;
  blueBeadInst.frustumCulled = false;
  amberBeadInst.frustumCulled = false;
  rigRoot.add(blueBeadInst, amberBeadInst);

  const compVisuals = new Map();
  const slotHits = [];
  const terminalHits = [];
  const screwHits = [];
  const componentHits = [];
  const wireHits = [];
  const wireHandleHits = [];
  const grommetHits = [];
  const wireTracks = [];
  const wireTubeMeshes = new Map();
  let cachedShortWireIds = new Set();
  let flowPhaseTime = 0;
  const dummyBeadObj = new THREE.Object3D();
  const dummyRibObj = new THREE.Object3D();
  const zAxisVec = new THREE.Vector3(0, 0, 1);

  const clearDynamicGroup = (grp) => {
    while (grp.children.length > 0) grp.remove(grp.children[0]);
  };

  const badgeMatCache = new Map();
  function getTermBadgeMat(labelText, bgHex = '#1e293b', fgHex = '#ffffff') {
    const key = `${labelText}|${bgHex}|${fgHex}`;
    let m = badgeMatCache.get(key);
    if (!m) {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 48;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.beginPath();
      ctx.roundRect(4, 4, 88, 40, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = fgHex;
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, 48, 25);
      const tex = new THREE.CanvasTexture(c);
      m = trackMat(new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
      badgeMatCache.set(key, m);
    }
    return m;
  }

  function addStaticLabScrewDecor(parent, pos, rotY = 0) {
    const c = new THREE.Mesh(collarGeo, matSys.brassMat);
    c.position.set(...pos);
    c.rotation.y = rotY;
    const h = new THREE.Mesh(screwHeadGeo, matSys.screwMetalMat);
    h.position.set(...pos);
    h.rotation.y = rotY;
    const s1 = new THREE.Mesh(screwSlot1Geo, matSys.slotMat);
    s1.position.set(pos[0] + (rotY === 0 ? 0.55 : rotY === Math.PI ? -0.55 : 0), pos[1], pos[2] + (rotY === Math.PI / 2 ? -0.55 : 0));
    s1.rotation.y = rotY;
    parent.add(c, h, s1);
  }

  function addVerticalTerminalPort(parent, x, y, z, collarMat, badgeText = null, badgeColorHex = '#1e293b', showFrontScrewAtX = 15.95) {
    const portRingGeo = trackDynGeo(new THREE.CylinderGeometry(2.4, 2.4, 1.5, 14));
    const portHoleGeo = trackDynGeo(new THREE.CylinderGeometry(1.45, 1.45, 1.7, 12));
    const ring = new THREE.Mesh(portRingGeo, collarMat);
    ring.position.set(x, y, z);
    const hole = new THREE.Mesh(portHoleGeo, matSys.portSocketMat);
    hole.position.set(x, y, z);
    parent.add(ring, hole);

    if (showFrontScrewAtX !== null) {
      const sy = y >= 0 ? Math.max(8, y - 7.5) : Math.min(-8, y + 7.5);
      const well = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(2.9, 2.9, 0.4, 14)), matSys.slotMat);
      well.rotation.z = Math.PI / 2;
      well.position.set(showFrontScrewAtX - 0.55, sy, z);
      parent.add(well);
      addStaticLabScrewDecor(parent, [showFrontScrewAtX, sy, z], 0);
    }

    if (badgeText) {
      const lbl = new THREE.Mesh(
        trackDynGeo(new THREE.PlaneGeometry(8.2, 4.1)),
        getTermBadgeMat(badgeText, badgeColorHex)
      );
      lbl.rotation.y = Math.PI / 2;
      const by = y >= 0 ? y - 2.6 : y + 2.6;
      lbl.position.set((showFrontScrewAtX ?? x) + 0.45, by, z);
      parent.add(lbl);
    }
  }

  function addRearSwitchTerminals(parent, terms, scale = 1) {
    terms.forEach((t) => {
      const blk = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(9, 9, 6)), t.blkMat);
      blk.position.set(t.x, t.y, t.z + 3.1);
      parent.add(blk);
      // In local switch space, +Z is front plate, -Z is rear wall -> rotateY(Math.PI/2) maps local -Z to screw normal along local -Z
      const c = new THREE.Mesh(collarGeo, matSys.brassMat);
      c.position.set(t.x, t.y, t.z);
      c.rotation.y = Math.PI / 2;
      const h = new THREE.Mesh(screwHeadGeo, matSys.screwMetalMat);
      h.position.set(t.x, t.y, t.z);
      h.rotation.y = Math.PI / 2;
      const s = new THREE.Mesh(screwSlot1Geo, matSys.slotMat);
      s.position.set(t.x, t.y, t.z - 0.55);
      s.rotation.y = Math.PI / 2;
      parent.add(c, h, s);
      if (t.badge) {
        const lbl = new THREE.Mesh(
          trackDynGeo(new THREE.PlaneGeometry(7.2, 3.8)),
          getTermBadgeMat(t.badge, t.badgeHex ?? '#0f172a')
        );
        lbl.rotation.y = Math.PI;
        lbl.position.set(t.x, t.y + (t.badgeDy ?? 6.8), t.z + 1.2);
        parent.add(lbl);
      }
    });
  }

  function buildMcbSinglePoleSubGroup(singlePole3P = false) {
    const poleGrp = new THREE.Group();
    const raw = new THREE.Group();
    const pocketMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.75, side: THREE.DoubleSide }));
    raw.add(new THREE.Mesh(mcbBodyGeo, matSys.materials));
    [
      { size: [0.2, 11.34, 9.0], pos: [53.0, 41.888, 9.0] },
      { size: [13.79, 0.2, 9.0], pos: [59.89, 47.46, 9.0] },
      { size: [13.79, 0.2, 9.0], pos: [59.89, 36.32, 9.0] },
      { size: [13.79, 11.34, 0.2], pos: [59.89, 41.888, 4.605] },
      { size: [13.79, 11.34, 0.2], pos: [59.89, 41.888, 13.395] }
    ].forEach(({ size, pos }) => {
      const w = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(...size)), pocketMat);
      w.position.set(...pos);
      raw.add(w);
    });

    const leverGroup = new THREE.Group();
    leverGroup.position.copy(PIVOT);
    const leverMesh = new THREE.Mesh(mcbLeverGeo, matSys.materials[1]);
    const drumGeo = trackDynGeo(new THREE.CylinderGeometry(6.78, 6.78, 9.0, 24));
    drumGeo.rotateX(Math.PI / 2);
    const drumMesh = new THREE.Mesh(drumGeo, matSys.materials[1]);
    drumMesh.position.set(0, 0, 9.0);
    leverGroup.add(leverMesh, drumMesh);
    raw.add(leverGroup);

    const xUpperAt = (y) => 66.79 + (65.81 - 66.79) * ((y - 49.62) / (62.61 - 49.62));
    const xLowerAt = (y) => 65.81 + (66.79 - 65.81) * ((y - 20.39) / (33.38 - 20.39));
    raw.add(
      createAtlasDecalMesh(atlasTex, [xUpperAt(62.2), 62.2, 17.5], [xUpperAt(62.2), 62.2, 0.5], [xUpperAt(55.2), 55.2, 17.5], [xUpperAt(55.2), 55.2, 0.5], 'mc_upper', 0.06),
      createAtlasDecalMesh(atlasTex, [xLowerAt(32.8), 32.8, 17.5], [xLowerAt(32.8), 32.8, 0.5], [xLowerAt(20.8), 20.8, 17.5], [xLowerAt(20.8), 20.8, 0.5], 'mc_lower', 0.06)
    );
    if (!singlePole3P) {
      raw.add(
        createAtlasDecalMesh(atlasTex, [50.2, 70.5, 15.5], [50.2, 70.5, 11.5], [50.2, 65.5, 15.5], [50.2, 65.5, 11.5], 'badge_N_box', 0.05),
        createAtlasDecalMesh(atlasTex, [50.2, 17.5, 15.5], [50.2, 17.5, 11.5], [50.2, 12.5, 15.5], [50.2, 12.5, 11.5], 'badge_N_box', 0.05)
      );
    }

    const portRingGeo = trackDynGeo(new THREE.CylinderGeometry(2.35, 2.35, 1.4, 14));
    const portHoleGeo = trackDynGeo(new THREE.CylinderGeometry(1.45, 1.45, 1.6, 12));
    const ports = singlePole3P
      ? [
          { lx: 39.34, ly: 83.25, lz: 4.5, mat: matSys.phaseCollarMat },
          { lx: 39.34, ly: 0.0, lz: 4.5, mat: matSys.phaseCollarMat }
        ]
      : [
          { lx: 46.34, ly: 83.25, lz: 13.5, mat: matSys.neutralCollarMat },
          { lx: 39.34, ly: 83.25, lz: 4.5, mat: matSys.phaseCollarMat },
          { lx: 46.34, ly: 0.0, lz: 13.5, mat: matSys.neutralCollarMat },
          { lx: 39.34, ly: 0.0, lz: 4.5, mat: matSys.phaseCollarMat }
        ];
    ports.forEach((p) => {
      const ring = new THREE.Mesh(portRingGeo, p.mat);
      ring.position.set(p.lx, p.ly, p.lz);
      const hole = new THREE.Mesh(portHoleGeo, matSys.portSocketMat);
      hole.position.set(p.lx, p.ly, p.lz);
      raw.add(ring, hole);
    });
    const screws = singlePole3P
      ? [[47.32, 75.5, 4.5], [47.32, 7.5, 4.5]]
      : [[47.32, 75.5, 13.5], [47.32, 75.5, 4.5], [47.32, 7.5, 13.5], [47.32, 7.5, 4.5]];
    screws.forEach((p) => addStaticLabScrewDecor(raw, p, 0));

    raw.position.sub(mcbCenter);
    poleGrp.add(raw);
    return { poleGrp, leverGroup };
  }

  const sharedWagoBodyMat = trackMat(isMobile
    ? new THREE.MeshStandardMaterial({
      color: 0xdbe7f3, roughness: 0.1, metalness: 0.0, envMapIntensity: 1.4,
      transparent: true, opacity: 0.28, depthWrite: false
    })
    : new THREE.MeshPhysicalMaterial({
      color: 0xdbe7f3, roughness: 0.08, metalness: 0.0, clearcoat: 1.0, ior: 1.49,
      reflectivity: 0.92, transparent: true, opacity: 0.28, depthWrite: false
    }));
  const sharedWagoBackCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.12 }));
  const wagoDotMatCache = new Map();
  const getWagoDotMat = (hex) => {
    let m = wagoDotMatCache.get(hex);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, metalness: 0.04 }));
      wagoDotMatCache.set(hex, m);
    }
    return m;
  };

  function addWagoUnitToGroup(parent, lx, ly, lz, ports, colorDotHex, rotDeg) {
    const wg = new THREE.Group();
    wg.position.set(lx, ly, lz);
    wg.rotation.z = THREE.MathUtils.degToRad(rotDeg);
    const slots = ports === 3 ? [-6.0, 0.0, 6.0] : [-3.2, 3.2];
    const bodyW = ports === 3 ? 19.5 : 13.5;
    const busbarW = ports === 3 ? 16.5 : 10.5;
    const capW = ports === 3 ? 18.4 : 12.4;
    const dotW = ports === 3 ? 17.0 : 11.0;

    const body = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(bodyW, 14, 8.5)), sharedWagoBodyMat);
    body.renderOrder = 4;
    const busbar = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(busbarW, 3.6, 2.2)), matSys.wagoCopperMat);
    busbar.position.set(0, 2.5, 0);
    const closedBackCap = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(capW, 2.0, 7.6)), sharedWagoBackCapMat);
    closedBackCap.position.set(0, 5.9, 0);
    wg.add(body, busbar, closedBackCap);

    slots.forEach((px) => {
      const springCage = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(3.2, 3.4, 1.4)), matSys.screwMetalMat);
      springCage.position.set(px, -0.6, 0.5);
      const lever = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(4.4, 7.5, 2.2)), matSys.wagoLeverMat);
      lever.position.set(px, 0.8, 4.4);
      const portRing = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(1.9, 1.9, 1.4, 14)), matSys.wagoSocketMat);
      portRing.position.set(px, -6.5, 0);
      wg.add(springCage, lever, portRing);
    });

    const dot = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(dotW, 2.2, 0.8)), getWagoDotMat(colorDotHex));
    dot.position.set(0, 5.6, 4.4);
    wg.add(dot);
    parent.add(wg);
  }

  function createStadiumExtrudeGeo(wideMm, thickMm, lenMm) {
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
      curveSegments: 10
    });
    geo.translate(0, 0, -lenMm * 0.5);
    return trackDynGeo(geo);
  }

  function createStadiumRingGeo(wideMm, thickMm, ringThickness = 1.2) {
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

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.3, bevelEnabled: false, curveSegments: 10 });
    geo.translate(0, 0, -0.65);
    return trackDynGeo(geo);
  }

  function buildLabJunctionBox(comp, w, h, wagos, lidOpen) {
    const grp = new THREE.Group();
    grp.rotation.y = Math.PI / 2;

    const mkBox = (bw, bh, bd, mat) => {
      const g = trackDynGeo(new THREE.BoxGeometry(bw, bh, bd));
      addTriplanarUVs(g);
      return new THREE.Mesh(g, mat);
    };
    const jbBack = mkBox(w, h, 3, matSys.jBoxBodyMat); jbBack.position.z = -19.5;
    const jbTop = mkBox(w, 3.5, 42, matSys.jBoxBodyMat); jbTop.position.set(0, h / 2 - 1.75, 0);
    const jbBot = mkBox(w, 3.5, 42, matSys.jBoxBodyMat); jbBot.position.set(0, -h / 2 + 1.75, 0);
    const jbLeft = mkBox(3.5, h - 7, 42, matSys.jBoxBodyMat); jbLeft.position.set(-w / 2 + 1.75, 0, 0);
    const jbRight = mkBox(3.5, h - 7, 42, matSys.jBoxBodyMat); jbRight.position.set(w / 2 - 1.75, 0, 0);
    const jbFloor = mkBox(w - 7, h - 7, 1, matSys.jBoxInnerMat); jbFloor.position.z = -17.5;
    grp.add(jbBack, jbTop, jbBot, jbLeft, jbRight, jbFloor);

    // Build wide multi-wire stadium rubber knockouts directly from canonical edge coordinates
    const edgePts = getJBoxEdgePoints(comp);
    const gromGeoCache = new Map();
    const getLocalGromGeo = (widthMm, isVert) => {
      const k = `${widthMm}_${isVert ? 'Y' : 'X'}`;
      if (!gromGeoCache.has(k)) {
        const g = createStadiumExtrudeGeo(widthMm, 13.0, 5.4);
        if (isVert) {
          g.rotateX(Math.PI / 2);
        } else {
          g.rotateZ(Math.PI / 2);
          g.rotateY(Math.PI / 2);
        }
        gromGeoCache.set(k, g);
      }
      return gromGeoCache.get(k);
    };
    for (const ep of edgePts) {
      const m = new THREE.Mesh(getLocalGromGeo(ep.widthMm ?? 26, ep.dir[1] !== 0), matSys.jBoxRubberMat);
      m.position.set(ep.localPos[0], ep.localPos[1], 0);
      grp.add(m);
    }

    for (const wa of wagos) addWagoUnitToGroup(grp, wa.lx, wa.ly, wa.lz, wa.ports, wa.colorDotHex, wa.rotDeg);

    const lidGrp = new THREE.Group();
    lidGrp.position.set(0, h / 2, 21);
    const lidPlate = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(w - 6, h - 6, 2.4)), matSys.jBoxLidMat);
    lidPlate.position.set(0, -h / 2, 1.5);
    lidPlate.renderOrder = 10;
    const tRim = mkBox(w + 2, 3.5, 3.2, matSys.jBoxBodyMat); tRim.position.set(0, -1.75, 1.5);
    const bRim = mkBox(w + 2, 3.5, 3.2, matSys.jBoxBodyMat); bRim.position.set(0, -h + 1.75, 1.5);
    lidGrp.add(lidPlate, tRim, bRim);
    [[-w / 2 + 6, -6], [w / 2 - 6, -6], [-w / 2 + 6, -h + 6], [w / 2 - 6, -h + 6]].forEach(([sx, sy]) => {
      const scGeo = trackDynGeo(new THREE.CylinderGeometry(2.0, 2.0, 3.6, 12));
      scGeo.rotateX(Math.PI / 2);
      const sc = new THREE.Mesh(scGeo, matSys.screwMetalMat);
      sc.position.set(sx, sy, 1.8);
      lidGrp.add(sc);
    });
    lidGrp.visible = !lidOpen;
    grp.add(lidGrp);
    return { grp, lidGrp };
  }

  function buildComponentVisual(comp) {
    const grp = new THREE.Group();
    const ref = { comp, group: grp };

    if (comp.kind === 'busbar_pe') {
      grp.add(earthBarTemplate.clone());
      // Brass terminal strip & 6 vertical PE wire collars at exact [1.5, -9.5, z] ports
      const brassStrip = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(8, 8, 134)), matSys.brassMat);
      brassStrip.position.set(1.5, -5.5, 0);
      grp.add(brassStrip);
      const peCollarMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 }));
      [60, 36, 12, -12, -36, -60].forEach((pz, i) => {
        const ring = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(2.3, 2.3, 1.8, 12)), peCollarMat);
        ring.position.set(1.5, -9.5, pz);
        const hole = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(1.4, 1.4, 2.0, 10)), matSys.portSocketMat);
        hole.position.set(1.5, -9.5, pz);
        grp.add(ring, hole);
        addStaticLabScrewDecor(grp, [5.6, -5.5, pz], 0);
        const peLbl = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(7.5, 3.8)), getTermBadgeMat(`PE${i + 1}`, '#15803d'));
        peLbl.rotation.y = Math.PI / 2;
        peLbl.position.set(6.2, 2.2, pz);
        grp.add(peLbl);
      });
      const hitMesh = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(24, 22, 140)), matSys.hitMat);
      hitMesh.position.set(2, 0, 0);
      hitMesh.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitMesh);
      componentHits.push(hitMesh);
      return ref;
    }

    if (comp.kind === 'rcd_main' || comp.kind === 'rcd_4p') {
      const depthZ = comp.kind === 'rcd_4p' ? 72 : 36;
      const bodyGeo = trackDynGeo(new THREE.ExtrudeGeometry(rcdProfile, { depth: depthZ, bevelEnabled: false }));
      bodyGeo.translate(0, 0, -depthZ / 2);
      grp.add(new THREE.Mesh(bodyGeo, matSys.materials[2]));
      const clip = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5, 32, depthZ * 0.45)), matSys.materials[0]);
      clip.position.set(-34.5, -26, 0);
      grp.add(clip);

      // Exact Lab RCD collars, sockets, front screw wells & pin badges
      if (comp.kind === 'rcd_4p') {
        const poles = [
          { z: 27, x: 8.5, mat: matSys.neutralCollarMat, lbl: 'N', hex: '#1d4ed8' },
          { z: 9, x: 1.5, mat: matSys.phaseCollarMat, lbl: 'L1', hex: '#b91c1c' },
          { z: -9, x: 1.5, mat: matSys.phaseCollarMat, lbl: 'L2', hex: '#78350f' },
          { z: -27, x: 1.5, mat: matSys.phaseCollarMat, lbl: 'L3', hex: '#1e293b' }
        ];
        poles.forEach((p) => {
          addVerticalTerminalPort(grp, p.x, 41.5, p.z, p.mat, p.lbl, p.hex, 15.95);
          addVerticalTerminalPort(grp, p.x, -41.5, p.z, p.mat, p.lbl, p.hex, 15.95);
        });
      } else {
        addVerticalTerminalPort(grp, 8.5, 41.5, 9, matSys.neutralCollarMat, 'N', '#1d4ed8', 15.95);
        addVerticalTerminalPort(grp, 1.5, 41.5, -9, matSys.phaseCollarMat, 'L', '#b91c1c', 15.95);
        addVerticalTerminalPort(grp, 8.5, -41.5, 9, matSys.neutralCollarMat, 'N', '#1d4ed8', 15.95);
        addVerticalTerminalPort(grp, 1.5, -41.5, -9, matSys.phaseCollarMat, 'L', '#b91c1c', 15.95);
      }

      const leverPivot = new THREE.Group();
      leverPivot.position.set(27.7, 0, 0);
      const drumGeo = trackDynGeo(new THREE.CylinderGeometry(6.7, 6.7, depthZ - 4, 24));
      drumGeo.rotateX(Math.PI / 2);
      const arm = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(11.5, 4.4, depthZ - 3)), matSys.materials[1]);
      arm.position.set(6.5, 6.5, 0);
      arm.rotation.z = Math.PI / 4;
      leverPivot.add(new THREE.Mesh(drumGeo, matSys.materials[1]), arm);
      leverPivot.rotation.z = comp.isClosed && !comp.tripped ? 0 : Math.PI / 2;
      grp.add(leverPivot);
      ref.lever = leverPivot;

      const testGrp = new THREE.Group();
      testGrp.position.set(31.6, 16.5, -depthZ * 0.24);
      const testMesh = new THREE.Mesh(
        trackDynGeo(new THREE.BoxGeometry(3.2, 5.4, 8.2)),
        trackDynMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.05 }))
      );
      const testHit = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(14, 14, 14)), matSys.hitMat);
      testHit.userData.workshopComp = { id: comp.id, kind: comp.kind, secondary: true };
      testGrp.add(testMesh, testHit);
      componentHits.push(testHit);
      grp.add(testGrp);

      grp.add(
        createAtlasDecalMesh(atlasTex, [31.05, 20.6, 17.0], [31.05, 20.6, -17.0], [31.7, 13.0, 17.0], [31.7, 13.0, -17.0], 'rcd_upper', 0.1),
        createAtlasDecalMesh(atlasTex, [31.7, -8.5, 17.0], [31.7, -8.5, -17.0], [31.05, -20.6, 17.0], [31.05, -20.6, -17.0], 'rcd_lower', 0.1)
      );

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(72, 84, depthZ)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'mcb_1pn' || comp.kind === 'mcb_3p') {
      const poleOffsets = comp.kind === 'mcb_3p' ? [18, 0, -18] : [0];
      const subLevers = [];
      poleOffsets.forEach((pz, pIdx) => {
        const { poleGrp, leverGroup } = buildMcbSinglePoleSubGroup(comp.kind === 'mcb_3p');
        poleGrp.position.set(0, 0, pz);
        grp.add(poleGrp);
        subLevers.push(leverGroup);
        leverGroup.rotation.z = comp.isClosed && !comp.tripped ? 0 : Math.PI / 2;
        if (comp.kind === 'mcb_3p') {
          const pName = `L${pIdx + 1}`;
          const pColor = pIdx === 0 ? '#b91c1c' : pIdx === 1 ? '#78350f' : '#1e293b';
          const lblT = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(7.2, 3.6)), getTermBadgeMat(pName, pColor));
          lblT.rotation.y = Math.PI / 2;
          lblT.position.set(16.2, 38.5, pz - 4.5);
          const lblB = lblT.clone();
          lblB.position.set(16.2, -38.5, pz - 4.5);
          grp.add(lblT, lblB);
        }
      });
      if (comp.kind === 'mcb_3p') {
        const tieBar = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5, 4, 48)), matSys.redInsulMat);
        tieBar.position.set(27, 7, 0);
        grp.add(tieBar);
      }
      ref.lever = subLevers[0];
      grp.userData.subLevers = subLevers;

      const hitM = new THREE.Mesh(
        trackDynGeo(new THREE.BoxGeometry(70, 84, comp.kind === 'mcb_3p' ? 54 : 18)),
        matSys.hitMat
      );
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'telerupteur') {
      const bodyGeo = trackDynGeo(new THREE.ExtrudeGeometry(rcdProfile, { depth: 17.5, bevelEnabled: false }));
      bodyGeo.translate(0, 0, -8.75);
      grp.add(new THREE.Mesh(bodyGeo, matSys.materials[2]));
      const clip = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5, 32, 10)), matSys.materials[0]);
      clip.position.set(-34.5, -26, 0);
      const flagMat = trackDynMat(new THREE.MeshStandardMaterial({ color: comp.isClosed ? 0x22c55e : 0xf97316, roughness: 0.35 }));
      const flag = new THREE.Mesh(
        trackDynGeo(new THREE.CylinderGeometry(4.5, 4.5, 4, 14)),
        flagMat
      );
      flag.rotation.z = Math.PI / 2;
      flag.position.set(35, 0, 0);
      ref.tlFlagMat = flagMat;
      const badgeTL = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(14, 7)), getTermBadgeMat('TL 16A', '#4338ca'));
      badgeTL.rotation.y = Math.PI / 2;
      badgeTL.position.set(31.8, 12, 0);
      grp.add(clip, flag, badgeTL);

      const coilMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35 }));
      addVerticalTerminalPort(grp, 8.5, 41.5, 4.5, coilMat, 'A1', '#7e22ce', 15.95);
      addVerticalTerminalPort(grp, 1.5, 41.5, -4.5, matSys.phaseCollarMat, '1', '#b91c1c', 15.95);
      addVerticalTerminalPort(grp, 8.5, -41.5, 4.5, matSys.neutralCollarMat, 'A2', '#1d4ed8', 15.95);
      addVerticalTerminalPort(grp, 1.5, -41.5, -4.5, matSys.term1Mat, '2', '#c2410c', 15.95);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(68, 84, 18)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'minuterie') {
      const bodyGeo = trackDynGeo(new THREE.ExtrudeGeometry(rcdProfile, { depth: 17.5, bevelEnabled: false }));
      bodyGeo.translate(0, 0, -8.75);
      grp.add(new THREE.Mesh(bodyGeo, matSys.materials[2]));
      const clip = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5, 32, 10)), matSys.materials[0]);
      clip.position.set(-34.5, -26, 0);

      const activeNow = Boolean(comp.secondaryClosed || (comp.energizedTimerSec ?? 0) > 0);
      const dialMat = trackDynMat(new THREE.MeshStandardMaterial({
        color: activeNow ? 0x22c55e : 0xf59e0b,
        emissive: activeNow ? 0x22c55e : 0x000000,
        emissiveIntensity: activeNow ? 0.7 : 0,
        roughness: 0.32
      }));
      const dial = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(5.0, 5.0, 4.2, 16)), dialMat);
      dial.rotation.z = Math.PI / 2;
      dial.position.set(35, -2, 0);
      ref.minFlagMat = dialMat;

      const badgeMin = new THREE.Mesh(
        trackDynGeo(new THREE.PlaneGeometry(15, 7)),
        getTermBadgeMat(`⏱ ${comp.delaySec ?? 6}s`, '#b45309')
      );
      badgeMin.rotation.y = Math.PI / 2;
      badgeMin.position.set(31.8, 12, 0);
      grp.add(clip, dial, badgeMin);

      const coilMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35 }));
      addVerticalTerminalPort(grp, 8.5, 41.5, 4.5, matSys.neutralCollarMat, 'N', '#1d4ed8', 15.95);
      addVerticalTerminalPort(grp, 1.5, 41.5, -4.5, matSys.phaseCollarMat, 'L', '#b91c1c', 15.95);
      addVerticalTerminalPort(grp, 8.5, -41.5, 4.5, coilMat, 'B', '#7e22ce', 15.95);
      addVerticalTerminalPort(grp, 1.5, -41.5, -4.5, matSys.term1Mat, '4', '#c2410c', 15.95);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(68, 84, 18)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'contactor_3p') {
      // Stepped Schneider-style DIN chassis (matches rcdProfile x=-34.8..15.4 + magnet hood x=15.4..34)
      const chasGeo = trackDynGeo(new THREE.ExtrudeGeometry(rcdProfile, { depth: 53, bevelEnabled: false }));
      chasGeo.translate(0, 0, -26.5);
      const hood = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(10, 44, 48)), matSys.mechDarkMat);
      hood.position.set(27, 0, 0);
      const armMat = trackDynMat(new THREE.MeshStandardMaterial({ color: comp.isClosed ? 0x22c55e : 0x38bdf8, roughness: 0.3 }));
      const arm = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(7, 18, 22)), armMat);
      arm.position.set(comp.isClosed ? 30 : 34.5, 0, 0);
      const badgeKm = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(18, 8)), getTermBadgeMat('KM 25A', '#0f766e'));
      badgeKm.rotation.y = Math.PI / 2;
      badgeKm.position.set(32.5, -14, 0);
      grp.add(new THREE.Mesh(chasGeo, matSys.materials[2]), hood, arm, badgeKm);
      ref.armature = arm;

      const contMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35 }));
      const coilMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35 }));
      // 5 aligned stepped terminal pockets top & bottom matching [10, +-41.5, +20/+10/0/-10/-20]
      [
        { z: 20, topLbl: 'L1', botLbl: 'T1', tMat: matSys.phaseCollarMat, bMat: matSys.term1Mat, th: '#b91c1c', bh: '#c2410c' },
        { z: 10, topLbl: 'L2', botLbl: 'T2', tMat: matSys.phaseCollarMat, bMat: matSys.term1Mat, th: '#78350f', bh: '#c2410c' },
        { z: 0, topLbl: 'L3', botLbl: 'T3', tMat: matSys.phaseCollarMat, bMat: matSys.term1Mat, th: '#1e293b', bh: '#c2410c' },
        { z: -10, topLbl: '13', botLbl: '14', tMat: contMat, bMat: contMat, th: '#047857', bh: '#047857' },
        { z: -20, topLbl: 'A1', botLbl: 'A2', tMat: coilMat, bMat: matSys.neutralCollarMat, th: '#7e22ce', bh: '#1d4ed8' }
      ].forEach((p) => {
        addVerticalTerminalPort(grp, 10, 41.5, p.z, p.tMat, p.topLbl, p.th, 15.95);
        addVerticalTerminalPort(grp, 10, -41.5, p.z, p.bMat, p.botLbl, p.bh, 15.95);
      });

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(70, 86, 54)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'thermal_relay_lrd') {
      const body = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(44, 45, 52)), matSys.mechDarkMat);
      body.position.set(2, 0, 0);
      // 3 upward copper stabs plugging cleanly into contactor T1/T2/T3
      [20, 10, 0].forEach((sz) => {
        const stab = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(3.2, 8, 2.2)), matSys.wagoCopperMat);
        stab.position.set(10, 23, sz);
        grp.add(stab);
      });
      const rstBtn = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(3.8, 3.8, 6, 12)), trackDynMat(new THREE.MeshStandardMaterial({ color: 0x2563eb })));
      rstBtn.rotation.z = Math.PI / 2;
      rstBtn.position.set(25, 9, 13);
      const stopBtn = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(6, 7.5, 8)), matSys.redInsulMat);
      stopBtn.position.set(25, 9, -12);
      const flag = new THREE.Mesh(
        trackDynGeo(new THREE.BoxGeometry(4.5, 6.5, 9)),
        trackDynMat(new THREE.MeshStandardMaterial({ color: comp.tripped ? 0xef4444 : 0x22c55e }))
      );
      flag.position.set(25, -5, 0);
      grp.add(body, rstBtn, stopBtn, flag);
      ref.tripFlag = flag;

      const contMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35 }));
      const alarmMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }));
      addVerticalTerminalPort(grp, 10, -22.5, 20, matSys.term1Mat, 'T1', '#c2410c', 23.5);
      addVerticalTerminalPort(grp, 10, -22.5, 10, matSys.term1Mat, 'T2', '#c2410c', 23.5);
      addVerticalTerminalPort(grp, 10, -22.5, 0, matSys.term1Mat, 'T3', '#c2410c', 23.5);
      addVerticalTerminalPort(grp, 16, -22.5, -9, contMat, '95', '#047857', 23.5);
      addVerticalTerminalPort(grp, 16, -22.5, -19, contMat, '96', '#047857', 23.5);
      addVerticalTerminalPort(grp, 7, -22.5, -9, alarmMat, '97', '#b45309', null);
      addVerticalTerminalPort(grp, 7, -22.5, -19, alarmMat, '98', '#b45309', null);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(56, 48, 54)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'aux_1no_1nc' || comp.kind === 'aux_2no' || comp.kind === 'aux_delay_on') {
      const body = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(20, 34, 36)), matSys.materials[2]);
      const capColor = comp.kind === 'aux_delay_on' ? 0xf59e0b : comp.kind === 'aux_2no' ? 0x0ea5e9 : 0x64748b;
      const cap = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5, 14, 24)), trackDynMat(new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.35 })));
      cap.position.set(11, 0, 0);
      grp.add(body, cap);

      const contMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35 }));
      const lbls =
        comp.kind === 'aux_2no'
          ? ['53', '54', '63', '64']
          : comp.kind === 'aux_delay_on'
            ? ['55', '56', '67', '68']
            : ['53', '54', '61', '62'];
      addVerticalTerminalPort(grp, 4, 17, 10, contMat, lbls[0], '#047857', 10.2);
      addVerticalTerminalPort(grp, 4, -17, 10, contMat, lbls[1], '#047857', 10.2);
      addVerticalTerminalPort(grp, 4, 17, -10, contMat, lbls[2], '#047857', 10.2);
      addVerticalTerminalPort(grp, 4, -17, -10, contMat, lbls[3], '#047857', 10.2);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(28, 36, 40)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'jbox_small' || comp.kind === 'jbox_medium' || comp.kind === 'jbox_large') {
      const spec = comp.kind === 'jbox_small'
        ? {
            w: 80, h: 80,
            wagos: [
              { lx: 22.8, ly: 9, lz: 0, ports: 2, colorDotHex: 0xdc2626, rotDeg: 180 },
              { lx: 0, ly: 5, lz: 0, ports: 2, colorDotHex: 0x2563eb, rotDeg: 180 },
              { lx: -22, ly: 9, lz: 0, ports: 2, colorDotHex: 0xf97316, rotDeg: 0 }
            ]
          }
        : comp.kind === 'jbox_medium'
          ? {
              w: 156, h: 112,
              wagos: [
                { lx: -54, ly: 20, lz: 0, ports: 2, colorDotHex: 0xf97316, rotDeg: 0 },
                { lx: -27, ly: 20, lz: 0, ports: 3, colorDotHex: 0x2563eb, rotDeg: 0 },
                { lx: 0, ly: 26, lz: 3, ports: 2, colorDotHex: 0x9333ea, rotDeg: 0 },
                { lx: 27, ly: 16, lz: 5, ports: 2, colorDotHex: 0xc084fc, rotDeg: 0 },
                { lx: 54, ly: 18, lz: 0, ports: 2, colorDotHex: 0xdc2626, rotDeg: 180 }
              ]
            }
          : {
              w: 310, h: 112,
              wagos: [
                { lx: -115, ly: 12, lz: 0, ports: 3, colorDotHex: 0xdc2626, rotDeg: 180 },
                { lx: -82, ly: 12, lz: 0, ports: 3, colorDotHex: 0x78350f, rotDeg: 180 },
                { lx: -49, ly: 12, lz: 0, ports: 3, colorDotHex: 0x334155, rotDeg: 180 },
                { lx: -16, ly: 12, lz: 0, ports: 3, colorDotHex: 0x2563eb, rotDeg: 0 },
                { lx: 17, ly: 12, lz: 0, ports: 3, colorDotHex: 0x16a34a, rotDeg: 0 },
                { lx: 50, ly: 12, lz: 0, ports: 3, colorDotHex: 0xf97316, rotDeg: 0 },
                { lx: 83, ly: 12, lz: 0, ports: 3, colorDotHex: 0x9333ea, rotDeg: 0 },
                { lx: 116, ly: 12, lz: 0, ports: 3, colorDotHex: 0xeab308, rotDeg: 0 }
              ]
            };
      const { grp: jb, lidGrp } = buildLabJunctionBox(comp, spec.w, spec.h, spec.wagos, Boolean(comp.lidOpen ?? true));
      grp.add(jb);
      ref.jBoxLidGroup = lidGrp;

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(46, spec.h + 4, spec.w + 4)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'switch_simple' || comp.kind === 'switch_double' || comp.kind === 'switch_va_et_vient') {
      const sw = new THREE.Group();
      sw.rotation.y = Math.PI / 2;
      const scale = comp.kind === 'switch_double' ? 0.9 : comp.kind === 'switch_va_et_vient' ? 0.95 : 1;
      sw.scale.setScalar(scale);

      sw.add(new THREE.Mesh(swPlateGeo, matSys.plateWhiteMat));
      const bezel = new THREE.Mesh(swBezelGeo, matSys.innerShadowMat); bezel.position.z = 0.2;
      const backP = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(47.5, 47.5, 2.0)), matSys.mechDarkMat); backP.position.z = 1.0;
      const supp = new THREE.Mesh(swSupportGeo, matSys.metalFrameMat); supp.position.z = -2.8;
      const mech = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(44, 44, 18.5)), matSys.mechDarkMat); mech.position.z = -12.05;
      sw.add(bezel, backP, supp, mech);

      if (comp.kind === 'switch_double') {
        const ind1 = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: comp.isClosed ? 1.2 : 0.25 }));
        const r1 = new THREE.Group(); r1.position.set(11.0, 0, 5.5);
        const l1 = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5.5, 1.3, 0.35)), ind1); l1.position.set(0, -14.5, 6.35);
        r1.add(new THREE.Mesh(swHalfRockerGeo, matSys.rockerWhiteMat), l1);
        r1.rotation.x = comp.isClosed ? -0.14 : 0.14;
        const hit1 = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(24, 52, 24)), matSys.hitMat);
        hit1.position.set(0, 0, 6);
        hit1.userData.workshopComp = { id: comp.id, kind: comp.kind };
        r1.add(hit1); componentHits.push(hit1);

        const ind2 = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: comp.secondaryClosed ? 1.2 : 0.25 }));
        const r2 = new THREE.Group(); r2.position.set(-11.0, 0, 5.5);
        const l2 = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(5.5, 1.3, 0.35)), ind2); l2.position.set(0, -14.5, 6.35);
        r2.add(new THREE.Mesh(swHalfRockerGeo, matSys.rockerWhiteMat), l2);
        r2.rotation.x = comp.secondaryClosed ? -0.14 : 0.14;
        const hit2 = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(24, 52, 24)), matSys.hitMat);
        hit2.position.set(0, 0, 6);
        hit2.userData.workshopComp = { id: comp.id, kind: comp.kind, secondary: true };
        r2.add(hit2); componentHits.push(hit2);

        sw.add(r1, r2);
        ref.rocker1 = r1; ref.rocker2 = r2; ref.ind1Mat = ind1; ref.ind2Mat = ind2;
      } else {
        const col = comp.kind === 'switch_va_et_vient' ? 0xa855f7 : 0xf59e0b;
        const indMat = trackDynMat(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: comp.isClosed ? 1.2 : 0.25 }));
        const r = new THREE.Group(); r.position.set(0, 0, 5.5);
        const line = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(8.5, 1.3, 0.35)), indMat); line.position.set(0, -14.5, 6.35);
        r.add(new THREE.Mesh(swRockerGeo, matSys.rockerWhiteMat), line);
        r.rotation.x = comp.isClosed ? -0.14 : 0.14;
        sw.add(r);
        ref.rocker1 = r; ref.ind1Mat = indMat;
      }

      const rearTerms = [
        { x: comp.kind === 'switch_simple' ? 12 : 0, y: 13, z: -25.6, blkMat: matSys.redInsulMat, badge: 'L', badgeHex: '#dc2626', badgeDy: 7.5 },
        { x: comp.kind === 'switch_simple' ? -12 : 12, y: -13, z: -25.6, blkMat: matSys.term1Mat, badge: '1', badgeHex: '#ea580c', badgeDy: -7.5 }
      ];
      if (comp.kind !== 'switch_simple') {
        rearTerms.push({
          x: -12, y: -13, z: -25.6,
          blkMat: trackDynMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35 })),
          badge: '2', badgeHex: '#7e22ce', badgeDy: -7.5
        });
      }
      addRearSwitchTerminals(sw, rearTerms, scale);
      sw.add(createAtlasDecalMesh(atlasTex, [-9, -29.55, 7.85], [9, -29.55, 7.85], [-9, -34.05, 7.85], [9, -34.05, 7.85], 'sw_logo', 0.04));

      grp.add(sw);
      if (comp.kind !== 'switch_double') {
        const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(36, 74, 74)), matSys.hitMat);
        hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
        grp.add(hitM);
        componentHits.push(hitM);
      }
      return ref;
    }

    if (comp.kind === 'lamp_e27') {
      const lamp = new THREE.Group();
      lamp.rotation.y = Math.PI / 2;
      lamp.scale.setScalar(0.64);

      const collarMat = matSys.lampRimMat.clone();
      collarMat.side = THREE.DoubleSide;
      trackDynMat(collarMat);
      const wallCollarGeo = trackDynGeo(new THREE.CylinderGeometry(35, 38, 48, 22, 1, true));
      wallCollarGeo.rotateX(Math.PI / 2);
      const wallCollar = new THREE.Mesh(wallCollarGeo, collarMat);
      wallCollar.position.z = -38.5;

      const baseGeo = trackDynGeo(new THREE.CylinderGeometry(42, 46, 14, 24));
      baseGeo.rotateX(Math.PI / 2);
      const baseMesh = new THREE.Mesh(baseGeo, matSys.lampRimMat);
      baseMesh.position.z = -7;

      const bezel = new THREE.Mesh(trackDynGeo(new THREE.TorusGeometry(40, 4.2, 12, 28)), matSys.lampMetalMat);
      bezel.position.z = 1.5;

      const reflMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.35, metalness: 0.85 }));
      const reflGeo = trackDynGeo(new THREE.CylinderGeometry(36, 36, 4, 22));
      reflGeo.rotateX(Math.PI / 2);
      const reflMesh = new THREE.Mesh(reflGeo, reflMat);
      reflMesh.position.z = -1;

      const e27Geo = trackDynGeo(new THREE.CylinderGeometry(24, 24, 10, 20, 1, true));
      e27Geo.rotateX(Math.PI / 2);
      const e27Mesh = new THREE.Mesh(e27Geo, matSys.lampMetalMat);
      e27Mesh.position.z = 3;

      const termBox = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(34, 20, 8)), matSys.mechDarkMat);
      termBox.position.set(0, 0, -15);
      addRearSwitchTerminals(lamp, [
        { x: 8.5, y: 0, z: -19.5, blkMat: matSys.term1Mat, badge: 'L', badgeHex: '#ea580c', badgeDy: 7.5 },
        { x: -8.5, y: 0, z: -19.5, blkMat: matSys.neutralCollarMat, badge: 'N', badgeHex: '#1d4ed8', badgeDy: 7.5 }
      ]);

      const filMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0xffea75, emissiveIntensity: 0.0, roughness: 0.25, metalness: 0.45 }));
      const stemGeo = trackDynGeo(new THREE.CylinderGeometry(3.0, 3.6, 20, 12));
      stemGeo.rotateX(Math.PI / 2);
      const stemMesh = new THREE.Mesh(stemGeo, filMat);
      stemMesh.position.z = 14;
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7, -7, 10), new THREE.Vector3(-5, 6, 24),
        new THREE.Vector3(0, 10.5, 30), new THREE.Vector3(5, 6, 24), new THREE.Vector3(7, -7, 10)
      ]);
      const filamentMesh = new THREE.Mesh(trackDynGeo(new THREE.TubeGeometry(archCurve, 18, 1.55, 8, false)), filMat);

      const coreMat = trackDynMat(new THREE.MeshBasicMaterial({ color: 0xffde59, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
      const coreMesh = new THREE.Mesh(trackDynGeo(new THREE.SphereGeometry(26.5, 18, 12)), coreMat);
      coreMesh.position.z = 25;
      coreMesh.renderOrder = 5;

      const domeGeo = trackDynGeo(new THREE.SphereGeometry(32, 18, 12));
      domeGeo.scale(1, 1, 1.06);
      const domeMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffc300, emissiveIntensity: 0.0, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.34, depthWrite: false }));
      const domeMesh = new THREE.Mesh(domeGeo, domeMat);
      domeMesh.position.z = 26;
      domeMesh.renderOrder = 6;

      lamp.add(wallCollar, baseMesh, bezel, reflMesh, e27Mesh, termBox, stemMesh, filamentMesh, coreMesh, domeMesh);
      grp.add(lamp);

      ref.lampDomeMat = domeMat;
      ref.lampCoreMat = coreMat;
      ref.lampFilMat = filMat;
      ref.lampReflMat = reflMat;

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.SphereGeometry(28, 10, 8)), matSys.hitMat);
      hitM.position.set(16, 0, 0);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'pushbutton_no' || comp.kind === 'pushbutton_nc' || comp.kind === 'emergency_stop') {
      const pb = new THREE.Group();
      pb.rotation.y = Math.PI / 2;
      const plate = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(58, 58, 10)), matSys.plateWhiteMat);
      const bezel = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(16, 17, 6, 20)), matSys.chromeMat);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.z = 7;

      const col = comp.kind === 'pushbutton_no' ? 0x22c55e : 0xef4444;
      const isMushroom = comp.kind === 'emergency_stop';
      const capGeo = trackDynGeo(
        isMushroom ? new THREE.CylinderGeometry(17, 13, 12, 22) : new THREE.CylinderGeometry(12, 12, 7, 20)
      );
      capGeo.rotateX(Math.PI / 2);
      const cap = new THREE.Mesh(capGeo, trackDynMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })));
      cap.position.z = isMushroom ? (comp.isClosed ? 14 : 9) : 10;

      if (isMushroom) {
        const yRing = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(23, 23, 2, 24)), matSys.yellowGripMat);
        yRing.rotation.x = Math.PI / 2;
        yRing.position.z = 5.5;
        pb.add(yRing);
      }

      const rearMech = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(36, 36, 14)), matSys.mechDarkMat);
      rearMech.position.z = -12;
      pb.add(plate, bezel, cap, rearMech);
      const isNo = comp.kind === 'pushbutton_no';
      addRearSwitchTerminals(pb, [
        { x: 10, y: 12, z: -23.5, blkMat: isNo ? trackDynMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })) : matSys.redInsulMat, badge: isNo ? '13' : '11', badgeHex: isNo ? '#15803d' : '#dc2626', badgeDy: 7 },
        { x: -10, y: -12, z: -23.5, blkMat: matSys.term1Mat, badge: isNo ? '14' : '12', badgeHex: '#ea580c', badgeDy: -7 }
      ]);
      grp.add(pb);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(38, 60, 60)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'pilot_green' || comp.kind === 'pilot_red') {
      const pl = new THREE.Group();
      pl.rotation.y = Math.PI / 2;
      const base = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(50, 50, 10)), matSys.plateWhiteMat);
      const collar = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(14, 15, 6, 20)), matSys.chromeMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.z = 7;
      const hex = comp.kind === 'pilot_green' ? 0x22c55e : 0xef4444;
      const lensMat = trackDynMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.15, roughness: 0.2 }));
      const lens = new THREE.Mesh(trackDynGeo(new THREE.SphereGeometry(12, 16, 12)), lensMat);
      lens.position.z = 11;
      const rear = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(30, 30, 12)), matSys.mechDarkMat);
      rear.position.z = -10;
      pl.add(base, collar, lens, rear);
      addRearSwitchTerminals(pl, [
        { x: 8, y: 10, z: -21.5, blkMat: matSys.term1Mat, badge: 'X1', badgeHex: '#ea580c', badgeDy: 6.5 },
        { x: -8, y: -10, z: -21.5, blkMat: matSys.neutralCollarMat, badge: 'X2', badgeHex: '#1d4ed8', badgeDy: -6.5 }
      ]);
      grp.add(pl);
      ref.lampDomeMat = lensMat;

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(34, 54, 54)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'socket_2pt') {
      const sk = new THREE.Group();
      sk.rotation.y = Math.PI / 2;
      sk.add(new THREE.Mesh(swPlateGeo, matSys.plateWhiteMat));
      const well = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(21, 21, 10, 24)), matSys.innerShadowMat);
      well.rotation.x = Math.PI / 2; well.position.z = 4;
      const pinGeo = trackDynGeo(new THREE.CylinderGeometry(2.2, 2.2, 12, 12));
      pinGeo.rotateX(Math.PI / 2);
      const earthPin = new THREE.Mesh(pinGeo, matSys.chromeMat); earthPin.position.set(0, 10, 9);
      const holeL = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(2.2, 2.2, 4, 12)), matSys.portSocketMat);
      holeL.rotation.x = Math.PI / 2; holeL.position.set(-9, -4, 8);
      const holeN = holeL.clone(); holeN.position.set(9, -4, 8);
      const rear = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(44, 44, 16)), matSys.mechDarkMat); rear.position.z = -12;
      sk.add(well, earthPin, holeL, holeN, rear);
      addRearSwitchTerminals(sk, [
        { x: -10, y: -10, z: -24.0, blkMat: matSys.redInsulMat, badge: 'L', badgeHex: '#dc2626', badgeDy: -7 },
        { x: 10, y: -10, z: -24.0, blkMat: matSys.neutralCollarMat, badge: 'N', badgeHex: '#1d4ed8', badgeDy: -7 },
        { x: 0, y: 13, z: -24.0, blkMat: trackDynMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 })), badge: 'PE', badgeHex: '#15803d', badgeDy: 7 }
      ]);

      if (comp.plugLoadActive) {
        const plug = new THREE.Mesh(
          trackDynGeo(new THREE.CylinderGeometry(16, 16, 22, 20)),
          trackDynMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }))
        );
        plug.rotation.x = Math.PI / 2;
        plug.position.z = 16;
        sk.add(plug);
      }
      grp.add(sk);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(36, 74, 74)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'bell_230v') {
      const bl = new THREE.Group();
      bl.rotation.y = Math.PI / 2;
      bl.add(new THREE.Mesh(swPlateGeo, matSys.plateWhiteMat));
      const backBox = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(44, 44, 14)), matSys.mechDarkMat);
      backBox.position.z = -11;
      const domeMat = trackDynMat(new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.68,
        roughness: 0.24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0
      }));
      const gongGroup = new THREE.Group();
      const dome = new THREE.Mesh(
        trackDynGeo(new THREE.SphereGeometry(20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        domeMat
      );
      dome.rotation.x = Math.PI / 2;
      dome.position.set(0, 3, 7);
      const capNut = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(3.2, 3.2, 4, 12)), matSys.chromeMat);
      capNut.rotation.x = Math.PI / 2;
      capNut.position.set(0, 3, 27);
      const clapper = new THREE.Mesh(trackDynGeo(new THREE.SphereGeometry(4.2, 12, 10)), matSys.chromeMat);
      clapper.position.set(15, -15, 11);
      const strikerArm = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(2.2, 16, 2.2)), matSys.chromeMat);
      strikerArm.rotation.z = -0.55;
      strikerArm.position.set(9, -9, 10);
      gongGroup.add(dome, capNut, clapper, strikerArm);
      ref.bellGong = gongGroup;
      ref.bellDomeMat = domeMat;

      const bellBadge = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(24, 9)), getTermBadgeMat('🔔 230V', '#0f172a'));
      bellBadge.position.set(0, -24, 7.6);
      bl.add(backBox, gongGroup, bellBadge);
      addRearSwitchTerminals(bl, [
        { x: -9, y: 9, z: -22.5, blkMat: matSys.redInsulMat, badge: 'L', badgeHex: '#dc2626', badgeDy: 7 },
        { x: 9, y: -9, z: -22.5, blkMat: matSys.neutralCollarMat, badge: 'N', badgeHex: '#1d4ed8', badgeDy: -7 }
      ]);
      grp.add(bl);

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(44, 74, 74)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    if (comp.kind === 'motor_3p') {
      const mMat = trackDynMat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.38, metalness: 0.48 }));
      const housing = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(28, 28, 66, 20)), mMat);
      housing.rotation.x = Math.PI / 2;
      for (let fz = -24; fz <= 24; fz += 8) {
        const fin = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(30.5, 30.5, 2.2, 18)), mMat);
        fin.rotation.x = Math.PI / 2;
        fin.position.z = fz;
        grp.add(fin);
      }
      // Open industrial bornier (terminal block) with 3 real vertical U1/V1/W1 brass studs + PE earth bolt
      const tbFloor = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(24, 6, 38)), matSys.mechDarkMat);
      tbFloor.position.set(10, 31, 0);
      const tbRimL = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(26, 10, 3)), mMat); tbRimL.position.set(10, 33, 19);
      const tbRimR = tbRimL.clone(); tbRimR.position.set(10, 33, -19);
      const tbRimBack = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(3, 10, 38)), mMat); tbRimBack.position.set(-2, 33, 0);
      grp.add(tbFloor, tbRimL, tbRimR, tbRimBack);

      [
        { z: 12, lbl: 'U1', hex: '#b91c1c' },
        { z: 0, lbl: 'V1', hex: '#78350f' },
        { z: -12, lbl: 'W1', hex: '#1e293b' }
      ].forEach((st) => {
        const stud = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(2.1, 2.1, 8, 12)), matSys.brassMat);
        stud.position.set(10, 35, st.z);
        const nut = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(3.2, 3.2, 2.2, 6)), matSys.screwMetalMat);
        nut.position.set(10, 38, st.z);
        const hole = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(1.4, 1.4, 2.5, 10)), matSys.portSocketMat);
        hole.position.set(10, 38, st.z);
        const lbl = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(8.5, 4.2)), getTermBadgeMat(st.lbl, st.hex));
        lbl.rotation.y = Math.PI / 2;
        lbl.position.set(22.5, 35, st.z);
        grp.add(stud, nut, hole, lbl);
      });

      const peLug = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(8, 6, 8)), matSys.brassMat);
      peLug.position.set(20, -16, 28);
      const peCollar = new THREE.Mesh(trackDynGeo(new THREE.CylinderGeometry(2.4, 2.4, 2, 12)), trackDynMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 })));
      peCollar.position.set(20, -18, 28);
      const peLbl = new THREE.Mesh(trackDynGeo(new THREE.PlaneGeometry(7.5, 3.8)), getTermBadgeMat('PE', '#15803d'));
      peLbl.rotation.y = Math.PI / 2;
      peLbl.position.set(24.8, -16, 28);
      grp.add(peLug, peCollar, peLbl);

      const rotor = new THREE.Group();
      rotor.position.set(22, 0, 35);
      const blade1 = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(4, 42, 4)), matSys.yellowGripMat);
      const blade2 = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(42, 4, 4)), matSys.yellowGripMat);
      rotor.add(blade1, blade2);
      grp.add(housing, rotor);
      ref.motorRotor = rotor;

      const hitM = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(60, 74, 82)), matSys.hitMat);
      hitM.userData.workshopComp = { id: comp.id, kind: comp.kind };
      grp.add(hitM);
      componentHits.push(hitM);
      return ref;
    }

    return ref;
  }

  function addChamferedOrthoWire(pts, colorHex, colorKey, radiusMm, wireId, isSelected, useConduit, complianceSeverity = null) {
    const vectors = [];
    const arcFlags = [];
    for (const p of pts) {
      const v = new THREE.Vector3(p[0], p[1], p[2]);
      const isArc = p[3] === 'arc';
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) continue;
      if (vectors.length === 0 || vectors[vectors.length - 1].distanceTo(v) > 0.05) {
        vectors.push(v);
        arcFlags.push(isArc);
      }
    }
    if (vectors.length < 2) return;

    const curvePath = new THREE.CurvePath();
    let cursor = vectors[0].clone();
    const cornerRadius = 3.6;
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
          hopCount++;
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
      if (cursor.distanceTo(pBefore) > 0.05) curvePath.add(new THREE.LineCurve3(cursor, pBefore));
      curvePath.add(new THREE.QuadraticBezierCurve3(pBefore, corner, pAfter));
      cursor = pAfter;
    }
    const last = vectors[vectors.length - 1];
    if (cursor.distanceTo(last) > 0.05) curvePath.add(new THREE.LineCurve3(cursor, last));
    if (curvePath.curves.length === 0) return;

    const totalLen = Math.max(1, curvePath.getLength());
    const segCount = isMobile
      ? Math.max(14, Math.min(160, Math.round(totalLen / 2.4) + hopCount * 16))
      : Math.max(18, Math.min(220, Math.round(totalLen / 1.9) + hopCount * 18));
    const radialSegs = isMobile ? 6 : 8;
    const tubeGeo = trackDynGeo(new THREE.TubeGeometry(curvePath, segCount, isSelected ? radiusMm * 1.45 : radiusMm, radialSegs, false));
    const mat = isSelected ? wireSelectedMat : getWireMat(colorKey, colorHex);
    const tubeMesh = new THREE.Mesh(tubeGeo, mat);
    if (wireId) {
      tubeMesh.userData.workshopWireId = wireId;
      wireTubeMeshes.set(wireId, tubeMesh);
    }
    dynamicWiresGroup.add(tubeMesh);
    if (complianceSeverity && wireHaloMatMap[complianceSeverity]) {
      const haloGeo = trackDynGeo(new THREE.TubeGeometry(curvePath, segCount, radiusMm * 1.72, radialSegs, false));
      const haloMesh = new THREE.Mesh(haloGeo, wireHaloMatMap[complianceSeverity]);
      haloMesh.renderOrder = 14;
      dynamicWiresGroup.add(haloMesh);
    }
    if (wireId) {
      const wireHitGeo = trackDynGeo(new THREE.TubeGeometry(curvePath, segCount, Math.max(4.6, radiusMm * 3.0), 6, false));
      const wireHitMesh = new THREE.Mesh(wireHitGeo, matSys.hitMat);
      wireHitMesh.userData.workshopWireId = wireId;
      dynamicWiresGroup.add(wireHitMesh);
      wireHits.push(wireHitMesh);
    }

    const tipGeo = trackDynGeo(new THREE.SphereGeometry(radiusMm * 0.92, 8, 6));
    const tipA = new THREE.Mesh(tipGeo, matSys.wagoCopperMat); tipA.position.copy(vectors[0]);
    const tipB = new THREE.Mesh(tipGeo, matSys.wagoCopperMat); tipB.position.copy(last);
    dynamicWiresGroup.add(tipA, tipB);

    if (useConduit && curvePath.curves.length >= 3) {
      const samplesConduit = curvePath.getPoints(18);
      const midIdx = Math.floor(samplesConduit.length / 2);
      const cA = samplesConduit[Math.max(1, midIdx - 2)];
      const cB = samplesConduit[Math.min(samplesConduit.length - 2, midIdx + 2)];
      const cLen = cA.distanceTo(cB);
      if (cLen > 24) {
        const line = new THREE.LineCurve3(cA, cB);
        const cTube = trackDynGeo(new THREE.TubeGeometry(line, 4, radiusMm + 2.6, 8, false));
        dynamicWiresGroup.add(new THREE.Mesh(cTube, matSys.ictaInnerMat));
        const ribGeo = trackDynGeo(new THREE.TorusGeometry(radiusMm + 3.2, 0.75, 6, 10));
        const ribCount = Math.max(4, Math.min(10, Math.round(cLen / 5.5)));
        const ribInst = new THREE.InstancedMesh(ribGeo, matSys.ictaMat, ribCount);
        for (let r = 0; r < ribCount; r++) {
          const u = (r + 0.5) / ribCount;
          const p = line.getPointAt(u);
          const tan = line.getTangentAt(u).normalize();
          dummyRibObj.position.copy(p);
          dummyRibObj.quaternion.setFromUnitVectors(zAxisVec, tan);
          dummyRibObj.updateMatrix();
          ribInst.setMatrixAt(r, dummyRibObj.matrix);
        }
        ribInst.instanceMatrix.needsUpdate = true;
        dynamicWiresGroup.add(ribInst);
      }
    }

    const samples = curvePath.getSpacedPoints(Math.max(14, Math.min(72, Math.round(totalLen / 4.2))));
    if (samples.length >= 2) {
      wireTracks.push({
        wireId,
        samples,
        isBlue: colorKey === 'BLUE',
        isEarth: colorKey === 'GREEN_YELLOW',
        radiusMm,
        phases: [0, 0.5]
      });
    }
  }

  function applyShadowsToGroup(grp) {
    grp.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const isTransparentOrBasic = mats.some((m) => m.transparent || m.visible === false || m.isMeshBasicMaterial);
        const skipMobileShadow = isMobile && (obj.isInstancedMesh || obj.geometry?.type === 'TubeGeometry');
        obj.castShadow = !isTransparentOrBasic && !skipMobileShadow;
        obj.receiveShadow = !mats.some((m) => m.visible === false || m.isMeshBasicMaterial);
      }
    });
  }

  applyShadowsToGroup(rigRoot);

  function rebuildSceneContent(engine, placingKind, selectedTerminalId, selectedWireId, showWireTerminals, movingCompId = null, complianceFindings = [], selectedJBoxGrommets = {}) {
    clearSavedXray();
    dynGeos.forEach((g) => g.dispose());
    dynMats.forEach((m) => m.dispose());
    dynGeos = [];
    dynMats = [];

    clearDynamicGroup(dynamicCompGroup);
    clearDynamicGroup(dynamicWiresGroup);
    clearDynamicGroup(dynamicSlotsGroup);
    clearDynamicGroup(dynamicTermsGroup);
    clearDynamicGroup(dynamicWireHandlesGroup);
    clearDynamicGroup(shortSparkGroup);
    compVisuals.clear();
    slotHits.length = 0;
    terminalHits.length = 0;
    screwHits.length = 0;
    componentHits.length = 0;
    wireHits.length = 0;
    wireHandleHits.length = 0;
    grommetHits.length = 0;
    wireTracks.length = 0;
    wireTubeMeshes.clear();

    const sevRank = { error: 0, non_conforme: 1, warning: 1, suggestion: 2 };
    const wireSeverityMap = new Map();
    const termSeverityMap = new Map();
    for (const f of complianceFindings || []) {
      const sev = f.severity === 'warning' ? 'non_conforme' : f.severity;
      const r = sevRank[sev] ?? 9;
      for (const wid of f.wireIds || []) {
        const cur = wireSeverityMap.get(wid);
        if (!cur || r < (sevRank[cur] ?? 9)) wireSeverityMap.set(wid, sev);
      }
      for (const tid of f.termIds || []) {
        const cur = termSeverityMap.get(tid);
        if (!cur || r < (sevRank[cur] ?? 9)) termSeverityMap.set(tid, sev);
      }
    }

    const comps = engine.getComponents();
    const terminals = engine.getTerminals();
    const wires = engine.getWires();

    for (const c of comps) {
      const visual = buildComponentVisual(c);
      const pos = getComponentWorldPos(c, comps);
      visual.group.position.set(...pos);
      dynamicCompGroup.add(visual.group);
      compVisuals.set(c.id, visual);
    }

    const termRingGeo = trackDynGeo(new THREE.TorusGeometry(3.8, 0.95, 7, 18));
    const termSelRingGeo = trackDynGeo(new THREE.TorusGeometry(5.2, 1.1, 8, 20));
    const termFlagRingGeo = trackDynGeo(new THREE.TorusGeometry(5.8, 1.05, 8, 20));
    const termHitGeo = trackDynGeo(new THREE.SphereGeometry(6.8, 8, 6));
    for (const t of terminals) {
      const wp = engine.getTerminalWorldPos(t);
      const isSel = t.id === selectedTerminalId;
      const termSev = termSeverityMap.get(t.id);
      const roleMat = termRoleMatMap[t.roleHint] || termIdleMat;
      const ring = new THREE.Mesh(
        isSel ? termSelRingGeo : termSev ? termFlagRingGeo : termRingGeo,
        isSel ? termSelectedMat : termSev && termSeverityMatMap[termSev] ? termSeverityMatMap[termSev] : roleMat
      );
      ring.renderOrder = isSel ? 30 : termSev ? 28 : 22;
      ring.position.set(
        wp[0] + t.exitDir[0] * 1.15,
        wp[1] + t.exitDir[1] * 1.15,
        wp[2] + t.exitDir[2] * 1.15
      );
      if (Math.abs(t.exitDir[1]) > 0.5) {
        ring.rotation.x = Math.PI / 2;
      } else if (Math.abs(t.exitDir[0]) > 0.5) {
        ring.rotation.y = Math.PI / 2;
      }
      ring.visible = showWireTerminals || isSel || Boolean(termSev);
      dynamicTermsGroup.add(ring);

      const tHit = new THREE.Mesh(termHitGeo, matSys.hitMat);
      tHit.position.set(...wp);
      tHit.userData.workshopTerm = t;
      dynamicTermsGroup.add(tHit);
      terminalHits.push(tHit);
      screwHits.push(tHit);
    }

    // Incoming 230V~ Mains Supply feed cables from Mains Supply Header Block into RCD & PE Busbar
    const mainRcd = comps.find((c) => c.kind === 'rcd_main');
    if (mainRcd) {
      const nInTerm = terminals.find((t) => t.componentId === mainRcd.id && t.portKey === 'N_IN');
      const lInTerm = terminals.find((t) => t.componentId === mainRcd.id && t.portKey === 'L_IN');
      if (nInTerm) {
        const nWp = engine.getTerminalWorldPos(nInTerm);
        addChamferedOrthoWire(
          [[18, 319, 127], [18, 268, 127], [nWp[0], 268, nWp[2]], nWp],
          0x2563eb, 'BLUE', 1.65, null, false, false, null
        );
      }
      if (lInTerm) {
        const lWp = engine.getTerminalWorldPos(lInTerm);
        addChamferedOrthoWire(
          [[18, 319, 109], [18, 261, 109], [lWp[0], 261, lWp[2]], lWp],
          0xdc2626, 'RED', 1.65, null, false, false, null
        );
      }
    }
    const mainPe = comps.find((c) => c.kind === 'busbar_pe');
    if (mainPe) {
      const pe1Term = terminals.find((t) => t.componentId === mainPe.id && t.portKey === 'PE_1');
      if (pe1Term) {
        const peWp = engine.getTerminalWorldPos(pe1Term);
        addChamferedOrthoWire(
          [[4, 319, 86], [peWp[0], 319, 86], [peWp[0], 264, 86], [peWp[0], 264, peWp[2]], peWp],
          0x16a34a, 'GREEN_YELLOW', 1.65, null, false, false, null
        );
      }
    }

    // Clickable Front Pop-Out Terminal Badges for rear-terminal devices (zero board-flipping required)
    if (boardVisible && !wireXrayEnabled) {
      const rearByComp = new Map();
      for (const t of terminals) {
        if (!t.isRear) continue;
        if (!rearByComp.has(t.componentId)) rearByComp.set(t.componentId, []);
        rearByComp.get(t.componentId).push(t);
      }
      if (rearByComp.size > 0) {
        const popBadgeGeo = trackDynGeo(new THREE.PlaneGeometry(14.5, 7.6));
        const popRingGeo = trackDynGeo(new THREE.TorusGeometry(6.2, 1.0, 7, 18));
        const popSelRingGeo = trackDynGeo(new THREE.TorusGeometry(7.6, 1.3, 8, 20));
        const popHitGeo = trackDynGeo(new THREE.SphereGeometry(9.8, 8, 6));
        const roleHexMap = {
          L: '#dc2626',
          N: '#1d4ed8',
          PE: '#15803d',
          COIL: '#7e22ce',
          CONTACT: '#047857',
          SWITCHED_RETURN: '#d97706'
        };
        const stemMat = trackDynMat(new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 }));

        for (const [compId, rTerms] of rearByComp.entries()) {
          const comp = comps.find((c) => c.id === compId);
          if (!comp) continue;
          const cp = getComponentWorldPos(comp, comps);
          const dirY = cp[1] >= -90 ? 1 : -1;

          for (const rt of rTerms) {
            const popPos = getFrontPopOutWorldPos(rt, comp, comps, rTerms);
            const isSel = rt.id === selectedTerminalId;
            const termSev = termSeverityMap.get(rt.id);
            const visibleBadge = showWireTerminals || isSel || Boolean(termSev);

            if (visibleBadge) {
              const shortLbl = getShortTermBadge(rt);
              const bgHex = isSel
                ? '#0284c7'
                : termSev === 'error'
                  ? '#b91c1c'
                  : roleHexMap[rt.roleHint] || '#334155';

              const pill = new THREE.Mesh(popBadgeGeo, getTermBadgeMat(shortLbl, bgHex, '#ffffff'));
              pill.rotation.y = Math.PI / 2;
              pill.position.set(popPos[0] + 0.6, popPos[1], popPos[2]);
              pill.renderOrder = isSel ? 31 : 27;

              const halo = new THREE.Mesh(
                isSel || termSev ? popSelRingGeo : popRingGeo,
                isSel ? termSelectedMat : termSev && termSeverityMatMap[termSev] ? termSeverityMatMap[termSev] : (rearBadgeRoleMatMap[rt.roleHint] || termIdleMat)
              );
              halo.rotation.y = Math.PI / 2;
              halo.position.set(popPos[0] + 0.2, popPos[1], popPos[2]);
              halo.renderOrder = isSel ? 30 : 26;

              const stemLen = 11;
              const stem = new THREE.Mesh(trackDynGeo(new THREE.BoxGeometry(1.2, stemLen, 1.2)), stemMat);
              stem.position.set(popPos[0] - 1, popPos[1] - dirY * (stemLen * 0.5 + 3.8), popPos[2]);

              dynamicTermsGroup.add(pill, halo, stem);
            }

            const fHit = new THREE.Mesh(popHitGeo, matSys.hitMat);
            fHit.position.set(...popPos);
            fHit.userData.workshopTerm = rt;
            fHit.userData.isFrontPopOut = true;
            dynamicTermsGroup.add(fHit);
            terminalHits.push(fHit);
            screwHits.push(fHit);
          }
        }
      }
    }

    const movingComp = movingCompId ? comps.find((c) => c.id === movingCompId) : null;
    const slotKind = movingComp ? movingComp.kind : placingKind;
    if (slotKind) {
      const def = getCatalogItem(slotKind);
      const canUseSlot = (idx, attId) =>
        movingComp ? engine.canMoveTo(movingComp.id, idx, attId) : engine.canPlaceAt(slotKind, idx, attId);

      if (def?.mountZone === 'din_rail') {
        const slotGeo = trackDynGeo(new THREE.BoxGeometry(26, 74, Math.max(8, def.slotWidth * DIN_SLOT_PITCH_MM - 5)));
        for (let i = 0; i <= DIN_TOTAL_SLOTS - def.slotWidth; i++) {
          if (!canUseSlot(i)) continue;
          const pos = getDinSlotWorldPos(i, def.slotWidth);
          const pad = new THREE.Mesh(slotGeo, slotOpenMat);
          pad.position.set(pos[0] + 10, pos[1], pos[2]);
          pad.userData.workshopSlot = { zone: 'din_rail', index: i };
          dynamicSlotsGroup.add(pad);
          slotHits.push(pad);
        }
      } else if (def?.mountZone === 'earth_rail') {
        const slotGeo = trackDynGeo(new THREE.BoxGeometry(24, 24, 50));
        for (let i = 0; i < EARTH_RAIL_SLOTS; i++) {
          if (!canUseSlot(i)) continue;
          const pos = getEarthSlotWorldPos(i);
          const pad = new THREE.Mesh(slotGeo, slotOpenMat);
          pad.position.set(pos[0] + 4, pos[1], pos[2]);
          pad.userData.workshopSlot = { zone: 'earth_rail', index: i };
          dynamicSlotsGroup.add(pad);
          slotHits.push(pad);
        }
      } else if (def?.mountZone === 'field_rail_1' || def?.mountZone === 'field_rail_2') {
        const railIdx = def.mountZone === 'field_rail_1' ? 1 : 2;
        const padW = def.slotWidth * 74 + (def.slotWidth - 1) * 14;
        const slotGeo = trackDynGeo(new THREE.BoxGeometry(22, 70, padW));
        for (let i = 0; i <= FIELD_RAIL_SLOTS - def.slotWidth; i++) {
          if (!canUseSlot(i)) continue;
          const pos = getFieldSlotWorldPos(railIdx, i, def.slotWidth, getMountXForKind(slotKind));
          const pad = new THREE.Mesh(slotGeo, slotOpenMat);
          pad.position.set(pos[0] + 8, pos[1], pos[2]);
          pad.userData.workshopSlot = { zone: def.mountZone, index: i };
          dynamicSlotsGroup.add(pad);
          slotHits.push(pad);
        }
      } else if (def?.mountZone === 'contactor_bottom' || def?.mountZone === 'contactor_top') {
        const padGeo = trackDynGeo(new THREE.BoxGeometry(28, 36, 44));
        for (const c of comps) {
          if (c.kind !== 'contactor_3p') continue;
          if (!canUseSlot(0, c.id)) continue;
          const p = getComponentWorldPos(c, comps);
          const pad = new THREE.Mesh(padGeo, slotOpenMat);
          pad.position.set(
            def.mountZone === 'contactor_top' ? p[0] + 32 : p[0] + 4,
            def.mountZone === 'contactor_top' ? p[1] + 8 : p[1] - 58,
            p[2]
          );
          pad.userData.workshopSlot = { zone: def.mountZone, index: 0, attachedToId: c.id };
          dynamicSlotsGroup.add(pad);
          slotHits.push(pad);
        }
      }
    }

    // Render extended rubber gland sleeves on JBox edges & interactive knockout dots in wire mode
    const jboxComps = comps.filter((c) => c.kind?.startsWith('jbox_'));
    if (jboxComps.length > 0) {
      const activeGromKeysByComp = new Map();
      for (const jc of jboxComps) {
        const s = new Set(Array.isArray(jc.activatedGrommets) ? jc.activatedGrommets : []);
        const chosen = selectedJBoxGrommets?.[jc.id];
        if (chosen) s.add(chosen);
        activeGromKeysByComp.set(jc.id, s);
      }
      for (const w of wires) {
        const tF = engine.getTerminalById(w.fromTerminalId);
        const tT = engine.getTerminalById(w.toTerminalId);
        if (tF && activeGromKeysByComp.has(tF.componentId)) {
          const gk = w.fromGrommetKey || w.resolvedFromGrommetKey;
          if (gk) activeGromKeysByComp.get(tF.componentId).add(gk);
        }
        if (tT && activeGromKeysByComp.has(tT.componentId)) {
          const gk = w.toGrommetKey || w.resolvedToGrommetKey;
          if (gk) activeGromKeysByComp.get(tT.componentId).add(gk);
        }
      }

      const worldSleeveCache = new Map();
      const getWorldStadiumSet = (widthMm, isVertY) => {
        const key = `${widthMm}_${isVertY ? 'Y' : 'Z'}`;
        if (!worldSleeveCache.has(key)) {
          const collarGeo = createStadiumExtrudeGeo(widthMm + 2.6, 14.2, 4.4);
          const sleeveGeo = createStadiumExtrudeGeo(widthMm, 12.2, 14.5);
          const throatGeo = createStadiumExtrudeGeo(Math.max(10, widthMm - 3.2), 8.6, 1.8);
          const ringGeo = createStadiumRingGeo(widthMm + 0.6, 12.6, 1.35);
          for (const g of [collarGeo, sleeveGeo, throatGeo, ringGeo]) {
            if (isVertY) {
              g.rotateX(Math.PI / 2);
              g.rotateY(Math.PI / 2);
            } else {
              g.rotateZ(Math.PI / 2);
            }
          }
          worldSleeveCache.set(key, { collarGeo, sleeveGeo, throatGeo, ringGeo });
        }
        return worldSleeveCache.get(key);
      };
      const gromDotGeo = trackDynGeo(new THREE.SphereGeometry(2.4, 10, 8));
      const gromHitGeo = trackDynGeo(new THREE.SphereGeometry(12.0, 8, 6));

      for (const jc of jboxComps) {
        const activeSet = activeGromKeysByComp.get(jc.id);
        const chosenKey = selectedJBoxGrommets?.[jc.id] ?? null;
        const edgePts = getJBoxEdgePoints(jc, comps);
        for (const gp of edgePts) {
          const isOpen = activeSet.has(gp.grommetKey);
          const isChosen = chosenKey === gp.grommetKey;
          const isVertY = gp.dir[1] !== 0;
          const gSet = getWorldStadiumSet(gp.widthMm ?? 26, isVertY);

          if (isOpen) {
            const collar = new THREE.Mesh(gSet.collarGeo, jBoxSleeveMat);
            collar.position.set(
              gp.rimPos[0],
              gp.rimPos[1] + gp.dir[1] * 1.6,
              gp.rimPos[2] + gp.dir[2] * 1.6
            );
            const sleeve = new THREE.Mesh(gSet.sleeveGeo, jBoxSleeveMat);
            sleeve.position.set(
              gp.rimPos[0],
              gp.rimPos[1] + gp.dir[1] * 7.8,
              gp.rimPos[2] + gp.dir[2] * 7.8
            );
            const innerThroat = new THREE.Mesh(gSet.throatGeo, matSys.ictaInnerMat);
            innerThroat.position.set(
              gp.sleeveTip[0],
              gp.sleeveTip[1] - gp.dir[1] * 0.4,
              gp.sleeveTip[2] - gp.dir[2] * 0.4
            );
            const tipCuff = new THREE.Mesh(gSet.ringGeo, isChosen ? grommetSelectedMat : grommetOpenMat);
            tipCuff.position.set(...gp.sleeveTip);
            tipCuff.renderOrder = 25;
            dynamicCompGroup.add(collar, sleeve, innerThroat);
            dynamicTermsGroup.add(tipCuff);
          }

          if (showWireTerminals) {
            const mat = isChosen ? grommetSelectedMat : isOpen ? grommetOpenMat : grommetIdleMat;
            const ringPos = isOpen ? gp.sleeveTip : gp.rimPos;
            const dot = new THREE.Mesh(gromDotGeo, mat);
            dot.position.set(...ringPos);
            dot.renderOrder = 27;
            const rimHalo = new THREE.Mesh(gSet.ringGeo, mat);
            rimHalo.position.set(...gp.rimPos);
            rimHalo.renderOrder = 26;
            const hit = new THREE.Mesh(gromHitGeo, matSys.hitMat);
            hit.position.set(
              (gp.rimPos[0] + ringPos[0]) * 0.5,
              (gp.rimPos[1] + ringPos[1]) * 0.5,
              (gp.rimPos[2] + ringPos[2]) * 0.5
            );
            hit.userData.jboxGrommet = gp;
            dynamicTermsGroup.add(dot, rimHalo, hit);
            grommetHits.push(hit);
          }
        }
      }
    }

    for (const w of wires) {
      const colInfo = WIRE_COLOR_OPTIONS.find((o) => o.color === w.color);
      const diamInfo = WIRE_DIAMETER_OPTIONS.find((o) => o.mm2 === w.diameterMm2);
      const isSelWire = w.id === selectedWireId;
      addChamferedOrthoWire(
        w.waypoints,
        colInfo?.hex ?? 0xdc2626,
        w.color,
        diamInfo?.radius3D ?? 1.25,
        w.id,
        isSelWire,
        w.useConduit,
        wireSeverityMap.get(w.id) ?? null
      );
      const editablePts = w.orthoWaypoints || w.waypoints;
      if (isSelWire && !selectedTerminalId && showWireTerminals && Array.isArray(editablePts) && editablePts.length >= 2) {
        const handleVisGeo = trackDynGeo(new THREE.SphereGeometry(3.2, 10, 8));
        const handleHitGeo = trackDynGeo(new THREE.SphereGeometry(11, 8, 6));
        for (let i = 0; i < editablePts.length - 1; i++) {
          const a = editablePts[i];
          const b = editablePts[i + 1];
          const segLen = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
          const isEndpointLeg = i === 0 || i === editablePts.length - 2;
          if (segLen < (isEndpointLeg ? 26 : 18)) continue;
          const mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
          const hVis = new THREE.Mesh(handleVisGeo, wireHandleMat);
          hVis.position.set(...mid);
          hVis.renderOrder = 31;
          const hHit = new THREE.Mesh(handleHitGeo, matSys.hitMat);
          hHit.position.set(...mid);
          hHit.userData.wireHandle = { wireId: w.id, segIdx: i, midpoint: mid, segA: a, segB: b };
          dynamicWireHandlesGroup.add(hVis, hHit);
          wireHandleHits.push(hHit);
        }
      }
    }

    // Insulated wires cross via explicit semicircular bridges; real electrical short circuits
    // are modeled accurately by the MNA solver in workshopEngine.js.
    cachedShortWireIds = new Set();

    applyShadowsToGroup(dynamicCompGroup);
    applyShadowsToGroup(dynamicWiresGroup);
    if (wireXrayEnabled) applyWireXrayToScene(true);
  }

  let boardVisible = true;
  let motorSpinAngle = 0;
  let wireXrayEnabled = false;
  const xraySaved = [];
  const xrayCloneMats = [];

  function cloneGhostMaterial(orig) {
    if (!orig) return orig;
    if (Array.isArray(orig)) return orig.map(cloneGhostMaterial);
    if (orig.visible === false) return orig;
    const g = orig.clone();
    g.transparent = true;
    g.opacity = 0.22;
    g.depthWrite = false;
    xrayCloneMats.push(g);
    return g;
  }

  function clearSavedXray() {
    while (xraySaved.length > 0) {
      const { mesh, origMat, origCast, origRecv } = xraySaved.pop();
      mesh.material = origMat;
      mesh.castShadow = origCast;
      mesh.receiveShadow = origRecv;
    }
    while (xrayCloneMats.length > 0) {
      xrayCloneMats.pop().dispose();
    }
  }

  function applyWireXrayToScene(enabled) {
    clearSavedXray();
    if (!enabled) return;
    [dynamicCompGroup, tableauGroup].forEach((rootGrp) => {
      rootGrp.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        if (mats.every((m) => m.visible === false)) return;
        xraySaved.push({ mesh: obj, origMat: obj.material, origCast: obj.castShadow, origRecv: obj.receiveShadow });
        obj.material = cloneGhostMaterial(obj.material);
        obj.castShadow = false;
        obj.receiveShadow = false;
      });
    });
  }

  function setWirePreview(points = [], vias = [], colorHex = 0x00e676, snapTermPos = null, snapTermDir = null, dimWireId = null) {
    clearDynamicGroup(dynamicPreviewGroup);
    while (previewGeos.length > 0) previewGeos.pop().dispose();
    while (previewMats.length > 0) previewMats.pop().dispose();

    for (const [id, mesh] of wireTubeMeshes.entries()) {
      mesh.visible = id !== dimWireId;
    }

    const pts = Array.isArray(points) ? points.map((p) => new THREE.Vector3(...p)) : [];
    if (pts.length >= 2) {
      const curve = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i].distanceTo(pts[i + 1]) > 0.2) {
          curve.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
        }
      }
      if (curve.curves.length > 0) {
        const len = Math.max(1, curve.getLength());
        const segs = Math.max(8, Math.min(48, Math.round(len / 5)));
        const geo = trackPrevGeo(new THREE.TubeGeometry(curve, segs, 1.35, 6, false));
        const mat = trackPrevMat(new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.78,
          depthTest: false
        }));
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 32;
        dynamicPreviewGroup.add(mesh);
      }
    }

    if (Array.isArray(vias) && vias.length > 0) {
      const viaGeo = trackPrevGeo(new THREE.SphereGeometry(2.9, 10, 8));
      const viaMat = trackPrevMat(new THREE.MeshBasicMaterial({ color: 0x00e676, depthTest: false }));
      for (const v of vias) {
        const dot = new THREE.Mesh(viaGeo, viaMat);
        dot.position.set(...v);
        dot.renderOrder = 33;
        dynamicPreviewGroup.add(dot);
      }
    }

    if (snapTermPos) {
      const haloGeo = trackPrevGeo(new THREE.TorusGeometry(6.0, 1.25, 8, 22));
      const haloMat = trackPrevMat(new THREE.MeshBasicMaterial({ color: 0x00e676, depthTest: false }));
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(...snapTermPos);
      if (snapTermDir && Math.abs(snapTermDir[1]) > 0.5) halo.rotation.x = Math.PI / 2;
      else if (snapTermDir && Math.abs(snapTermDir[0]) > 0.5) halo.rotation.y = Math.PI / 2;
      halo.renderOrder = 34;
      dynamicPreviewGroup.add(halo);
    }
  }

  return {
    rigRoot,
    rotationGuideCircle,
    controlHandleHits,
    slotHits,
    terminalHits,
    screwHits,
    componentHits,
    wireHits,
    wireHandleHits,
    grommetHits,
    wirePlaneFrontMesh,
    wirePlaneRearMesh,
    rebuildSceneContent,
    setWirePreview,
    setWireXray(enabled) {
      const next = Boolean(enabled);
      if (wireXrayEnabled === next && (!next || xraySaved.length > 0)) return;
      wireXrayEnabled = next;
      applyWireXrayToScene(next);
    },
    isWireXray() {
      return wireXrayEnabled;
    },
    setBoardVisible(visible) {
      boardVisible = visible;
      workboardMeshes.forEach((m) => { m.visible = visible; });
    },
    isBoardVisible() {
      return boardVisible;
    },
    setEnclosureCoverOpen(open) {
      panelDoorGroup.visible = !open;
    },
    positionScrewdriverAt(termPosWorld = null, isRear = false, spinRad = 0) {
      if (!termPosWorld) {
        screwdriverGroup.visible = false;
        return;
      }
      screwdriverGroup.visible = true;
      if (isRear) {
        screwdriverGroup.position.set(termPosWorld[0] - 2.5, termPosWorld[1], termPosWorld[2]);
        screwdriverGroup.rotation.set(spinRad, Math.PI, 0);
      } else {
        screwdriverGroup.position.set(termPosWorld[0] + 2.5, termPosWorld[1], termPosWorld[2]);
        screwdriverGroup.rotation.set(spinRad, 0, 0);
      }
    },
    applyTelemetry(telemetry, branchCurrents, dt, flowEnabled = true) {
      let animMoving = false;
      for (const [id, ref] of compVisuals.entries()) {
        const comp = ref.comp;
        if (comp.kind === 'rcd_main' || comp.kind === 'rcd_4p' || comp.kind === 'mcb_1pn' || comp.kind === 'mcb_3p') {
          const targetRot = comp.isClosed && !comp.tripped ? 0 : Math.PI / 2;
          const subs = ref.group.userData.subLevers ?? (ref.lever ? [ref.lever] : []);
          subs.forEach((lv) => {
            const diff = targetRot - lv.rotation.z;
            if (Math.abs(diff) > 0.002) {
              lv.rotation.z += diff * Math.min(1, dt * 14);
              animMoving = true;
            } else {
              lv.rotation.z = targetRot;
            }
          });
        } else if (ref.jBoxLidGroup) {
          ref.jBoxLidGroup.visible = !comp.lidOpen;
        } else if (ref.rocker1) {
          const t1 = comp.isClosed ? -0.14 : 0.14;
          if (Math.abs(t1 - ref.rocker1.rotation.x) > 0.002) {
            ref.rocker1.rotation.x += (t1 - ref.rocker1.rotation.x) * Math.min(1, dt * 16);
            animMoving = true;
          } else ref.rocker1.rotation.x = t1;
          if (ref.ind1Mat) ref.ind1Mat.emissiveIntensity = comp.isClosed ? 1.2 : 0.25;
          if (ref.rocker2) {
            const t2 = comp.secondaryClosed ? -0.14 : 0.14;
            if (Math.abs(t2 - ref.rocker2.rotation.x) > 0.002) {
              ref.rocker2.rotation.x += (t2 - ref.rocker2.rotation.x) * Math.min(1, dt * 16);
              animMoving = true;
            } else ref.rocker2.rotation.x = t2;
            if (ref.ind2Mat) ref.ind2Mat.emissiveIntensity = comp.secondaryClosed ? 1.2 : 0.25;
          }
        } else if (comp.kind === 'telerupteur' && ref.tlFlagMat) {
          ref.tlFlagMat.color.setHex(comp.isClosed ? 0x22c55e : 0xf97316);
        } else if (comp.kind === 'minuterie' && ref.minFlagMat) {
          const rem = telemetry.timerRemaining?.[id] ?? 0;
          const on = Boolean(comp.secondaryClosed || rem > 0);
          ref.minFlagMat.color.setHex(on ? 0x22c55e : 0xf59e0b);
          ref.minFlagMat.emissive.setHex(on ? 0x22c55e : 0x000000);
          ref.minFlagMat.emissiveIntensity = on ? 0.75 : 0;
          if (rem > 0) animMoving = true;
        } else if (comp.kind === 'bell_230v' && ref.bellGong) {
          const ringing = Boolean(telemetry.bellRinging?.[id]);
          if (ringing) {
            ref.bellGong.position.x = Math.sin(performance.now() * 0.055) * 1.35;
            if (ref.bellDomeMat) ref.bellDomeMat.emissiveIntensity = 0.45 + 0.35 * Math.abs(Math.sin(performance.now() * 0.03));
            animMoving = true;
          } else {
            ref.bellGong.position.x = 0;
            if (ref.bellDomeMat) ref.bellDomeMat.emissiveIntensity = 0;
          }
        } else if (comp.kind === 'contactor_3p' && ref.armature) {
          const closed = Boolean(telemetry.contactorEnergized[id]);
          ref.armature.position.x = closed ? 30 : 34.5;
          ref.armature.material.color.setHex(closed ? 0x22c55e : 0x38bdf8);
        } else if (comp.kind === 'thermal_relay_lrd' && ref.tripFlag) {
          ref.tripFlag.material.color.setHex(comp.tripped ? 0xef4444 : 0x22c55e);
        } else if (comp.kind === 'lamp_e27' && ref.lampDomeMat) {
          const lit = telemetry.lampLitRatio[id] ?? 0;
          ref.lampDomeMat.emissiveIntensity = lit * 1.15;
          ref.lampDomeMat.opacity = 0.32 + lit * 0.22;
          if (ref.lampCoreMat) ref.lampCoreMat.opacity = lit * 0.65;
          if (ref.lampFilMat) ref.lampFilMat.emissiveIntensity = lit * 3.4;
          if (ref.lampReflMat) {
            ref.lampReflMat.emissive.setHex(0xfde047);
            ref.lampReflMat.emissiveIntensity = lit * 0.35;
          }
        } else if ((comp.kind === 'pilot_green' || comp.kind === 'pilot_red') && ref.lampDomeMat) {
          const lit = telemetry.lampLitRatio[id] ?? 0;
          ref.lampDomeMat.emissiveIntensity = 0.12 + lit * 2.2;
        } else if (comp.kind === 'motor_3p' && ref.motorRotor) {
          const dir = telemetry.motorDirection[id] ?? 'stopped';
          if (dir === 'forward' || dir === 'reverse') {
            motorSpinAngle += dt * (dir === 'reverse' ? -9.5 : 9.5);
            ref.motorRotor.rotation.z = motorSpinAngle;
            animMoving = true;
          }
        }
      }

      let blueCount = 0;
      let amberCount = 0;
      if (flowEnabled) {
        flowPhaseTime += dt;
        for (const tr of wireTracks) {
          if (tr.samples.length < 2) continue;
          const curA = Math.abs(branchCurrents[tr.wireId] ?? 0);
          if (curA <= 0.005) continue;
          const speed = Math.min(1.8, 0.25 + curA * 0.22);
          const n = tr.samples.length - 1;
          for (let bi = 0; bi < 2; bi++) {
            const u = ((flowPhaseTime * speed + tr.phases[bi]) % 1 + 1) % 1;
            const idxFloat = Math.min(n - 1e-4, Math.max(0, u * n));
            const i0 = Math.max(0, Math.min(n - 1, Math.floor(idxFloat)));
            dummyBeadObj.position.lerpVectors(tr.samples[i0], tr.samples[i0 + 1], idxFloat - i0);
            dummyBeadObj.updateMatrix();
            if (tr.isBlue && blueCount < 32) blueBeadInst.setMatrixAt(blueCount++, dummyBeadObj.matrix);
            else if (!tr.isBlue && amberCount < 32) amberBeadInst.setMatrixAt(amberCount++, dummyBeadObj.matrix);
          }
        }
      }
      blueBeadInst.count = blueCount;
      amberBeadInst.count = amberCount;
      if (blueCount > 0) blueBeadInst.instanceMatrix.needsUpdate = true;
      if (amberCount > 0) amberBeadInst.instanceMatrix.needsUpdate = true;
      return { animMoving, hasFlow: blueCount > 0 || amberCount > 0 };
    },
    dispose() {
      clearSavedXray();
      dynGeos.forEach((g) => g.dispose());
      dynMats.forEach((m) => m.dispose());
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      atlasTex.dispose();
    }
  };
}
