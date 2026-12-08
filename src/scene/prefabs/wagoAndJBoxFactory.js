import * as THREE from 'three';
import { addTriplanarUVs, createStadiumExtrudeGeo } from './geometryUtils.js';

/**
 * Shared Wago 221-style lever connector body, copper busbar, rear cap, spring cages,
 * port collars, orange levers, and color identification strip.
 */
export function createWago221Visual({
  bodyMat,
  backCapMat,
  wagoCopperMat,
  screwMetalMat,
  wagoLeverMat,
  wagoSocketMat,
  dotMat,
  ports = 2,
  rotDeg = 0,
  lx = 0,
  ly = 0,
  lz = 0,
  radialSegments = 14,
  trackGeo = (g) => g
}) {
  const wg = new THREE.Group();
  wg.position.set(lx, ly, lz);
  wg.rotation.z = THREE.MathUtils.degToRad(rotDeg);

  const slots = ports === 3 ? [-6.0, 0.0, 6.0] : [-3.2, 3.2];
  const bodyW = ports === 3 ? 19.5 : 13.5;
  const busbarW = ports === 3 ? 16.5 : 10.5;
  const capW = ports === 3 ? 18.4 : 12.4;
  const dotW = ports === 3 ? 17.0 : 11.0;

  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bodyW, 14, 8.5)), bodyMat);
  body.renderOrder = 4;
  const busbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(busbarW, 3.6, 2.2)), wagoCopperMat);
  busbar.position.set(0, 2.5, 0);
  const closedBackCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(capW, 2.0, 7.6)), backCapMat);
  closedBackCap.position.set(0, 5.9, 0);
  wg.add(body, busbar, closedBackCap);

  const levers = [];
  slots.forEach((px) => {
    const springCage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 3.4, 1.4)), screwMetalMat);
    springCage.position.set(px, -0.6, 0.5);
    const lever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 7.5, 2.2)), wagoLeverMat);
    lever.position.set(px, 0.8, 4.4);
    const portRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 1.4, radialSegments)), wagoSocketMat);
    portRing.position.set(px, -6.5, 0);
    wg.add(springCage, lever, portRing);
    levers.push(lever);
  });

  const dot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dotW, 2.2, 0.8)), dotMat);
  dot.position.set(0, 5.6, 4.4);
  wg.add(dot);

  return { group: wg, slots, levers };
}

/**
 * Shared Plexo-style Junction Box walls, triplanar UVs, multi-wire stadium knockouts,
 * and hinged lid with 4 captive corner screws.
 */
export function buildJBoxBoxEnclosure({
  w,
  h,
  matSys,
  edgePts = [],
  lidOpen = false,
  includeLid = true,
  lidSideRims = false,
  trackGeo = (g) => g
}) {
  const grp = new THREE.Group();
  grp.rotation.y = Math.PI / 2;

  const mkBox = (bw, bh, bd, mat) => {
    const g = trackGeo(new THREE.BoxGeometry(bw, bh, bd));
    addTriplanarUVs(g);
    return new THREE.Mesh(g, mat);
  };

  const jbBack = mkBox(w, h, 3, matSys.jBoxBodyMat);
  jbBack.position.z = -19.5;
  const jbTop = mkBox(w, 3.5, 42, matSys.jBoxBodyMat);
  jbTop.position.set(0, h / 2 - 1.75, 0);
  const jbBot = mkBox(w, 3.5, 42, matSys.jBoxBodyMat);
  jbBot.position.set(0, -h / 2 + 1.75, 0);
  const jbLeft = mkBox(3.5, h - 7, 42, matSys.jBoxBodyMat);
  jbLeft.position.set(-w / 2 + 1.75, 0, 0);
  const jbRight = mkBox(3.5, h - 7, 42, matSys.jBoxBodyMat);
  jbRight.position.set(w / 2 - 1.75, 0, 0);
  const jbFloor = mkBox(w - 7, h - 7, 1, matSys.jBoxInnerMat);
  jbFloor.position.z = -17.5;
  grp.add(jbBack, jbTop, jbBot, jbLeft, jbRight, jbFloor);

  const gromGeoCache = new Map();
  const getLocalGromGeo = (widthMm, isVert, lenMm = 5.4) => {
    const k = `${widthMm}_${isVert ? 'Y' : 'X'}`;
    if (!gromGeoCache.has(k)) {
      const g = trackGeo(createStadiumExtrudeGeo(widthMm, 13.0, lenMm));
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
    const isVert = ep.isVert !== undefined ? ep.isVert : ep.dir?.[1] !== 0;
    const m = new THREE.Mesh(getLocalGromGeo(ep.widthMm ?? 26, isVert, ep.lenMm ?? 5.4), matSys.jBoxRubberMat);
    m.position.set(ep.localPos[0], ep.localPos[1], ep.localPos[2] ?? 0);
    grp.add(m);
  }

  let lidGrp = null;
  if (includeLid) {
    lidGrp = new THREE.Group();
    lidGrp.position.set(0, h / 2, 21);
    const lidPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 6, h - 6, 2.4)), matSys.jBoxLidMat);
    lidPlate.position.set(0, -h / 2, 1.5);
    lidPlate.renderOrder = 10;
    const tRim = mkBox(w + 2, 3.5, 3.2, matSys.jBoxBodyMat);
    tRim.position.set(0, -1.75, 1.5);
    const bRim = mkBox(w + 2, 3.5, 3.2, matSys.jBoxBodyMat);
    bRim.position.set(0, -h + 1.75, 1.5);
    lidGrp.add(lidPlate, tRim, bRim);

    if (lidSideRims) {
      const lRim = mkBox(3.5, h - 7, 3.2, matSys.jBoxBodyMat);
      lRim.position.set(-w / 2 + 0.75, -h / 2, 1.5);
      const rRim = mkBox(3.5, h - 7, 3.2, matSys.jBoxBodyMat);
      rRim.position.set(w / 2 - 0.75, -h / 2, 1.5);
      lidGrp.add(lRim, rRim);
    }

    [[-w / 2 + 6, -6], [w / 2 - 6, -6], [-w / 2 + 6, -h + 6], [w / 2 - 6, -h + 6]].forEach(([sx, sy]) => {
      const scGeo = trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 3.6, 12));
      scGeo.rotateX(Math.PI / 2);
      const sc = new THREE.Mesh(scGeo, matSys.screwMetalMat);
      sc.position.set(sx, sy, 1.8);
      lidGrp.add(sc);
    });
    lidGrp.visible = !lidOpen;
    grp.add(lidGrp);
  }

  return { grp, lidGrp };
}
