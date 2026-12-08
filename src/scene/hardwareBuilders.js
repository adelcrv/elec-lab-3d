import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import {
  roundedRectShape,
  roundedRectPath,
  drawNeutralBadge,
  drawLeverFaceCanvas,
  drawBackTermBadge
} from './materials.js';

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/gltf/');
const driviaGltfLoader = new GLTFLoader();
driviaGltfLoader.setDRACOLoader(dracoLoader);

function addTriplanarUVs(geo) {
  const pos = geo.attributes.position.array;
  const norm = geo.attributes.normal.array;
  const uvs = new Float32Array((pos.length / 3) * 2);
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
    const ax = Math.abs(norm[i]), ay = Math.abs(norm[i + 1]), az = Math.abs(norm[i + 2]);
    if (ax >= ay && ax >= az) {
      uvs[j] = pos[i + 2]; uvs[j + 1] = pos[i + 1];
    } else if (ay >= ax && ay >= az) {
      uvs[j] = pos[i]; uvs[j + 1] = pos[i + 2];
    } else {
      uvs[j] = pos[i]; uvs[j + 1] = pos[i + 1];
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function drawUpperCanvas() {
  const c = document.createElement('canvas');
  c.width = 1020; c.height = 420;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d81e05';
  ctx.fillRect(42, 42, 48, 125);
  ctx.fillRect(98, 42, 48, 48);
  ctx.fillRect(98, 119, 48, 48);
  ctx.font = '900 112px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('legrand', 165, 44);
  ctx.fillStyle = '#1f2937';
  ctx.font = '800 118px Arial, sans-serif';
  ctx.fillText('DNX³', 42, 222);
  ctx.fillStyle = '#111827';
  ctx.font = '900 128px Arial, sans-serif';
  ctx.fillText('C10', 735, 212);
  return c;
}

function drawBreakerLowerCanvas(lowerCanvas, customLabel) {
  const ctx = lowerCanvas.getContext('2d');
  ctx.clearRect(0, 0, lowerCanvas.width, lowerCanvas.height);

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 34, 290, 118);
  ctx.fillStyle = '#111827';
  ctx.font = '800 84px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('4500', 64, 96);

  ctx.strokeRect(354, 72, 74, 80);
  ctx.font = '800 54px Arial, sans-serif';
  ctx.fillText('3', 376, 114);

  ctx.font = '700 66px Arial, sans-serif';
  ctx.fillText('230 V~', 42, 222);
  ctx.fillStyle = '#374151';
  ctx.font = '700 58px monospace';
  ctx.fillText('4067 71', 42, 304);

  ctx.fillStyle = '#1f2937';
  ctx.font = '800 54px Arial, sans-serif';
  ctx.fillText('CE', 42, 396);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(215, 392, 54, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '800 40px Arial, sans-serif';
  ctx.fillText('NF', 186, 394);

  // مخطط رمز القاطع المغناطيسي الحراري Unipolaire + Neutre (1P+N)
  ctx.strokeStyle = '#1f2937';
  ctx.fillStyle = '#1f2937';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const xN = 635;
  const xP = 835;

  ctx.beginPath();
  ctx.moveTo(xN, 48); ctx.lineTo(xN, 122);
  ctx.moveTo(xN - 14, 122); ctx.lineTo(xN + 14, 122);
  ctx.moveTo(xN, 202); ctx.lineTo(xN - 28, 128);
  ctx.moveTo(xN, 202); ctx.lineTo(xN, 404);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(xP, 48); ctx.lineTo(xP, 122);
  ctx.moveTo(xP - 13, 109); ctx.lineTo(xP + 13, 135);
  ctx.moveTo(xP + 13, 109); ctx.lineTo(xP - 13, 135);
  ctx.moveTo(xP, 202); ctx.lineTo(xP - 28, 128);
  ctx.moveTo(xP, 202); ctx.lineTo(xP, 228);
  ctx.lineTo(xP + 32, 228);
  ctx.lineTo(xP + 32, 276);
  ctx.lineTo(xP, 276);
  ctx.lineTo(xP, 300);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(xP, 328, 28, -Math.PI / 2, Math.PI / 2, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(xP, 356); ctx.lineTo(xP, 404);
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([14, 11]);
  ctx.moveTo(xN - 14, 165); ctx.lineTo(xP - 14, 165);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '800 42px Arial, sans-serif';
  ctx.fillStyle = '#0284c7';
  ctx.fillText('N', xN - 52, 74);
  ctx.fillText('N', xN - 52, 384);
  ctx.fillStyle = '#1f2937';
  ctx.fillText('1', xP + 26, 74);
  ctx.fillText('2', xP + 26, 384);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(42, 468, 936, 200);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 8;
  ctx.strokeRect(42, 468, 936, 200);

  ctx.fillStyle = '#d81e05';
  ctx.fillRect(46, 472, 928, 22);

  if (customLabel.trim()) {
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 94px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(customLabel.trim(), 510, 582, 880);
    ctx.textAlign = 'left';
  }
}

function drawRcdUpperCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 360;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d81e05';
  ctx.fillRect(36, 30, 36, 94);
  ctx.fillRect(78, 30, 36, 36);
  ctx.fillRect(78, 88, 36, 36);
  ctx.font = '900 84px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('legrand', 132, 32);

  ctx.fillStyle = '#1f2937';
  ctx.font = '800 80px Arial, sans-serif';
  ctx.fillText('DX³-ID', 36, 155);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 86px Arial, sans-serif';
  ctx.fillText('40A', 36, 252);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('30mA', 245, 252);

  ctx.fillStyle = '#1f2937';
  ctx.font = '800 56px Arial, sans-serif';
  ctx.fillText('T', 745, 48);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 8;
  ctx.strokeRect(565, 245, 130, 82);
  ctx.beginPath();
  ctx.moveTo(585, 286);
  ctx.bezierCurveTo(605, 252, 625, 252, 630, 286);
  ctx.bezierCurveTo(635, 320, 655, 320, 675, 286);
  ctx.stroke();
  return c;
}

function drawRcdLowerCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 420;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f2937';
  ctx.font = '800 66px Arial, sans-serif';
  ctx.fillText('230V~', 40, 80);
  ctx.font = '700 50px monospace';
  ctx.fillStyle = '#374151';
  ctx.fillText('4115 05', 40, 165);
  ctx.fillStyle = '#1f2937';
  ctx.font = '800 54px Arial, sans-serif';
  ctx.fillText('CE', 40, 265);
  ctx.font = '700 44px Arial, sans-serif';
  ctx.fillText('IΔn 30mA', 40, 350);

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  const xN = 560, xP = 760;
  ctx.beginPath();
  ctx.moveTo(xN, 35); ctx.lineTo(xN, 105);
  ctx.moveTo(xN - 12, 105); ctx.lineTo(xN + 12, 105);
  ctx.moveTo(xN, 175); ctx.lineTo(xN - 24, 110);
  ctx.moveTo(xN, 175); ctx.lineTo(xN, 370);

  ctx.moveTo(xP, 35); ctx.lineTo(xP, 105);
  ctx.moveTo(xP - 12, 105); ctx.lineTo(xP + 12, 105);
  ctx.moveTo(xP, 175); ctx.lineTo(xP - 24, 110);
  ctx.moveTo(xP, 175); ctx.lineTo(xP, 370);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(660, 275, 130, 34, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(xN, 195); ctx.lineTo(xN + 60, 195);
  ctx.moveTo(xP, 330); ctx.lineTo(xP + 90, 330); ctx.lineTo(xP + 90, 240);
  ctx.strokeRect(xP + 74, 175, 32, 65);
  ctx.beginPath();
  ctx.moveTo(xP + 90, 175); ctx.lineTo(xP + 90, 140); ctx.lineTo(xP, 140);
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([12, 10]);
  ctx.moveTo(xN - 12, 142); ctx.lineTo(xP - 12, 142);
  ctx.moveTo(530, 275); ctx.lineTo(480, 275); ctx.lineTo(480, 142); ctx.lineTo(xN - 12, 142);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#0284c7';
  ctx.font = '800 42px Arial, sans-serif';
  ctx.fillText('N', xN - 50, 62);
  ctx.fillText('N', xN - 50, 365);
  ctx.fillStyle = '#1f2937';
  ctx.fillText('1', xP + 22, 62);
  ctx.fillText('2', xP + 22, 365);
  return c;
}

/**
 * ينشئ نظام البراغي الموحّد لمرابط القواطع والقواطع الجدارية.
 */
export function createScrewSystem({ matSys }) {
  const { brassMat, screwMetalMat, slotMat, hitMat } = matSys;
  const screws = [];
  const screwHitTargets = [];

  function updateScrewTransform(s) {
    s.mountGroup.position[s.axis] = s.baseVal + s.dirSign * (2.6 - 1.9 * s.tightness);
    s.spinGroup.rotation.x = -5 * Math.PI * s.tightness;
  }

  function addTerminalScrew(parentGroup, {
    id, termId = id, label, basePos, rotY = 0, axis = 'x', baseVal, dirSign = 1,
    init = 1, kind = 'breaker', circuitGroup = 0
  }) {
    const collarGeo = new THREE.CylinderGeometry(3.02, 3.02, 0.25, 28);
    collarGeo.rotateZ(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, brassMat);
    collar.position.copy(basePos);
    collar.rotation.y = rotY;
    parentGroup.add(collar);

    const mountGroup = new THREE.Group();
    mountGroup.position.copy(basePos);
    mountGroup.rotation.y = rotY;

    const spinGroup = new THREE.Group();
    const shaftGeo = new THREE.CylinderGeometry(1.35, 1.35, 2.0, 20);
    shaftGeo.rotateZ(Math.PI / 2);
    const headMat = screwMetalMat.clone();
    const shaft = new THREE.Mesh(shaftGeo, headMat);
    shaft.position.x = -1.2;
    spinGroup.add(shaft);

    const headGeo = new THREE.CylinderGeometry(2.58, 2.58, 1.2, 32);
    headGeo.rotateZ(Math.PI / 2);
    const head = new THREE.Mesh(headGeo, headMat);
    spinGroup.add(head);

    const slot1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.72), slotMat);
    slot1.position.x = 0.52;
    const slot2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 3.5), slotMat);
    slot2.position.x = 0.52;
    spinGroup.add(slot1, slot2);

    const hitGeo = new THREE.CylinderGeometry(3.3, 3.3, 3.6, 16);
    hitGeo.rotateZ(Math.PI / 2);
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    spinGroup.add(hitMesh);

    mountGroup.add(spinGroup);
    parentGroup.add(mountGroup);

    const screwObj = { id, termId, label, kind, circuitGroup, tightness: init, mountGroup, spinGroup, hitMesh, headMat, axis, baseVal, dirSign };
    updateScrewTransform(screwObj);
    hitMesh.userData.screw = screwObj;

    screws.push(screwObj);
    screwHitTargets.push(hitMesh);
    return screwObj;
  }

  return { screws, screwHitTargets, addTerminalScrew, updateScrewTransform };
}

/**
 * يبني لوح التركيب الحائطي (Platine) وعلبة التوزيع الرئيسية الحقيقية (Legrand Drivia 13M).
 */
export async function buildWallAndPanel({ scene, sec13CommonGroup, circuit2Group, circuit3Group, matSys }) {
  const { panelMat, dinRailMat, panelDoorMat, platineMat, platineTrimMat, screwMetalMat } = matSys;

  const workboardMeshes = [];
  const controlHandleHits = [];
  const boardGeo = new THREE.BoxGeometry(4, 680, 460);
  addTriplanarUVs(boardGeo);
  const mainBoard = new THREE.Mesh(boardGeo, platineMat);
  mainBoard.position.set(-42.5, 42, -10);
  const trimGeo = new THREE.BoxGeometry(3, 692, 472);
  addTriplanarUVs(trimGeo);
  const trimFrame = new THREE.Mesh(trimGeo, platineTrimMat);
  trimFrame.position.set(-44.5, 42, -10);
  scene.add(trimFrame, mainBoard);
  workboardMeshes.push(trimFrame, mainBoard);

  // 6 نقاط تحكم تفاعلية على لوحة العمل: 4 في الزوايا للتدوير حول منتصف اللوحة + 2 على الجانبين للتمرير العمودي
  const handleBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.72 });
  const rotAccentMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.25 });
  const scrollAccentMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.25 });
  const puckGeo = new THREE.CylinderGeometry(10.5, 11.2, 8, 24);
  puckGeo.rotateZ(Math.PI / 2);
  const rotRingGeo = new THREE.TorusGeometry(8.2, 1.45, 10, 28);
  rotRingGeo.rotateY(Math.PI / 2);
  const dotGeo = new THREE.SphereGeometry(2.3, 12, 10);
  const cornerHitGeo = new THREE.CylinderGeometry(20, 20, 18, 16);
  cornerHitGeo.rotateZ(Math.PI / 2);

  // الزوايا الأربع تقع على دائرة واحدة مركزها منتصف اللوحة (0, 42, -10): Y = 42 ± 322, Z = -10 ± 214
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
    scene.add(hGrp);
    controlHandleHits.push(hitM);
  });

  // نقطتا الجانبين (يسار ويمين اللوحة عند المنتصف Y=42) للتمرير العمودي مثل السكرولينغ
  const scrollBodyGeo = new THREE.BoxGeometry(10, 56, 14);
  const scrollBarGeo = new THREE.BoxGeometry(11.2, 30, 5.5);
  const arrowUpGeo = new THREE.ConeGeometry(4.0, 7.5, 14);
  const arrowDownGeo = new THREE.ConeGeometry(4.0, 7.5, 14);
  arrowDownGeo.rotateX(Math.PI);
  const sideHitGeo = new THREE.BoxGeometry(24, 72, 28);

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
    scene.add(sGrp);
    controlHandleHits.push(hitM);
  });

  // دائرة دليل بصرية خفيفة تظهر أثناء تدوير اللوحة حول مركزها (42, -10)
  const guideCircleGeo = new THREE.TorusGeometry(Math.hypot(322, 214), 1.3, 8, 96);
  guideCircleGeo.rotateY(Math.PI / 2);
  const rotationGuideCircle = new THREE.Mesh(
    guideCircleGeo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, depthWrite: false })
  );
  rotationGuideCircle.position.set(-37.5, 42, -10);
  rotationGuideCircle.visible = false;
  scene.add(rotationGuideCircle);

  const boltGeo = new THREE.CylinderGeometry(3.2, 3.2, 2.2, 18);
  boltGeo.rotateZ(Math.PI / 2);

  const battens13Parent = sec13CommonGroup || scene;
  [-95, 55].forEach((ry) => {
    const battenGeo = new THREE.BoxGeometry(12, 16, 304);
    addTriplanarUVs(battenGeo);
    const batten = new THREE.Mesh(battenGeo, platineTrimMat);
    batten.position.set(-34, ry, -10);
    battens13Parent.add(batten);
    workboardMeshes.push(batten);
    [128, -148].forEach((rz) => {
      const rb = new THREE.Mesh(boltGeo, screwMetalMat);
      rb.position.set(-27.2, ry, rz);
      battens13Parent.add(rb);
      workboardMeshes.push(rb);
    });
  });

  if (circuit2Group) {
    [0, -148].forEach((ry) => {
      const battenGeo2 = new THREE.BoxGeometry(12, 16, 420);
      addTriplanarUVs(battenGeo2);
      const batten2 = new THREE.Mesh(battenGeo2, platineTrimMat);
      batten2.position.set(-34, ry, -10);
      circuit2Group.add(batten2);
      workboardMeshes.push(batten2);
      [182, -202].forEach((rz) => {
        const rb = new THREE.Mesh(boltGeo, screwMetalMat);
        rb.position.set(-27.2, ry, rz);
        circuit2Group.add(rb);
        workboardMeshes.push(rb);
      });
    });
  }

  if (circuit3Group) {
    [10, -94, -198].forEach((ry) => {
      const battenGeo3 = new THREE.BoxGeometry(12, 16, 380);
      addTriplanarUVs(battenGeo3);
      const batten3 = new THREE.Mesh(battenGeo3, platineTrimMat);
      batten3.position.set(-34, ry, -10);
      circuit3Group.add(batten3);
      workboardMeshes.push(batten3);
      [164, -184].forEach((rz) => {
        const rb = new THREE.Mesh(boltGeo, screwMetalMat);
        rb.position.set(-27.2, ry, rz);
        circuit3Group.add(rb);
        workboardMeshes.push(rb);
      });
    });
  }

  // 1. تحميل مجسمات Legrand Drivia 401211 الرسمية وتثبيتها على اللوح (Y=83.1 -> خط سكة DIN عند Y=210mm)
  const tableauGroup = new THREE.Group();
  tableauGroup.position.set(-38.7, 83.1, 0);

  function wrapCadModelToThree(rootObj, mode = 'drivia') {
    const wrap = new THREE.Group();
    const rx = new THREE.Group();
    rx.rotation.x = -Math.PI / 2;
    rx.add(rootObj);
    wrap.add(rx);
    wrap.rotation.y = Math.PI / 2;
    wrap.scale.setScalar(1000);

    wrap.traverse((obj) => {
      if (!obj.isMesh) return;
      const oldMat = obj.material;
      const col = oldMat?.color;
      const alpha = oldMat?.opacity ?? 1;
      if (alpha < 0.98) {
        obj.material = panelDoorMat;
        obj.renderOrder = 10;
        obj.castShadow = false;
        obj.receiveShadow = false;
        return;
      }
      if (col) {
        const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
        const isNeutral = Math.abs(col.r - col.g) < 0.05 && Math.abs(col.g - col.b) < 0.05;
        if (mode === 'drivia_box' && isNeutral && lum > 0.70 && lum < 0.93) {
          // Galvanized DIN rail bar in 401211A01 (CAD color ~0.90)
          obj.material = dinRailMat;
        } else if (!isNeutral && col.r > 0.75 && col.g > 0.5 && col.b < 0.35) {
          // Amber/gold DIN locking tabs
          obj.material = matSys.driviaAmberMat || (matSys.driviaAmberMat = new THREE.MeshStandardMaterial({
            color: 0xeab308, roughness: 0.32, metalness: 0.08
          }));
        } else if (!isNeutral && col.g > col.r && col.g > col.b) {
          // Green earth terminal block insulator
          obj.material = matSys.driviaGreenMat || (matSys.driviaGreenMat = new THREE.MeshStandardMaterial({
            color: 0x16a34a, roughness: 0.36, metalness: 0.04
          }));
        } else if (isNeutral && lum < 0.55) {
          obj.material = screwMetalMat;
        } else if (mode === 'earth_bar' && isNeutral && lum >= 0.55) {
          obj.material = dinRailMat;
        } else {
          obj.material = panelMat;
        }
      }
    });
    return wrap;
  }

  const [boxGltf, plastronGltf, earthGltf] = await Promise.all([
    driviaGltfLoader.loadAsync('./assets/models/drivia_box.glb'),
    driviaGltfLoader.loadAsync('./assets/models/drivia_plastron.glb'),
    driviaGltfLoader.loadAsync('./assets/models/drivia_earth_bar.glb')
  ]);

  const driviaBoxWrap = wrapCadModelToThree(boxGltf.scene, 'drivia_box');
  tableauGroup.add(driviaBoxWrap);

  const earthBarWrap = wrapCadModelToThree(earthGltf.scene, 'earth_bar');
  earthBarWrap.position.set(22, 214, 126.2);
  tableauGroup.add(earthBarWrap);

  // غطاء/بلاسترون Drivia المفصلي: يختفي عند الفتح لكشف المرابط والأسلاك ومسطرة التأريض بوضوح
  const panelDoorGroup = new THREE.Group();
  panelDoorGroup.position.set(101.7, 251.9, 0);
  const driviaPlastronWrap = wrapCadModelToThree(plastronGltf.scene, 'plastron');
  driviaPlastronWrap.position.set(-101.7, -251.9, 0);
  panelDoorGroup.add(driviaPlastronWrap);
  // سدّادات الفتحات الفارغة (Obturateurs) على يمين ويسار القاطعين
  [
    { z: 78, w: 72 },   // يسار التفاضلي
    { z: -2, w: 12 },   // فاصل صغير بين التفاضلي والقاطع
    { z: -74, w: 80 }   // يمين القاطع
  ].forEach(({ z, w }) => {
    const obtGeo = new THREE.BoxGeometry(5, 45.2, w);
    addTriplanarUVs(obtGeo);
    const obt = new THREE.Mesh(obtGeo, panelMat);
    obt.position.set(-2.5, -125.0, z);
    panelDoorGroup.add(obt);
  });
  panelDoorGroup.visible = false;
  tableauGroup.add(panelDoorGroup);
  scene.add(tableauGroup);

  return {
    tableauGroup,
    workboardMeshes,
    panelDoorGroup,
    controlHandleHits,
    rotationGuideCircle,
    setBoardVisible(vis) {
      workboardMeshes.forEach((m) => { m.visible = vis; });
    }
  };
}

/**
 * يحمّل مجسم القاطع C10 ويبني المفتاح التفاضلي 30mA والمفك المعزول VDE.
 */
export async function buildBreakerAndRcd({ scene, matSys, addTerminalScrew, initialLabel }) {
  const {
    materials, createDecalMesh, slotMat, screwMetalMat,
    portSocketMat, neutralCollarMat, phaseCollarMat,
    chromeMat, redInsulMat, yellowGripMat
  } = matSys;

  const res = await fetch('./disjoncteur_406771.js');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  const PIVOT = new THREE.Vector3(62.5, 41.5, 0);
  const bodyBuckets = { 0: { pos: [], norm: [] }, 2: { pos: [], norm: [] } };
  const leverBucket = { pos: [], norm: [] };
  const { vertices, normals, faces } = data;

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
      } else {
        bodyBuckets[matIdx].pos.push(vertices[vi], vertices[vi + 1], vertices[vi + 2]);
        bodyBuckets[matIdx].norm.push(normals[ni], normals[ni + 1], normals[ni + 2]);
      }
    }
  }

  const bodyGeometry = new THREE.BufferGeometry();
  const bodyPos = [];
  const bodyNorm = [];
  let offset = 0;
  [0, 2].forEach((matIdx) => {
    const b = bodyBuckets[matIdx];
    const vertCount = b.pos.length / 3;
    if (vertCount > 0) {
      bodyGeometry.addGroup(offset, vertCount, matIdx);
      bodyPos.push(...b.pos);
      bodyNorm.push(...b.norm);
      offset += vertCount;
    }
  });
  bodyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
  bodyGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(bodyNorm, 3));
  addTriplanarUVs(bodyGeometry);

  const leverGeometry = new THREE.BufferGeometry();
  leverGeometry.setAttribute('position', new THREE.Float32BufferAttribute(leverBucket.pos, 3));
  leverGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(leverBucket.norm, 3));
  addTriplanarUVs(leverGeometry);

  const breakerGroup = new THREE.Group();
  const bodyMesh = new THREE.Mesh(bodyGeometry, materials);
  breakerGroup.add(bodyMesh);

  const pocketMat = new THREE.MeshPhongMaterial({ color: 0x111317, shininess: 5, side: THREE.DoubleSide });
  [
    { size: [0.2, 11.34, 9.0], pos: [53.0, 41.888, 9.0] },
    { size: [13.79, 0.2, 9.0], pos: [59.89, 47.46, 9.0] },
    { size: [13.79, 0.2, 9.0], pos: [59.89, 36.32, 9.0] },
    { size: [13.79, 11.34, 0.2], pos: [59.89, 41.888, 4.605] },
    { size: [13.79, 11.34, 0.2], pos: [59.89, 41.888, 13.395] }
  ].forEach(({ size, pos }) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(...size), pocketMat);
    w.position.set(...pos);
    breakerGroup.add(w);
  });

  const leverGroup = new THREE.Group();
  leverGroup.position.copy(PIVOT);
  const leverMesh = new THREE.Mesh(leverGeometry, materials[1]);
  leverGroup.add(leverMesh);

  const drumGeo = new THREE.CylinderGeometry(6.78, 6.78, 9.0, 48);
  drumGeo.rotateX(Math.PI / 2);
  const drumMesh = new THREE.Mesh(drumGeo, materials[1]);
  drumMesh.position.set(0, 0, 9.0);
  leverGroup.add(drumMesh);
  breakerGroup.add(leverGroup);

  const xUpperAt = (y) => 66.79 + (65.81 - 66.79) * ((y - 49.62) / (62.61 - 49.62));
  breakerGroup.add(createDecalMesh(
    [xUpperAt(62.2), 62.2, 17.5], [xUpperAt(62.2), 62.2, 0.5],
    [xUpperAt(55.2), 55.2, 17.5], [xUpperAt(55.2), 55.2, 0.5],
    drawUpperCanvas()
  ).mesh);

  const lowerCanvas = document.createElement('canvas');
  lowerCanvas.width = 1020; lowerCanvas.height = 720;
  drawBreakerLowerCanvas(lowerCanvas, initialLabel);
  const xLowerAt = (y) => 65.81 + (66.79 - 65.81) * ((y - 20.39) / (33.38 - 20.39));
  const lowerDecal = createDecalMesh(
    [xLowerAt(32.8), 32.8, 17.5], [xLowerAt(32.8), 32.8, 0.5],
    [xLowerAt(20.8), 20.8, 17.5], [xLowerAt(20.8), 20.8, 0.5],
    lowerCanvas
  );
  breakerGroup.add(lowerDecal.mesh);

  const renderLowerCanvas = (txt) => drawBreakerLowerCanvas(lowerCanvas, txt);

  leverGroup.add(createDecalMesh(
    [75.0 - PIVOT.x, 50.39 - PIVOT.y, 16.5], [75.0 - PIVOT.x, 50.39 - PIVOT.y, 1.5],
    [71.58 - PIVOT.x, 46.72 - PIVOT.y, 16.5], [71.58 - PIVOT.x, 46.72 - PIVOT.y, 1.5],
    drawLeverFaceCanvas('I  -  ON', '#16a34a'), 0.06
  ).mesh);
  leverGroup.add(createDecalMesh(
    [67.60 - PIVOT.x, 50.47 - PIVOT.y, 16.5], [67.60 - PIVOT.x, 50.47 - PIVOT.y, 1.5],
    [71.50 - PIVOT.x, 54.11 - PIVOT.y, 16.5], [71.50 - PIVOT.x, 54.11 - PIVOT.y, 1.5],
    drawLeverFaceCanvas('O  -  OFF', '#dc2626'), 0.06
  ).mesh);

  const nCanvas = drawNeutralBadge();
  breakerGroup.add(createDecalMesh([50.2, 70.5, 15.5], [50.2, 70.5, 11.5], [50.2, 65.5, 15.5], [50.2, 65.5, 11.5], nCanvas, 0.05).mesh);
  breakerGroup.add(createDecalMesh([50.2, 17.5, 15.5], [50.2, 17.5, 11.5], [50.2, 12.5, 15.5], [50.2, 12.5, 11.5], nCanvas, 0.05).mesh);

  [
    { lx: 37.843 + 8.5, ly: 83.25, lz: 13.5, mat: neutralCollarMat },
    { lx: 37.843 + 1.5, ly: 83.25, lz: 4.5,  mat: phaseCollarMat },
    { lx: 37.843 + 8.5, ly: 0.0,   lz: 13.5, mat: neutralCollarMat },
    { lx: 37.843 + 1.5, ly: 0.0,   lz: 4.5,  mat: phaseCollarMat }
  ].forEach((p) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 1.4, 20), p.mat);
    ring.position.set(p.lx, p.ly, p.lz);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 1.6, 16), portSocketMat);
    hole.position.set(p.lx, p.ly, p.lz);
    breakerGroup.add(ring, hole);
  });

  [
    { id: 'topN', termId: 'nTop', label: 'أعلى N', y: 75.5, z: 13.5, init: 1 },
    { id: 'topP', termId: 'bTop', label: 'أعلى 1', y: 75.5, z: 4.5,  init: 1 },
    { id: 'botN', termId: 'nBot', label: 'أسفل N', y: 7.5,  z: 13.5, init: 1 },
    { id: 'botP', termId: 'bBot', label: 'أسفل 2', y: 7.5,  z: 4.5,  init: 1 }
  ].forEach((def) => {
    addTerminalScrew(breakerGroup, {
      id: def.id, termId: def.termId, label: def.label, kind: 'breaker', circuitGroup: 0,
      basePos: new THREE.Vector3(47.32, def.y, def.z),
      rotY: 0, axis: 'x', baseVal: 47.32, dirSign: 1, init: def.init
    });
  });

  // مفك البراغي المعزول VDE 1000V
  const screwdriverGroup = new THREE.Group();
  const tipBlade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.5, 0.52), chromeMat);
  tipBlade.position.x = 0.75;
  const tipShaftGeo = new THREE.CylinderGeometry(1.02, 0.9, 6.2, 20);
  tipShaftGeo.rotateZ(Math.PI / 2);
  const tipShaft = new THREE.Mesh(tipShaftGeo, chromeMat);
  tipShaft.position.x = 4.2;
  screwdriverGroup.add(tipBlade, tipShaft);

  const insulGeo = new THREE.CylinderGeometry(1.5, 1.5, 29.0, 24);
  insulGeo.rotateZ(Math.PI / 2);
  const insulShaft = new THREE.Mesh(insulGeo, redInsulMat);
  insulShaft.position.x = 21.5;
  screwdriverGroup.add(insulShaft);

  const guardGeo = new THREE.CylinderGeometry(4.1, 2.1, 4.0, 24);
  guardGeo.rotateZ(Math.PI / 2);
  const guard = new THREE.Mesh(guardGeo, yellowGripMat);
  guard.position.x = 38.0;
  screwdriverGroup.add(guard);

  const gripBodyGeo = new THREE.CylinderGeometry(4.4, 4.9, 32.0, 28);
  gripBodyGeo.rotateZ(Math.PI / 2);
  const gripBody = new THREE.Mesh(gripBodyGeo, redInsulMat);
  gripBody.position.x = 56.0;
  screwdriverGroup.add(gripBody);

  [46.5, 54.0, 62.0].forEach((gx) => {
    const ringGeo = new THREE.CylinderGeometry(4.75, 4.75, 2.2, 28);
    ringGeo.rotateZ(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, yellowGripMat);
    ring.position.x = gx;
    screwdriverGroup.add(ring);
  });

  const endCap = new THREE.Mesh(new THREE.SphereGeometry(4.4, 24, 16), yellowGripMat);
  endCap.position.x = 72.0;
  screwdriverGroup.add(endCap);

  const PARK_POS = new THREE.Vector3(72, 210, -108);
  const PARK_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, -0.22));
  screwdriverGroup.position.copy(PARK_POS);
  screwdriverGroup.quaternion.copy(PARK_QUAT);
  screwdriverGroup.visible = false;
  scene.add(screwdriverGroup);

  const box = new THREE.Box3().setFromObject(bodyMesh);
  const center = box.getCenter(new THREE.Vector3());
  breakerGroup.position.sub(center).add(new THREE.Vector3(43, 210, -24));
  scene.add(breakerGroup);

  // المفتاح التفاضلي Interrupteur Différentiel 40A 30mA AC
  const rcdGroup = new THREE.Group();
  rcdGroup.position.set(43, 210, 22);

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

  const rcdBodyGeo = new THREE.ExtrudeGeometry(rcdProfile, { depth: 36, bevelEnabled: false });
  rcdBodyGeo.translate(0, 0, -18);
  rcdGroup.add(new THREE.Mesh(rcdBodyGeo, materials[2]));

  const rcdClip = new THREE.Mesh(new THREE.BoxGeometry(5, 32, 16), materials[0]);
  rcdClip.position.set(-34.5, -26, 0);
  rcdGroup.add(rcdClip);

  [
    { y: 33.75, z: 9 }, { y: 33.75, z: -9 },
    { y: -34.25, z: 9 }, { y: -34.25, z: -9 }
  ].forEach((tp) => {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.4, 24), slotMat);
    well.rotation.z = Math.PI / 2;
    well.position.set(15.38, tp.y, tp.z);
    const rScrew = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 1.2, 24), screwMetalMat);
    rScrew.rotation.z = Math.PI / 2;
    rScrew.position.set(15.95, tp.y, tp.z);
    const rSlot1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.72), slotMat);
    rSlot1.position.set(16.52, tp.y, tp.z);
    const rSlot2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 3.4), slotMat);
    rSlot2.position.set(16.52, tp.y, tp.z);
    rcdGroup.add(well, rScrew, rSlot1, rSlot2);
  });

  [
    { x: 8.5, y: 41.5, z: 9,  mat: neutralCollarMat },
    { x: 1.5, y: 41.5, z: -9, mat: phaseCollarMat },
    { x: 8.5, y: -41.5, z: 9, mat: neutralCollarMat },
    { x: 1.5, y: -41.5, z: -9, mat: phaseCollarMat }
  ].forEach((p) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 1.4, 20), p.mat);
    ring.position.set(p.x, p.y, p.z);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.6, 16), portSocketMat);
    hole.position.set(p.x, p.y, p.z);
    rcdGroup.add(ring, hole);
  });

  const rcdLeverPivot = new THREE.Group();
  rcdLeverPivot.position.set(27.7, 0, 0);
  const rcdDrum = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.7, 32, 32), materials[1]);
  rcdDrum.rotation.x = Math.PI / 2;
  const rcdArm = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.4, 33), materials[1]);
  rcdArm.position.set(6.5, 6.5, 0);
  rcdArm.rotation.z = Math.PI / 4;
  rcdLeverPivot.add(rcdDrum, rcdArm);

  rcdLeverPivot.add(createDecalMesh(
    [11.8, 8.6, 15.5], [11.8, 8.6, -15.5],
    [8.4, 5.2, 15.5], [8.4, 5.2, -15.5],
    drawLeverFaceCanvas('I  -  ON', '#16a34a'), 0.1
  ).mesh);
  rcdLeverPivot.add(createDecalMesh(
    [4.8, 8.02, 15.5], [4.8, 8.02, -15.5],
    [8.4, 11.62, 15.5], [8.4, 11.62, -15.5],
    drawLeverFaceCanvas('O  -  OFF', '#dc2626'), 0.1
  ).mesh);
  rcdGroup.add(rcdLeverPivot);

  const rcdTestGroup = new THREE.Group();
  rcdTestGroup.position.set(31.6, 16.5, -8.5);
  rcdTestGroup.add(new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 5.4, 8.2),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.05 })
  ));
  rcdGroup.add(rcdTestGroup);

  rcdGroup.add(createDecalMesh([31.05, 20.6, 17.0], [31.05, 20.6, -17.0], [31.7, 13.0, 17.0], [31.7, 13.0, -17.0], drawRcdUpperCanvas(), 0.1).mesh);
  rcdGroup.add(createDecalMesh([31.7, -8.5, 17.0], [31.7, -8.5, -17.0], [31.05, -20.6, 17.0], [31.05, -20.6, -17.0], drawRcdLowerCanvas(), 0.1).mesh);
  rcdGroup.add(createDecalMesh([15.4, 29.0, 11.0], [15.4, 29.0, 7.0], [15.4, 24.0, 11.0], [15.4, 24.0, 7.0], nCanvas, 0.08).mesh);
  rcdGroup.add(createDecalMesh([15.4, -24.0, 11.0], [15.4, -24.0, 7.0], [15.4, -29.0, 11.0], [15.4, -29.0, 7.0], nCanvas, 0.08).mesh);
  scene.add(rcdGroup);

  return {
    breakerGroup, leverGroup, lowerDecal, renderLowerCanvas,
    rcdGroup, rcdLeverPivot, rcdTestGroup,
    screwdriverGroup, PARK_POS, PARK_QUAT
  };
}

/**
 * يبني القاطعتين الأحادية والمزدوجة Legrand Niloé مع البراغي والمرابط الخلفية.
 */
export function buildSwitches({ circuit1Group, circuit2Group, circuit3Group, matSys, addTerminalScrew }) {
  const {
    plateWhiteMat, rockerWhiteMat, innerShadowMat, metalFrameMat,
    mechDarkMat, term1Mat, redInsulMat
  } = matSys;

  const wallSwitchGroup = new THREE.Group();
  wallSwitchGroup.position.set(17.8, -95, -44);
  wallSwitchGroup.rotation.y = Math.PI / 2;

  const plateShape = roundedRectShape(73.4, 73.4, 2.4);
  plateShape.holes.push(roundedRectPath(48.0, 48.0, 1.0));
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 6.5, bevelEnabled: true, bevelThickness: 1.3, bevelSize: 1.3, bevelSegments: 4
  });
  wallSwitchGroup.add(new THREE.Mesh(plateGeo, plateWhiteMat));

  const bezelShape = roundedRectShape(48.2, 48.2, 0.8);
  bezelShape.holes.push(roundedRectPath(45.6, 45.6, 0.6));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, { depth: 5.8, bevelEnabled: false });
  const bezelMesh = new THREE.Mesh(bezelGeo, innerShadowMat);
  bezelMesh.position.z = 0.2;
  wallSwitchGroup.add(bezelMesh);

  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(47.5, 47.5, 2.0), mechDarkMat);
  backPlate.position.z = 1.0;
  wallSwitchGroup.add(backPlate);

  const rockerGroup = new THREE.Group();
  rockerGroup.position.set(0, 0, 5.5);
  const rockerGeo = new THREE.ExtrudeGeometry(roundedRectShape(43.4, 43.4, 1.0), {
    depth: 5.5, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 3
  });
  rockerGroup.add(new THREE.Mesh(rockerGeo, rockerWhiteMat));

  const rockerIndicatorMat = new THREE.MeshPhongMaterial({
    color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.55, shininess: 30
  });
  const rockerLine = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.3, 0.35), rockerIndicatorMat);
  rockerLine.position.set(0, -14.5, 6.35);
  rockerGroup.add(rockerLine);
  wallSwitchGroup.add(rockerGroup);

  const swLogoCanvas = document.createElement('canvas');
  swLogoCanvas.width = 512; swLogoCanvas.height = 128;
  function drawSwitchLogoCanvas(textColor = '#64748b') {
    const ctx = swLogoCanvas.getContext('2d');
    ctx.clearRect(0, 0, swLogoCanvas.width, swLogoCanvas.height);
    ctx.fillStyle = textColor;
    ctx.font = '700 58px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('legrand', 256, 66);
  }
  drawSwitchLogoCanvas('#64748b');
  const swLogoTex = new THREE.CanvasTexture(swLogoCanvas);
  swLogoTex.colorSpace = THREE.SRGBColorSpace;
  const swLogoMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.5),
    new THREE.MeshPhongMaterial({ map: swLogoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  swLogoMesh.position.set(0, -31.8, 7.85);
  wallSwitchGroup.add(swLogoMesh);

  const supportShape = roundedRectShape(70, 70, 3.0);
  supportShape.holes.push(roundedRectPath(44, 44, 2.0));
  const supportGeo = new THREE.ExtrudeGeometry(supportShape, { depth: 1.5, bevelEnabled: false });
  const supportMesh = new THREE.Mesh(supportGeo, metalFrameMat);
  supportMesh.position.z = -2.8;
  const mechBody = new THREE.Mesh(new THREE.BoxGeometry(44, 44, 18.5), mechDarkMat);
  mechBody.position.z = -12.05;
  wallSwitchGroup.add(supportMesh, mechBody);

  const termL = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), redInsulMat);
  termL.position.set(12, 13, -22.5);
  const term1 = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), term1Mat);
  term1.position.set(-12, -13, -22.5);
  wallSwitchGroup.add(termL, term1);

  addTerminalScrew(wallSwitchGroup, {
    id: 'swL', termId: 'swL', label: 'قاطعة L', kind: 'switch', circuitGroup: 1,
    basePos: new THREE.Vector3(12, 13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
  });
  addTerminalScrew(wallSwitchGroup, {
    id: 'sw1', termId: 'sw1', label: 'قاطعة 1', kind: 'switch', circuitGroup: 1,
    basePos: new THREE.Vector3(-12, -13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
  });

  const lblL = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('L', '#ef4444')), transparent: true }));
  lblL.rotation.y = Math.PI; lblL.position.set(4.5, 13, -21.5);
  const lbl1 = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('1', '#f97316')), transparent: true }));
  lbl1.rotation.y = Math.PI; lbl1.position.set(-4.5, -13, -21.5);
  wallSwitchGroup.add(lblL, lbl1);
  circuit1Group.add(wallSwitchGroup);

  // القاطعة المزدوجة للقسم 2 (أقصى يمين لوحة العمل)
  const wallDoubleSwitchGroup = new THREE.Group();
  wallDoubleSwitchGroup.position.set(17.8, 0, -172);
  wallDoubleSwitchGroup.rotation.y = Math.PI / 2;
  wallDoubleSwitchGroup.scale.setScalar(0.90);

  const dblBezelMesh = new THREE.Mesh(bezelGeo, innerShadowMat);
  dblBezelMesh.position.z = 0.2;
  const dblBackPlate = new THREE.Mesh(new THREE.BoxGeometry(47.5, 47.5, 2.0), mechDarkMat);
  dblBackPlate.position.z = 1.0;
  const dblSupportMesh = new THREE.Mesh(supportGeo, metalFrameMat);
  dblSupportMesh.position.z = -2.8;
  const dblMechBody = new THREE.Mesh(new THREE.BoxGeometry(44, 44, 18.5), mechDarkMat);
  dblMechBody.position.z = -12.05;
  wallDoubleSwitchGroup.add(new THREE.Mesh(plateGeo, plateWhiteMat), dblBezelMesh, dblBackPlate, dblSupportMesh, dblMechBody);

  const halfRockerGeo = new THREE.ExtrudeGeometry(roundedRectShape(20.6, 43.4, 0.9), {
    depth: 5.5, bevelEnabled: true, bevelThickness: 0.75, bevelSize: 0.75, bevelSegments: 3
  });
  const dblRocker1Group = new THREE.Group();
  dblRocker1Group.position.set(11.0, 0, 5.5);
  const dblInd1Mat = new THREE.MeshPhongMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.55, shininess: 30 });
  const dblLine1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.3, 0.35), dblInd1Mat);
  dblLine1.position.set(0, -14.5, 6.35);
  dblRocker1Group.add(new THREE.Mesh(halfRockerGeo, rockerWhiteMat), dblLine1);

  const dblRocker2Group = new THREE.Group();
  dblRocker2Group.position.set(-11.0, 0, 5.5);
  const dblInd2Mat = new THREE.MeshPhongMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.55, shininess: 30 });
  const dblLine2 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.3, 0.35), dblInd2Mat);
  dblLine2.position.set(0, -14.5, 6.35);
  dblRocker2Group.add(new THREE.Mesh(halfRockerGeo, rockerWhiteMat), dblLine2);
  wallDoubleSwitchGroup.add(dblRocker1Group, dblRocker2Group, swLogoMesh.clone());

  const dblTermL = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), redInsulMat);
  dblTermL.position.set(0, 13, -22.5);
  const dblTerm1 = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), new THREE.MeshPhongMaterial({ color: 0xfb923c, shininess: 35 }));
  dblTerm1.position.set(12, -13, -22.5);
  const dblTerm2 = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), new THREE.MeshPhongMaterial({ color: 0xc084fc, shininess: 35 }));
  dblTerm2.position.set(-12, -13, -22.5);
  wallDoubleSwitchGroup.add(dblTermL, dblTerm1, dblTerm2);

  addTerminalScrew(wallDoubleSwitchGroup, {
    id: 'd_swL', termId: 'swL', label: 'مزدوج L', kind: 'switch', circuitGroup: 2,
    basePos: new THREE.Vector3(0, 13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
  });
  addTerminalScrew(wallDoubleSwitchGroup, {
    id: 'd_sw1', termId: 'sw1', label: 'مزدوج 1', kind: 'switch', circuitGroup: 2,
    basePos: new THREE.Vector3(12, -13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
  });
  addTerminalScrew(wallDoubleSwitchGroup, {
    id: 'd_sw2', termId: 'sw2', label: 'مزدوج 2', kind: 'switch', circuitGroup: 2,
    basePos: new THREE.Vector3(-12, -13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
  });

  const dblLblL = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('L', '#ef4444')), transparent: true }));
  dblLblL.rotation.y = Math.PI; dblLblL.position.set(0, 21, -21.5);
  const dblLbl1 = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('1', '#f97316')), transparent: true }));
  dblLbl1.rotation.y = Math.PI; dblLbl1.position.set(12, -21, -21.5);
  const dblLbl2 = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('2', '#a855f7')), transparent: true }));
  dblLbl2.rotation.y = Math.PI; dblLbl2.position.set(-12, -21, -21.5);
  wallDoubleSwitchGroup.add(dblLblL, dblLbl1, dblLbl2);
  circuit2Group.add(wallDoubleSwitchGroup);

  // قاطعتا ذهاب وإياب للقسم 3 (Va-et-Vient SPDT)
  function buildVaEtVientUnit({ pos, scale, parentGroup, isFirst }) {
    const grp = new THREE.Group();
    grp.position.set(...pos);
    grp.rotation.y = Math.PI / 2;
    grp.scale.setScalar(scale);

    const bMesh = new THREE.Mesh(bezelGeo, innerShadowMat);
    bMesh.position.z = 0.2;
    const bPlate = new THREE.Mesh(new THREE.BoxGeometry(47.5, 47.5, 2.0), mechDarkMat);
    bPlate.position.z = 1.0;
    const sMesh = new THREE.Mesh(supportGeo, metalFrameMat);
    sMesh.position.z = -2.8;
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(44, 44, 18.5), mechDarkMat);
    mBody.position.z = -12.05;
    grp.add(new THREE.Mesh(plateGeo, plateWhiteMat), bMesh, bPlate, sMesh, mBody, swLogoMesh.clone());

    const rGrp = new THREE.Group();
    rGrp.position.set(0, 0, 5.5);
    const indColor = isFirst ? 0xf59e0b : 0xa855f7;
    const indMat = new THREE.MeshPhongMaterial({ color: indColor, emissive: indColor, emissiveIntensity: 0.55, shininess: 30 });
    const indLine = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.3, 0.35), indMat);
    indLine.position.set(0, -14.5, 6.35);
    rGrp.add(new THREE.Mesh(rockerGeo, rockerWhiteMat), indLine);
    grp.add(rGrp);

    const tTop = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), isFirst ? redInsulMat : term1Mat);
    tTop.position.set(0, 13, -22.5);
    const tN1 = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), new THREE.MeshPhongMaterial({ color: 0xc084fc, shininess: 35 }));
    tN1.position.set(12, -13, -22.5);
    const tN2 = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 6), new THREE.MeshPhongMaterial({ color: 0xc084fc, shininess: 35 }));
    tN2.position.set(-12, -13, -22.5);
    grp.add(tTop, tN1, tN2);

    const pfx = isFirst ? 'vv1' : 'vv2';
    addTerminalScrew(grp, {
      id: `${pfx}_top`, termId: isFirst ? 'vv1L' : 'vv2Ret', label: isFirst ? 'ق1 L (طور)' : 'ق2 L (راجع)',
      kind: 'switch', circuitGroup: 3,
      basePos: new THREE.Vector3(0, 13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
    });
    addTerminalScrew(grp, {
      id: `${pfx}_n1`, termId: `${pfx}N1`, label: isFirst ? 'ق1 ممر 1' : 'ق2 ممر 1',
      kind: 'switch', circuitGroup: 3,
      basePos: new THREE.Vector3(12, -13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
    });
    addTerminalScrew(grp, {
      id: `${pfx}_n2`, termId: `${pfx}N2`, label: isFirst ? 'ق1 ممر 2' : 'ق2 ممر 2',
      kind: 'switch', circuitGroup: 3,
      basePos: new THREE.Vector3(-12, -13, -25.6), rotY: Math.PI / 2, axis: 'z', baseVal: -25.6, dirSign: -1, init: 1
    });

    const lblT = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('L', isFirst ? '#ef4444' : '#f97316')), transparent: true }));
    lblT.rotation.y = Math.PI; lblT.position.set(0, 21, -21.5);
    const lbl1 = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('1', '#a855f7')), transparent: true }));
    lbl1.rotation.y = Math.PI; lbl1.position.set(12, -21, -21.5);
    const lbl2 = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('2', '#a855f7')), transparent: true }));
    lbl2.rotation.y = Math.PI; lbl2.position.set(-12, -21, -21.5);
    grp.add(lblT, lbl1, lbl2);
    parentGroup.add(grp);
    return { group: grp, rocker: rGrp, indMat };
  }

  const vv1Unit = circuit3Group ? buildVaEtVientUnit({ pos: [17.8, -168, 130], scale: 0.95, parentGroup: circuit3Group, isFirst: true }) : null;
  const vv2Unit = circuit3Group ? buildVaEtVientUnit({ pos: [17.8, -168, -150], scale: 0.95, parentGroup: circuit3Group, isFirst: false }) : null;

  return {
    wallSwitchGroup, rockerGroup, rockerIndicatorMat,
    wallDoubleSwitchGroup, dblRocker1Group, dblRocker2Group, dblInd1Mat, dblInd2Mat,
    vv1RockerGroup: vv1Unit?.rocker, vv1IndMat: vv1Unit?.indMat,
    vv2RockerGroup: vv2Unit?.rocker, vv2IndMat: vv2Unit?.indMat,
    drawSwitchLogoCanvas, swLogoTex
  };
}

/**
 * يبني علبة التفرع وموصلات WAGO 221 ذات المدخل أحادي الجهة والقابلة للتحريك والتدوير.
 */
export function buildJunctionBox({ scene, coordRoot = scene, matSys }) {
  const {
    jBoxBodyMat, jBoxInnerMat, jBoxRubberMat, jBoxLidMat,
    screwMetalMat, hitMat, wagoCopperMat, wagoLeverMat, wagoSocketMat
  } = matSys;

  const junctionBoxGroup = new THREE.Group();
  junctionBoxGroup.position.set(-4, 55, 0);
  junctionBoxGroup.rotation.y = Math.PI / 2;

  const mkJbBox = (w, h, d, mat) => {
    const g = new THREE.BoxGeometry(w, h, d);
    addTriplanarUVs(g);
    return new THREE.Mesh(g, mat);
  };
  const jbBack = mkJbBox(80, 80, 3, jBoxBodyMat);
  jbBack.position.z = -19.5;
  const jbTop = mkJbBox(80, 3.5, 42, jBoxBodyMat);
  jbTop.position.set(0, 38.25, 0);
  const jbBot = mkJbBox(80, 3.5, 42, jBoxBodyMat);
  jbBot.position.set(0, -38.25, 0);
  const jbLeft = mkJbBox(3.5, 73, 42, jBoxBodyMat);
  jbLeft.position.set(-38.25, 0, 0);
  const jbRight = mkJbBox(3.5, 73, 42, jBoxBodyMat);
  jbRight.position.set(38.25, 0, 0);
  const jbFloor = mkJbBox(73, 73, 1, jBoxInnerMat);
  jbFloor.position.z = -17.5;
  junctionBoxGroup.add(jbBack, jbTop, jbBot, jbLeft, jbRight, jbFloor);

  function makeLabStadiumGrommetGeo(wideMm, thickMm = 13.0, lenMm = 5.8, isVert = true) {
    const r = Math.max(1.8, thickMm * 0.5);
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
      curveSegments: 12
    });
    geo.translate(0, 0, -lenMm * 0.5);
    if (isVert) {
      geo.rotateX(Math.PI / 2);
    } else {
      geo.rotateZ(Math.PI / 2);
      geo.rotateY(Math.PI / 2);
    }
    return geo;
  }

  const gromTop = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  gromTop.position.set(24, 40.2, 0);
  const gromBot = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  gromBot.position.set(0, -40.2, 0);
  const gromLeft = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, false), jBoxRubberMat);
  gromLeft.position.set(-40.2, 0, 0);
  junctionBoxGroup.add(gromTop, gromBot, gromLeft);

  const wagoInstances = [];
  const wagoHitTargets = [];

  function createWago221({ id, secGroup = 0, label, lx, ly, lz = 0, ports = 2, colorDotHex, rotDeg = 0, parentGroup = junctionBoxGroup }) {
    const wg = new THREE.Group();
    wg.position.set(lx, ly, lz);
    wg.rotation.z = THREE.MathUtils.degToRad(rotDeg);

    const slots = ports === 3 ? [-6.0, 0.0, 6.0] : [-3.2, 3.2];
    const bodyW = ports === 3 ? 19.5 : 13.5;
    const busbarW = ports === 3 ? 16.5 : 10.5;
    const capW = ports === 3 ? 18.4 : 12.4;
    const dotW = ports === 3 ? 17.0 : 11.0;

    const bodyMat = matSys.isMobile
      ? new THREE.MeshStandardMaterial({
        color: 0xdbe7f3, roughness: 0.10, metalness: 0.0,
        envMapIntensity: 1.4, transparent: true, opacity: 0.26, depthWrite: false
      })
      : new THREE.MeshPhysicalMaterial({
        color: 0xdbe7f3, roughness: 0.08, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.06,
        ior: 1.49, reflectivity: 0.92, envMapIntensity: 1.4, transparent: true, opacity: 0.26, depthWrite: false
      });
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 14, 8.5), bodyMat);
    body.renderOrder = 4;
    const busbar = new THREE.Mesh(new THREE.BoxGeometry(busbarW, 3.6, 2.2), wagoCopperMat);
    busbar.position.set(0, 2.5, 0);
    const closedBackCap = new THREE.Mesh(
      new THREE.BoxGeometry(capW, 2.0, 7.6),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.12 })
    );
    closedBackCap.position.set(0, 5.9, 0);
    wg.add(body, busbar, closedBackCap);

    slots.forEach((px) => {
      const springCage = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 1.4), matSys.screwMetalMat);
      springCage.position.set(px, -0.6, 0.5);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.5, 2.2), wagoLeverMat);
      lever.position.set(px, 0.8, 4.4);
      const portRing = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.4, 16), wagoSocketMat);
      portRing.position.set(px, -6.5, 0);
      wg.add(springCage, lever, portRing);
    });

    const dot = new THREE.Mesh(new THREE.BoxGeometry(dotW, 2.2, 0.8), new THREE.MeshStandardMaterial({ color: colorDotHex, roughness: 0.35, metalness: 0.04 }));
    dot.position.set(0, 5.6, 4.4);
    wg.add(dot);

    const mount = new THREE.Mesh(new THREE.BoxGeometry(ports === 3 ? 14 : 9, 10, Math.max(1, (17.5 + lz) - 4.25)), jBoxInnerMat);
    mount.position.set(0, 0, -((17.5 + lz) / 2 + 2.1));
    wg.add(mount);

    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 1, 15, 10), hitMat);
    wg.add(hitMesh);
    parentGroup.add(wg);

    const inst = {
      id, secGroup, label, colorDotHex, ports, slots, wg, bodyMat, hitMesh,
      lx, ly, lz, rotDeg, initLx: lx, initLy: ly, initRotDeg: rotDeg,
      getPortWorld(idx) {
        wg.updateMatrixWorld(true);
        coordRoot.updateMatrixWorld(true);
        const px = slots[Math.max(0, Math.min(slots.length - 1, idx))];
        const v = wg.localToWorld(new THREE.Vector3(px, -6.6, 0));
        coordRoot.worldToLocal(v);
        return [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100];
      },
      getApproachWorld(idx, dist = 6.2) {
        wg.updateMatrixWorld(true);
        coordRoot.updateMatrixWorld(true);
        const px = slots[Math.max(0, Math.min(slots.length - 1, idx))];
        const v = wg.localToWorld(new THREE.Vector3(px, -6.6 - dist, 0));
        coordRoot.worldToLocal(v);
        return [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100];
      },
      getOutwardDir() {
        const rad = THREE.MathUtils.degToRad(this.rotDeg);
        const dlx = Math.round(Math.sin(rad));
        const dly = Math.round(-Math.cos(rad));
        return { dy: dly, dz: -dlx };
      }
    };
    hitMesh.userData.wago = inst;
    wagoInstances.push(inst);
    wagoHitTargets.push(hitMesh);
    return inst;
  }

  const wagoL = createWago221({ id: 'wagoL', secGroup: 0, label: 'L الطور', lx: 22.8, ly: 9, colorDotHex: 0xdc2626, rotDeg: 180 });
  const wagoN = createWago221({ id: 'wagoN', secGroup: 0, label: 'N المحايد', lx: 0, ly: 5, colorDotHex: 0x2563eb, rotDeg: 180 });

  const jbSec1Group = new THREE.Group();
  const wagoR_s1 = createWago221({ id: 'wagoR', secGroup: 1, label: 'R الراجع', lx: -22, ly: 9, colorDotHex: 0xf97316, rotDeg: 0, parentGroup: jbSec1Group });
  junctionBoxGroup.add(jbSec1Group);

  function buildBoxLidGroup(w, h) {
    const grp = new THREE.Group();
    grp.position.set(0, h / 2, 21);
    const lPlate = new THREE.Mesh(new THREE.BoxGeometry(w - 6, h - 6, 2.4), jBoxLidMat);
    lPlate.position.set(0, -h / 2, 1.5);
    lPlate.renderOrder = 10;
    const tRim = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 3.5, 3.2), jBoxBodyMat);
    tRim.position.set(0, -1.75, 1.5);
    const bRim = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 3.5, 3.2), jBoxBodyMat);
    bRim.position.set(0, -h + 1.75, 1.5);
    const lRim = new THREE.Mesh(new THREE.BoxGeometry(3.5, h - 7, 3.2), jBoxBodyMat);
    lRim.position.set(-w / 2 + 0.75, -h / 2, 1.5);
    const rRim = new THREE.Mesh(new THREE.BoxGeometry(3.5, h - 7, 3.2), jBoxBodyMat);
    rRim.position.set(w / 2 - 0.75, -h / 2, 1.5);
    grp.add(lPlate, tRim, bRim, lRim, rRim);
    [[-w / 2 + 6, -6], [w / 2 - 6, -6], [-w / 2 + 6, -h + 6], [w / 2 - 6, -h + 6]].forEach(([sx, sy]) => {
      const scGeo = new THREE.CylinderGeometry(2.0, 2.0, 3.6, 16);
      scGeo.rotateX(Math.PI / 2);
      const sc = new THREE.Mesh(scGeo, screwMetalMat);
      sc.position.set(sx, sy, 1.8);
      grp.add(sc);
    });
    return grp;
  }

  const jBoxLidGroup = new THREE.Group();
  jBoxLidGroup.position.set(0, 40, 21);
  const lidPlate = new THREE.Mesh(new THREE.BoxGeometry(76, 76, 2.4), jBoxLidMat);
  lidPlate.position.set(0, -40, 1.5);
  lidPlate.renderOrder = 10;
  const lidTopRim = new THREE.Mesh(new THREE.BoxGeometry(82, 3.5, 3.2), jBoxBodyMat);
  lidTopRim.position.set(0, -1.75, 1.5);
  const lidBotRim = new THREE.Mesh(new THREE.BoxGeometry(82, 3.5, 3.2), jBoxBodyMat);
  lidBotRim.position.set(0, -78.25, 1.5);
  const lidLeftRim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 73, 3.2), jBoxBodyMat);
  lidLeftRim.position.set(-39.25, -40, 1.5);
  const lidRightRim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 73, 3.2), jBoxBodyMat);
  lidRightRim.position.set(39.25, -40, 1.5);
  jBoxLidGroup.add(lidPlate, lidTopRim, lidBotRim, lidLeftRim, lidRightRim);
  [[-34, -6], [34, -6], [-34, -74], [34, -74]].forEach(([sx, sy]) => {
    const scGeo = new THREE.CylinderGeometry(2.0, 2.0, 3.6, 16);
    scGeo.rotateX(Math.PI / 2);
    const sc = new THREE.Mesh(scGeo, screwMetalMat);
    sc.position.set(sx, sy, 1.8);
    jBoxLidGroup.add(sc);
  });
  junctionBoxGroup.add(jBoxLidGroup);

  const jbHitMesh = new THREE.Mesh(new THREE.BoxGeometry(82, 82, 46), hitMat);
  junctionBoxGroup.add(jbHitMesh);
  scene.add(junctionBoxGroup);

  // علبة التفرع الكبيرة (عرض وارتفاع أكبر) الخاصة بدارة الإنارة المزدوجة (القسم 2)
  const junctionBoxSec2Group = new THREE.Group();
  junctionBoxSec2Group.position.set(-4, 0, 118);
  junctionBoxSec2Group.rotation.y = Math.PI / 2;
  junctionBoxSec2Group.visible = false;

  const jb2W = 156, jb2H = 112;
  const jb2Back = mkJbBox(jb2W, jb2H, 3, jBoxBodyMat);
  jb2Back.position.z = -19.5;
  const jb2Top = mkJbBox(jb2W, 3.5, 42, jBoxBodyMat);
  jb2Top.position.set(0, jb2H / 2 - 1.75, 0);
  const jb2Bot = mkJbBox(jb2W, 3.5, 42, jBoxBodyMat);
  jb2Bot.position.set(0, -jb2H / 2 + 1.75, 0);
  const jb2Left = mkJbBox(3.5, jb2H - 7, 42, jBoxBodyMat);
  jb2Left.position.set(-jb2W / 2 + 1.75, 0, 0);
  const jb2Right = mkJbBox(3.5, jb2H - 7, 42, jBoxBodyMat);
  jb2Right.position.set(jb2W / 2 - 1.75, 0, 0);
  const jb2Floor = mkJbBox(jb2W - 7, jb2H - 7, 1, jBoxInnerMat);
  jb2Floor.position.z = -17.5;
  junctionBoxSec2Group.add(jb2Back, jb2Top, jb2Bot, jb2Left, jb2Right, jb2Floor);

  const grom2Top = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  grom2Top.position.set(38, jb2H / 2 + 0.4, 0);
  const grom2Bot1 = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  grom2Bot1.position.set(-10, -jb2H / 2 - 0.4, 0);
  const grom2Bot2 = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  grom2Bot2.position.set(56, -jb2H / 2 - 0.4, 0);
  const grom2Right = new THREE.Mesh(makeLabStadiumGrommetGeo(34, 13.5, 6.2, false), jBoxRubberMat);
  grom2Right.position.set(jb2W / 2 + 0.4, 0, 0);
  junctionBoxSec2Group.add(grom2Top, grom2Bot1, grom2Bot2, grom2Right);

  // تنظيم قطع WAGO 221 مع واغو الحار مزاح ناحية العلبة (port 1 مصدر يسار، port 0 قاطعة يمين)
  const wagoN_s2 = createWago221({ id: 'wagoN_s2', secGroup: 2, label: 'N المحايد (3 مداخل)', lx: -46, ly: 16, ports: 3, colorDotHex: 0x2563eb, rotDeg: 0, parentGroup: junctionBoxSec2Group });
  const wagoR1_s2 = createWago221({ id: 'wagoR1', secGroup: 2, label: 'R1 برتقالي', lx: -12, ly: 16, colorDotHex: 0xf97316, rotDeg: 0, parentGroup: junctionBoxSec2Group });
  const wagoR2_s2 = createWago221({ id: 'wagoR2', secGroup: 2, label: 'R2 بنفسجي', lx: 16, ly: 16, lz: 6.5, colorDotHex: 0x9333ea, rotDeg: 0, parentGroup: junctionBoxSec2Group });
  const wagoL_s2 = createWago221({ id: 'wagoL_s2', secGroup: 2, label: 'L الطور', lx: 44, ly: 16, colorDotHex: 0xdc2626, rotDeg: 180, parentGroup: junctionBoxSec2Group });

  const jBoxLid2Group = buildBoxLidGroup(jb2W, jb2H);
  junctionBoxSec2Group.add(jBoxLid2Group);

  const jb2HitMesh = new THREE.Mesh(new THREE.BoxGeometry(jb2W + 4, jb2H + 4, 46), hitMat);
  junctionBoxSec2Group.add(jb2HitMesh);
  scene.add(junctionBoxSec2Group);

  // علبة التفرع المنظمة الخاصة بدارة ذهاب وإياب (القسم 3 — 5 قطع Wago وتوزيع متوازن عمودياً)
  const junctionBoxSec3Group = new THREE.Group();
  junctionBoxSec3Group.position.set(-4, -4, -10);
  junctionBoxSec3Group.rotation.y = Math.PI / 2;
  junctionBoxSec3Group.visible = false;

  const jb3W = 160, jb3H = 96;
  const jb3Back = mkJbBox(jb3W, jb3H, 3, jBoxBodyMat);
  jb3Back.position.z = -19.5;
  const jb3Top = mkJbBox(jb3W, 3.5, 42, jBoxBodyMat);
  jb3Top.position.set(0, jb3H / 2 - 1.75, 0);
  const jb3Bot = mkJbBox(jb3W, 3.5, 42, jBoxBodyMat);
  jb3Bot.position.set(0, -jb3H / 2 + 1.75, 0);
  const jb3Left = mkJbBox(3.5, jb3H - 7, 42, jBoxBodyMat);
  jb3Left.position.set(-jb3W / 2 + 1.75, 0, 0);
  const jb3Right = mkJbBox(3.5, jb3H - 7, 42, jBoxBodyMat);
  jb3Right.position.set(jb3W / 2 - 1.75, 0, 0);
  const jb3Floor = mkJbBox(jb3W - 7, jb3H - 7, 1, jBoxInnerMat);
  jb3Floor.position.z = -17.5;
  junctionBoxSec3Group.add(jb3Back, jb3Top, jb3Bot, jb3Left, jb3Right, jb3Floor);

  const grom3Top = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  grom3Top.position.set(14, jb3H / 2 + 0.4, 0);
  const grom3BotLeft = new THREE.Mesh(makeLabStadiumGrommetGeo(32, 13.5, 6.2, true), jBoxRubberMat);
  grom3BotLeft.position.set(-52, -jb3H / 2 - 0.4, 0);
  const grom3BotMid = new THREE.Mesh(makeLabStadiumGrommetGeo(24, 13.0, 5.8, true), jBoxRubberMat);
  grom3BotMid.position.set(0, -jb3H / 2 - 0.4, 0);
  const grom3BotRight = new THREE.Mesh(makeLabStadiumGrommetGeo(32, 13.5, 6.2, true), jBoxRubberMat);
  grom3BotRight.position.set(52, -jb3H / 2 - 0.4, 0);
  junctionBoxSec3Group.add(grom3Top, grom3BotLeft, grom3BotMid, grom3BotRight);

  const wagoL_s3 = createWago221({ id: 'wagoL_s3', secGroup: 3, label: 'L الطور → ق1', lx: -56, ly: 14, colorDotHex: 0xdc2626, rotDeg: 180, parentGroup: junctionBoxSec3Group });
  const wagoNav2_s3 = createWago221({ id: 'wagoNav2_s3', secGroup: 3, label: 'Navette 2 (ق1 ↔ ق2)', lx: -28, ly: 20, lz: 3, colorDotHex: 0xc084fc, rotDeg: 0, parentGroup: junctionBoxSec3Group });
  const wagoN_s3 = createWago221({ id: 'wagoN_s3', secGroup: 3, label: 'N المحايد → المصباح', lx: 0, ly: 14, colorDotHex: 0x2563eb, rotDeg: 0, parentGroup: junctionBoxSec3Group });
  const wagoNav1_s3 = createWago221({ id: 'wagoNav1_s3', secGroup: 3, label: 'Navette 1 (ق1 ↔ ق2)', lx: 28, ly: 8, lz: 5, colorDotHex: 0x9333ea, rotDeg: 0, parentGroup: junctionBoxSec3Group });
  const wagoRet_s3 = createWago221({ id: 'wagoRet_s3', secGroup: 3, label: 'R راجع ق2 → المصباح', lx: 56, ly: 14, colorDotHex: 0xf97316, rotDeg: 0, parentGroup: junctionBoxSec3Group });

  const jBoxLid3Group = buildBoxLidGroup(jb3W, jb3H);
  junctionBoxSec3Group.add(jBoxLid3Group);
  const jb3HitMesh = new THREE.Mesh(new THREE.BoxGeometry(jb3W + 4, jb3H + 4, 46), hitMat);
  junctionBoxSec3Group.add(jb3HitMesh);
  scene.add(junctionBoxSec3Group);

  return {
    junctionBoxGroup, junctionBoxSec2Group, junctionBoxSec3Group,
    jbSec1Group, jBoxLidGroup, jBoxLid2Group, jBoxLid3Group, jbHitMesh, jb2HitMesh, jb3HitMesh,
    wagoL, wagoN, wagoR_s1, wagoL_s2, wagoN_s2, wagoR1_s2, wagoR2_s2,
    wagoL_s3, wagoN_s3, wagoRet_s3, wagoNav1_s3, wagoNav2_s3,
    wagoInstances, wagoHitTargets
  };
}

/**
 * يبني مصابيح A60 بفتيل داخلي وقبة زجاجية معزولة الإضاءة للأقسام 1 و 2 و 3.
 */
export function buildLamps({ circuit1Group, circuit2Group, circuit3Group, matSys, addTerminalScrew }) {
  const { lampRimMat, lampMetalMat, mechDarkMat } = matSys;
  const lampCollarMat = lampRimMat.clone();
  lampCollarMat.side = THREE.DoubleSide;

  const wallCollarGeo = new THREE.CylinderGeometry(35, 38, 48, 36, 1, true);
  wallCollarGeo.rotateX(Math.PI / 2);
  const lampBaseGeo = new THREE.CylinderGeometry(42, 46, 14, 48);
  lampBaseGeo.rotateX(Math.PI / 2);
  const lampBezelGeo = new THREE.TorusGeometry(40, 4.2, 20, 48);
  const reflectorGeo = new THREE.CylinderGeometry(36, 36, 4, 36);
  reflectorGeo.rotateX(Math.PI / 2);
  const centerPinGeo = new THREE.CylinderGeometry(6.5, 6.5, 3, 20);
  centerPinGeo.rotateX(Math.PI / 2);

  const domeGeo = new THREE.SphereGeometry(32, 40, 28);
  domeGeo.scale(1, 1, 1.06);
  const stemGeo = new THREE.CylinderGeometry(3.0, 3.6, 20, 16);
  stemGeo.rotateX(Math.PI / 2);
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7, -7, 10),
    new THREE.Vector3(-5, 6, 24),
    new THREE.Vector3(0, 10.5, 30),
    new THREE.Vector3(5, 6, 24),
    new THREE.Vector3(7, -7, 10)
  ]);
  const filamentGeo = new THREE.TubeGeometry(archCurve, 28, 1.55, 12, false);

  function createLampAssembly({ pos, scale, parentGroup, sideTerminals = false, circuitGroup = 1, idPrefix = 'lamp', labelPrefix = 'حامل المصباح' }) {
    const grp = new THREE.Group();
    grp.position.set(...pos);
    grp.rotation.y = Math.PI / 2;
    grp.rotation.x = 0;
    grp.scale.setScalar(scale);

    // 1. Socket base with open rear recess for rear terminal screw access
    const wallCollarMesh = new THREE.Mesh(wallCollarGeo, lampCollarMat);
    wallCollarMesh.position.z = -38.5;
    const baseMesh = new THREE.Mesh(lampBaseGeo, lampRimMat);
    baseMesh.position.z = -7;
    const bezelMesh = new THREE.Mesh(lampBezelGeo, lampMetalMat);
    bezelMesh.position.z = 1.5;
    const reflectorMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.35,
      metalness: 0.85
    });
    const reflectorMesh = new THREE.Mesh(reflectorGeo, reflectorMat);
    reflectorMesh.position.z = -1;
    const e27CollarGeo = new THREE.CylinderGeometry(24, 24, 10, 32, 1, true);
    e27CollarGeo.rotateX(Math.PI / 2);
    const e27CollarMesh = new THREE.Mesh(e27CollarGeo, lampMetalMat);
    e27CollarMesh.position.z = 3;
    const centerPinMesh = new THREE.Mesh(centerPinGeo, mechDarkMat);
    centerPinMesh.position.z = 1.8;
    const termBox = new THREE.Mesh(new THREE.BoxGeometry(34, 20, 8), mechDarkMat);
    termBox.position.set(0, 0, -15);

    if (addTerminalScrew) {
      const posL = sideTerminals ? [10, 4, -19.5] : [-6, 5, -19.5];
      const posN = sideTerminals ? [-16, 4, -19.5] : [-6, -5, -19.5];
      addTerminalScrew(grp, {
        id: `${idPrefix}_L`, termId: `${idPrefix}_L`, label: `${labelPrefix} L`, kind: 'lamp', circuitGroup,
        basePos: new THREE.Vector3(...posL), rotY: Math.PI / 2, axis: 'z', baseVal: -19.5, dirSign: -1, init: 1
      });
      addTerminalScrew(grp, {
        id: `${idPrefix}_N`, termId: `${idPrefix}_N`, label: `${labelPrefix} N`, kind: 'lamp', circuitGroup,
        basePos: new THREE.Vector3(...posN), rotY: Math.PI / 2, axis: 'z', baseVal: -19.5, dirSign: -1, init: 1
      });
      const bL = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('L', '#f97316')), transparent: true }));
      bL.rotation.y = Math.PI;
      bL.position.set(posL[0] + (sideTerminals ? 0 : 9), posL[1] + (sideTerminals ? 8 : 0), -19.2);
      const bN = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawBackTermBadge('N', '#38bdf8')), transparent: true }));
      bN.rotation.y = Math.PI;
      bN.position.set(posN[0] + (sideTerminals ? 0 : 9), posN[1] + (sideTerminals ? 8 : 0), -19.2);
      grp.add(bL, bN);
    }

    // 2. Internal tungsten filament stem + arch (no external PointLight / Sprite bleed)
    const filMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffea75,
      emissiveIntensity: 3.4,
      roughness: 0.25,
      metalness: 0.45,
      toneMapped: false
    });
    const stemMesh = new THREE.Mesh(stemGeo, filMat);
    stemMesh.position.z = 14;
    const filamentMesh = new THREE.Mesh(filamentGeo, filMat);

    // نواة وهج متوهجة داخلية محصورة كلياً داخل القبة الزجاجية (AdditiveBlending داخل حدود الزجاج فقط)
    const innerCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffde59,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    const innerCoreMesh = new THREE.Mesh(
      new THREE.SphereGeometry(26.5, matSys.isMobile ? 18 : 32, matSys.isMobile ? 12 : 22),
      innerCoreMat
    );
    innerCoreMesh.position.z = 25;
    innerCoreMesh.renderOrder = 5;

    // 3. Sealed optical A60 glass dome enclosing all glow strictly within bulb geometry
    const domeMat = matSys.isMobile
      ? new THREE.MeshStandardMaterial({
        color: 0xfff8d6,
        emissive: 0xffc300,
        emissiveIntensity: 1.05,
        roughness: 0.08,
        metalness: 0.0,
        envMapIntensity: 1.6,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        toneMapped: false
      })
      : new THREE.MeshPhysicalMaterial({
        color: 0xfff8d6,
        emissive: 0xffc300,
        emissiveIntensity: 1.05,
        roughness: 0.05,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.5,
        reflectivity: 0.98,
        envMapIntensity: 1.6,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        toneMapped: false
      });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.position.z = 26;
    domeMesh.renderOrder = 6;
    reflectorMesh.userData.noBatch = true;
    stemMesh.userData.noBatch = true;
    filamentMesh.userData.noBatch = true;
    innerCoreMesh.userData.noBatch = true;
    domeMesh.userData.noBatch = true;

    grp.add(
      wallCollarMesh, baseMesh, bezelMesh, reflectorMesh, e27CollarMesh, centerPinMesh, termBox,
      stemMesh, filamentMesh, innerCoreMesh, domeMesh
    );
    parentGroup.add(grp);
    grp.updateMatrixWorld(true);

    return {
      group: grp,
      termL: grp.localToWorld(sideTerminals ? new THREE.Vector3(10, 4, -15) : new THREE.Vector3(-6, 4, -15)),
      termN: grp.localToWorld(sideTerminals ? new THREE.Vector3(-16, 4, -15) : new THREE.Vector3(-6, -4, -15)),
      setLitRatio(ratio, lit, intensityMult = 1.4) {
        const active = lit && ratio > 0.05;
        const clampedMult = Math.max(0.25, Math.min(2.0, intensityMult));
        const k = active ? Math.min(1.2, Math.sqrt(ratio)) * clampedMult : 0;
        if (active) {
          filMat.toneMapped = false;
          filMat.color.setHex(0xffffff);
          filMat.emissive.setHex(0xffe873);
          filMat.emissiveIntensity = 3.2 * k;
          innerCoreMesh.visible = true;
          innerCoreMat.opacity = Math.min(0.86, 0.16 + 0.38 * k);
          domeMat.color.setHex(0xfff7cc);
          domeMat.emissive.setHex(0xffc300);
          domeMat.emissiveIntensity = 0.92 * k;
          domeMat.opacity = Math.min(0.76, 0.24 + 0.24 * Math.min(1.9, k));
          reflectorMat.emissive.setHex(0xffb703);
          reflectorMat.emissiveIntensity = Math.min(1.6, 0.7 * k);
        } else {
          filMat.toneMapped = true;
          filMat.color.setHex(0x3b2f26);
          filMat.emissive.setHex(0x000000);
          filMat.emissiveIntensity = 0;
          innerCoreMesh.visible = false;
          innerCoreMat.opacity = 0;
          domeMat.color.setHex(0xd8e2ec);
          domeMat.emissive.setHex(0x000000);
          domeMat.emissiveIntensity = 0;
          domeMat.opacity = 0.22;
          reflectorMat.emissive.setHex(0x000000);
          reflectorMat.emissiveIntensity = 0;
        }
      }
    };
  }

  return {
    lampSingle: createLampAssembly({ pos: [12, -95, 44], scale: 0.64, parentGroup: circuit1Group, circuitGroup: 1, idPrefix: 'lamp1_s1', labelPrefix: 'مصباح' }),
    lampDbl1: createLampAssembly({ pos: [12, -148, 76], scale: 0.60, parentGroup: circuit2Group, sideTerminals: true, circuitGroup: 2, idPrefix: 'lamp1_s2', labelPrefix: 'مصباح 1' }),
    lampDbl2: createLampAssembly({ pos: [12, -148, -96], scale: 0.60, parentGroup: circuit2Group, sideTerminals: true, circuitGroup: 2, idPrefix: 'lamp2_s2', labelPrefix: 'مصباح 2' }),
    lampVv: circuit3Group ? createLampAssembly({ pos: [12, -168, -10], scale: 0.64, parentGroup: circuit3Group, sideTerminals: true, circuitGroup: 3, idPrefix: 'lampVv_s3', labelPrefix: 'مصباح' }) : null
  };
}
