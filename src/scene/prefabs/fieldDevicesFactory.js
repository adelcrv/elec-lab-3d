import * as THREE from 'three';

/**
 * Shared E27 lamp wall-collar, base, bezel, reflector, threaded ferrule, filament stem/arch,
 * additive core glow, and frosted glass dome materials + meshes.
 */
export function buildE27LampRig({
  matSys,
  scale = 0.64,
  lowPoly = false,
  includeCenterPin = false,
  trackGeo = (g) => g,
  trackMat = (m) => m
}) {
  const lamp = new THREE.Group();
  lamp.rotation.y = Math.PI / 2;
  lamp.scale.setScalar(scale);

  const segMain = lowPoly ? 22 : 36;
  const segDomeW = lowPoly ? 18 : 40;
  const segDomeH = lowPoly ? 12 : 28;
  const segCore = lowPoly ? 16 : 24;

  const collarMat = trackMat(matSys.lampRimMat.clone());
  collarMat.side = THREE.DoubleSide;

  const wallCollarGeo = trackGeo(new THREE.CylinderGeometry(35, 38, 48, segMain, 1, true));
  wallCollarGeo.rotateX(Math.PI / 2);
  const wallCollar = new THREE.Mesh(wallCollarGeo, collarMat);
  wallCollar.position.z = -38.5;

  const baseGeo = trackGeo(new THREE.CylinderGeometry(42, 46, 14, lowPoly ? 24 : 48));
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, matSys.lampRimMat);
  baseMesh.position.z = -7;

  const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(40, 4.2, lowPoly ? 12 : 20, lowPoly ? 28 : 48)), matSys.lampMetalMat);
  bezel.position.z = 1.5;

  const reflMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x334155, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.35, metalness: 0.85
  }));
  const reflGeo = trackGeo(new THREE.CylinderGeometry(36, 36, 4, segMain));
  reflGeo.rotateX(Math.PI / 2);
  const reflMesh = new THREE.Mesh(reflGeo, reflMat);
  reflMesh.position.z = -1;

  const e27Geo = trackGeo(new THREE.CylinderGeometry(24, 24, 10, lowPoly ? 20 : 32, 1, true));
  e27Geo.rotateX(Math.PI / 2);
  const e27Mesh = new THREE.Mesh(e27Geo, matSys.lampMetalMat);
  e27Mesh.position.z = 3;

  const termBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 20, 8)), matSys.mechDarkMat);
  termBox.position.set(0, 0, -15);

  const filMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x94a3b8, emissive: 0xffea75, emissiveIntensity: 0.0, roughness: 0.25, metalness: 0.45
  }));
  const stemGeo = trackGeo(new THREE.CylinderGeometry(3.0, 3.6, 20, lowPoly ? 12 : 16));
  stemGeo.rotateX(Math.PI / 2);
  const stemMesh = new THREE.Mesh(stemGeo, filMat);
  stemMesh.position.z = 14;

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7, -7, 10),
    new THREE.Vector3(-5, 6, 24),
    new THREE.Vector3(0, 10.5, 30),
    new THREE.Vector3(5, 6, 24),
    new THREE.Vector3(7, -7, 10)
  ]);
  const filamentMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(archCurve, lowPoly ? 18 : 28, 1.55, lowPoly ? 8 : 12, false)),
    filMat
  );

  const coreMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffde59, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  const coreMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(26.5, segCore, Math.round(segCore * 0.75))), coreMat);
  coreMesh.position.z = 25;
  coreMesh.renderOrder = 5;

  const domeGeo = trackGeo(new THREE.SphereGeometry(32, segDomeW, segDomeH));
  domeGeo.scale(1, 1, 1.06);
  const domeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff8d6, emissive: 0xffc300, emissiveIntensity: 0.0, roughness: 0.08,
    metalness: 0.05, transparent: true, opacity: 0.34, depthWrite: false
  }));
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.z = 26;
  domeMesh.renderOrder = 6;

  lamp.add(wallCollar, baseMesh, bezel, reflMesh, e27Mesh, termBox, stemMesh, filamentMesh, coreMesh, domeMesh);

  if (includeCenterPin) {
    const pinGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 3, 20));
    pinGeo.rotateX(Math.PI / 2);
    const centerPinMesh = new THREE.Mesh(pinGeo, matSys.mechDarkMat);
    centerPinMesh.position.z = 1.8;
    lamp.add(centerPinMesh);
  }

  return {
    lamp,
    lampDomeMat: domeMat,
    lampCoreMat: coreMat,
    lampFilMat: filMat,
    lampReflMat: reflMat
  };
}
