import * as THREE from 'three';
import { BOARD_LAYOUT } from '../../workshop/boardLayout.js';
import { addTriplanarUVs } from './geometryUtils.js';

/**
 * Shared wall workboard ("Platine") + 4 corner rotation handles + 2 side scroll sliders
 * + rotation guide circle factory, derived parametrically from BOARD_LAYOUT.
 */
export function buildWorkboardRig({
  parent,
  matSys,
  layout = BOARD_LAYOUT,
  cornerHitRadius = 22,
  sideHitExtent = [24, 72, 28],
  curveSteps = 24,
  guideOpacity = 0.35,
  trackGeo = (g) => g,
  trackMat = (m) => m
}) {
  const workboardMeshes = [];
  const controlHandleHits = [];
  const bl = layout.board;
  const hl = layout.handles;

  const boardGeo = trackGeo(new THREE.BoxGeometry(bl.thicknessMm, bl.heightMm, bl.widthMm));
  addTriplanarUVs(boardGeo);
  const mainBoard = new THREE.Mesh(boardGeo, matSys.platineMat);
  mainBoard.position.set(bl.backX, bl.centerY, bl.centerZ);

  const trimGeo = trackGeo(new THREE.BoxGeometry(bl.trimThicknessMm, bl.trimHeightMm, bl.trimWidthMm));
  addTriplanarUVs(trimGeo);
  const trimFrame = new THREE.Mesh(trimGeo, matSys.platineTrimMat);
  trimFrame.position.set(bl.trimX, bl.centerY, bl.centerZ);
  parent.add(trimFrame, mainBoard);
  workboardMeshes.push(trimFrame, mainBoard);

  const handleBaseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.72 }));
  const rotAccentMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.25
  }));
  const scrollAccentMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.25
  }));

  const puckGeo = trackGeo(new THREE.CylinderGeometry(10.5, 11.2, 8, curveSteps));
  puckGeo.rotateZ(Math.PI / 2);
  const rotRingGeo = trackGeo(new THREE.TorusGeometry(8.2, 1.45, 10, curveSteps));
  rotRingGeo.rotateY(Math.PI / 2);
  const dotGeo = trackGeo(new THREE.SphereGeometry(2.3, 12, 10));
  const cornerHitGeo = trackGeo(new THREE.CylinderGeometry(cornerHitRadius, cornerHitRadius, 18, 16));
  cornerHitGeo.rotateZ(Math.PI / 2);

  hl.corners.forEach(({ id, y, z }) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(hl.x, y, z);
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
    parent.add(hGrp);
    controlHandleHits.push(hitM);
  });

  const scrollBodyGeo = trackGeo(new THREE.BoxGeometry(10, 56, 14));
  const scrollBarGeo = trackGeo(new THREE.BoxGeometry(11.2, 30, 5.5));
  const arrowUpGeo = trackGeo(new THREE.ConeGeometry(4.0, 7.5, 12));
  const arrowDownGeo = trackGeo(new THREE.ConeGeometry(4.0, 7.5, 12));
  arrowDownGeo.rotateX(Math.PI);
  const sideHitGeo = trackGeo(new THREE.BoxGeometry(...sideHitExtent));

  hl.scrolls.forEach(({ id, z }) => {
    const sGrp = new THREE.Group();
    sGrp.position.set(hl.x, bl.centerY, z);
    const body = new THREE.Mesh(scrollBodyGeo, handleBaseMat);
    const bar = new THREE.Mesh(scrollBarGeo, scrollAccentMat);
    const up = new THREE.Mesh(arrowUpGeo, scrollAccentMat);
    up.position.y = 20;
    const dn = new THREE.Mesh(arrowDownGeo, scrollAccentMat);
    dn.position.y = -20;
    const hitM = new THREE.Mesh(sideHitGeo, matSys.hitMat);
    hitM.userData.controlHandle = { kind: 'scroll', id, group: sGrp, accentMat: scrollAccentMat };
    sGrp.add(body, bar, up, dn, hitM);
    parent.add(sGrp);
    controlHandleHits.push(hitM);
  });

  const guideCircleGeo = trackGeo(new THREE.TorusGeometry(hl.guideRadius, 1.3, 8, 72));
  guideCircleGeo.rotateY(Math.PI / 2);
  const rotationGuideCircle = new THREE.Mesh(
    guideCircleGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: guideOpacity, depthWrite: false }))
  );
  rotationGuideCircle.position.set(...hl.guidePos);
  rotationGuideCircle.visible = false;
  parent.add(rotationGuideCircle);

  return { mainBoard, trimFrame, workboardMeshes, controlHandleHits, rotationGuideCircle };
}
