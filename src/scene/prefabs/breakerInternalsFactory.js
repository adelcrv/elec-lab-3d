import * as THREE from '../../../vendor/three/build/three.module.js';

/**
 * Shared factory creating authentic animated internal electromechanical assemblies
 * for Thermal-Magnetic MCBs (solenoid coil, bimetal strip, moving contacts, arc chute)
 * and 30mA Residual Current Breakers (toroidal zero-sequence core, L/N/sense coils,
 * polarized relay, 3.9kOhm test resistor circuit, and double-pole contacts).
 * Revealed cleanly when Global Transparent / X-Ray mode is active.
 */

function tagInternalObject(root) {
  root.traverse((obj) => {
    obj.userData.isInternalMechanism = true;
    obj.userData.noBatch = true;
    obj.userData.noShadowCull = true;
    if (obj.isMesh) {
      obj.renderOrder = 2;
    }
  });
  return root;
}

/**
 * Builds the interior cutaway assembly for a Thermal-Magnetic Circuit Breaker (1P or 1P+N).
 * Local reference center is assumed at (0, 0, 0) within a ~[-34..+32, -40..+40, -9..+9] enclosure.
 */
export function buildMcbInternalMechanism({
  originOffset = [0, 0, 0],
  includeNeutralPole = true
} = {}) {
  const root = new THREE.Group();
  root.name = 'mcb_internal_mechanism';
  root.position.set(originOffset[0], originOffset[1], originOffset[2]);

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, metalness: 0.85, roughness: 0.24
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, metalness: 0.82, roughness: 0.28
  });
  const ironCoreMat = new THREE.MeshStandardMaterial({
    color: 0x64748b, metalness: 0.78, roughness: 0.36
  });
  const silverContactMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, metalness: 0.92, roughness: 0.16
  });
  const arcPlateMat = new THREE.MeshStandardMaterial({
    color: 0x334155, metalness: 0.82, roughness: 0.42
  });
  const coilWireMat = new THREE.MeshStandardMaterial({
    color: 0xb45309, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.84, roughness: 0.22
  });
  const bimetalMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.72, roughness: 0.30
  });
  const latchMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, metalness: 0.35, roughness: 0.42
  });
  const arcFlashMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0, depthWrite: false
  });

  const phaseZ = includeNeutralPole ? -4.2 : 0;

  // 1. Fixed top & bottom copper terminal conductors
  const topBus = new THREE.Mesh(new THREE.BoxGeometry(5.2, 16, 2.2), copperMat);
  topBus.position.set(-4, 24, phaseZ);
  const botBus = new THREE.Mesh(new THREE.BoxGeometry(5.2, 14, 2.2), copperMat);
  botBus.position.set(-6, -24, phaseZ);
  root.add(topBus, botBus);

  // 2. Magnetic Trip Solenoid Coil (short-circuit instantaneous protection)
  const solenoidGroup = new THREE.Group();
  solenoidGroup.position.set(-13, 13, phaseZ);
  const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 15, 16), ironCoreMat);
  bobbin.rotation.z = Math.PI / 2;
  solenoidGroup.add(bobbin);

  for (let i = -5; i <= 5; i += 1.45) {
    const turn = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.58, 8, 18), coilWireMat);
    turn.rotation.y = Math.PI / 2;
    turn.position.x = i;
    solenoidGroup.add(turn);
  }

  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 14, 14), silverContactMat);
  plunger.rotation.z = Math.PI / 2;
  plunger.position.x = 5.5;
  solenoidGroup.add(plunger);
  root.add(solenoidGroup);

  // 3. Thermal Bimetal Strip (overload I^2*t protection)
  const bimetalAnchor = new THREE.Group();
  bimetalAnchor.position.set(-16, -22, phaseZ);
  const bimetalSteel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 20, 3.2), ironCoreMat);
  bimetalSteel.position.set(-0.55, 10, 0);
  const bimetalBrass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 20, 3.2), bimetalMat);
  bimetalBrass.position.set(0.55, 10, 0);
  const braid = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 2.0), copperMat);
  braid.position.set(5.5, 17.5, 0);
  bimetalAnchor.add(bimetalSteel, bimetalBrass, braid);
  root.add(bimetalAnchor);

  // 4. Mechanical Trip Latch & Moving Phase Contact Arm
  const latchBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 22, 3.4), latchMat);
  latchBar.position.set(6.5, 2, phaseZ);
  root.add(latchBar);

  const fixedContact = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.6, 14), silverContactMat);
  fixedContact.rotation.z = Math.PI / 2;
  fixedContact.position.set(2.0, -10.5, phaseZ);
  root.add(fixedContact);

  const contactPivot = new THREE.Group();
  contactPivot.position.set(11, 2, phaseZ);
  const contactArm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 16, 2.4), copperMat);
  contactArm.position.set(-4.5, -7.0, 0);
  contactArm.rotation.z = -0.35;
  const movingTip = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.6, 14), silverContactMat);
  movingTip.rotation.z = Math.PI / 2;
  movingTip.position.set(-7.6, -12.5, 0);
  contactPivot.add(contactArm, movingTip);
  root.add(contactPivot);

  // 5. Arc Chute (9 Steel De-Ion Splitter Plates) + Arc Flash Core
  const arcChuteGroup = new THREE.Group();
  arcChuteGroup.position.set(-2, -29, phaseZ);
  for (let i = 0; i < 9; i++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(14, 0.75, 4.4), arcPlateMat);
    plate.position.set(0, (i - 4) * 1.65, 0);
    arcChuteGroup.add(plate);
  }
  const arcFlashMesh = new THREE.Mesh(new THREE.SphereGeometry(5.8, 12, 10), arcFlashMat);
  arcFlashMesh.position.set(1.5, 16, 0);
  arcChuteGroup.add(arcFlashMesh);
  root.add(arcChuteGroup);

  // 6. Optional Switched Neutral Pole Blade (1P+N)
  let neutralPivot = null;
  if (includeNeutralPole) {
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45, metalness: 0.15 });
    const nBusTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 22, 1.8), copperMat);
    nBusTop.position.set(-2, 18, 4.5);
    const nBusBot = new THREE.Mesh(new THREE.BoxGeometry(3.6, 20, 1.8), copperMat);
    nBusBot.position.set(-2, -20, 4.5);
    const nTag = new THREE.Mesh(new THREE.BoxGeometry(2.0, 18, 3.0), nMat);
    nTag.position.set(-14, 0, 4.5);

    neutralPivot = new THREE.Group();
    neutralPivot.position.set(10, 2, 4.5);
    const nArm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 18, 1.8), copperMat);
    nArm.position.set(-8, -4, 0);
    neutralPivot.add(nArm);
    root.add(nBusTop, nBusBot, nTag, neutralPivot);
  }

  tagInternalObject(root);

  let arcFlashLevel = 0;
  let lastClosed = true;

  function update({
    isClosed = true,
    tripped = false,
    currentA = 0,
    thermalRatio = 0,
    shortCircuit = false,
    dt = 0.016
  } = {}) {
    const effectivelyClosed = Boolean(isClosed) && !Boolean(tripped);
    if (lastClosed && !effectivelyClosed && (currentA > 0.15 || shortCircuit)) {
      arcFlashLevel = shortCircuit ? 1.0 : 0.72;
    }
    lastClosed = effectivelyClosed;

    // 1. Contact opening angle
    const targetOpenRot = effectivelyClosed ? 0 : -0.46;
    contactPivot.rotation.z += (targetOpenRot - contactPivot.rotation.z) * Math.min(1, dt * 18);
    if (neutralPivot) {
      neutralPivot.rotation.z = contactPivot.rotation.z * 0.85;
    }

    // 2. Thermal bimetal bending + heat emissive glow
    const heat = THREE.MathUtils.clamp(thermalRatio, 0, 1);
    const targetBend = -heat * 0.24;
    bimetalAnchor.rotation.z += (targetBend - bimetalAnchor.rotation.z) * Math.min(1, dt * 10);
    if (heat > 0.08) {
      bimetalMat.emissive.setHex(heat > 0.6 ? 0xef4444 : 0xf97316);
      bimetalMat.emissiveIntensity = 0.25 + heat * 1.15;
    } else {
      bimetalMat.emissiveIntensity = 0;
    }

    // 3. Magnetic plunger kick & solenoid glow
    const magKick = shortCircuit || (tripped && currentA > 8) ? 1 : THREE.MathUtils.clamp((currentA - 12) / 30, 0, 1);
    const targetPlungerX = 5.5 + magKick * 5.8;
    plunger.position.x += (targetPlungerX - plunger.position.x) * Math.min(1, dt * 22);
    if (magKick > 0.05) {
      coilWireMat.emissive.setHex(0x38bdf8);
      coilWireMat.emissiveIntensity = 0.35 + magKick * 0.9;
    } else {
      coilWireMat.emissiveIntensity = 0;
    }

    // 4. Arc chute flash decay
    if (arcFlashLevel > 0.01) {
      arcFlashLevel = Math.max(0, arcFlashLevel - dt * 3.2);
      arcFlashMat.opacity = arcFlashLevel;
      const s = 0.7 + arcFlashLevel * 0.65;
      arcFlashMesh.scale.setScalar(s);
    } else {
      arcFlashMat.opacity = 0;
    }
  }

  return { group: root, update };
}

/**
 * Builds the interior cutaway assembly for a Residual Current Device (30mA ID 2P or 4P).
 * Local reference center is (0, 0, 0) matching rcdProfile bounds.
 */
export function buildRcdInternalMechanism({
  originOffset = [0, 0, 0],
  depthZ = 36
} = {}) {
  const root = new THREE.Group();
  root.name = 'rcd_internal_mechanism';
  root.position.set(originOffset[0], originOffset[1], originOffset[2]);

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, metalness: 0.85, roughness: 0.24
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, metalness: 0.82, roughness: 0.28
  });
  const toroidCoreMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.76, roughness: 0.30
  });
  const phaseWrapMat = new THREE.MeshStandardMaterial({
    color: 0xef4444, roughness: 0.38, metalness: 0.18
  });
  const neutralWrapMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6, roughness: 0.38, metalness: 0.18
  });
  const senseCoilMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.85, roughness: 0.22
  });
  const relayArmMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0, metalness: 0.85, roughness: 0.25
  });
  const testResBodyMat = new THREE.MeshStandardMaterial({
    color: 0xd6b88d, roughness: 0.52, metalness: 0.05
  });
  const testSparkMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a, transparent: true, opacity: 0, depthWrite: false
  });

  // 1. Toroidal Zero-Sequence Magnetic Core (Tore Magnétique)
  const toroidGroup = new THREE.Group();
  toroidGroup.position.set(-11, -5, 0);
  const toroidMesh = new THREE.Mesh(new THREE.TorusGeometry(13.0, 4.0, 14, 34), toroidCoreMat);
  toroidGroup.add(toroidMesh);

  // Differential Phase (L) & Neutral (N) windings wrapped symmetrically around opposite sides
  for (let i = 0; i < 4; i++) {
    const aL = -2.2 + i * 0.28;
    const pWrap = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.85, 8, 16), phaseWrapMat);
    pWrap.position.set(Math.cos(aL) * 13.0, Math.sin(aL) * 13.0, -3.5);
    pWrap.rotation.z = aL + Math.PI / 2;
    pWrap.rotation.y = Math.PI / 2;
    toroidGroup.add(pWrap);

    const aN = 1.15 + i * 0.28;
    const nWrap = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.85, 8, 16), neutralWrapMat);
    nWrap.position.set(Math.cos(aN) * 13.0, Math.sin(aN) * 13.0, 3.5);
    nWrap.rotation.z = aN + Math.PI / 2;
    nWrap.rotation.y = Math.PI / 2;
    toroidGroup.add(nWrap);
  }

  // Secondary detection coil wound around right arc of toroid
  for (let i = 0; i < 8; i++) {
    const aS = -0.55 + i * 0.16;
    const sWrap = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.42, 6, 14), senseCoilMat);
    sWrap.position.set(Math.cos(aS) * 13.0, Math.sin(aS) * 13.0, 0);
    sWrap.rotation.z = aS + Math.PI / 2;
    sWrap.rotation.y = Math.PI / 2;
    toroidGroup.add(sWrap);
  }
  root.add(toroidGroup);

  // 2. Polarized Trip Relay above Toroid
  const relayGroup = new THREE.Group();
  relayGroup.position.set(5.5, 13.5, 3.5);
  const relayHousing = new THREE.Mesh(new THREE.BoxGeometry(9.5, 8.5, 8.0), brassMat);
  const relayCoil = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6.2, 14), senseCoilMat);
  relayCoil.rotation.z = Math.PI / 2;
  relayCoil.position.set(-1.5, 0, 0);
  const relayArmPivot = new THREE.Group();
  relayArmPivot.position.set(4.5, -2.5, 0);
  const relayArm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 4.2), relayArmMat);
  relayArm.position.set(0, 3.5, 0);
  relayArmPivot.add(relayArm);
  relayGroup.add(relayHousing, relayCoil, relayArmPivot);
  root.add(relayGroup);

  // 3. Test Button ("T") 3.9kOhm Resistor & Brass Bypass Contact Leaf
  const testZ = -depthZ * 0.24;
  const testCircuitGroup = new THREE.Group();
  testCircuitGroup.position.set(14.5, 16.5, testZ);
  const resCylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 9.5, 14), testResBodyMat);
  resCylinder.rotation.z = Math.PI / 2;
  resCylinder.position.set(-4.0, -5.5, 0);
  testCircuitGroup.add(resCylinder);

  // Resistor color bands (3k9: Orange - White - Red - Gold)
  [0xf97316, 0xf8fafc, 0xdc2626, 0xfbbf24].forEach((hex, idx) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(1.76, 1.76, 0.9, 14),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 })
    );
    band.rotation.z = Math.PI / 2;
    band.position.set(-6.8 + idx * 1.85, -5.5, 0);
    testCircuitGroup.add(band);
  });

  const testStud = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 12), brassMat);
  testStud.rotation.z = Math.PI / 2;
  testStud.position.set(3.5, 0, 0);
  const testBladePivot = new THREE.Group();
  testBladePivot.position.set(11.5, 0, 0);
  const testBlade = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 3.6), brassMat);
  testBlade.position.set(-4.2, 0, 0);
  testBladePivot.add(testBlade);
  const testGlow = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), testSparkMat);
  testGlow.position.set(4.5, 0, 0);
  testCircuitGroup.add(testStud, testBladePivot, testGlow);
  root.add(testCircuitGroup);

  // 4. Double-Pole (L + N) Moving Copper Contact Blades
  const poleZList = depthZ > 50 ? [-27, -9, 9, 27] : [-9, 9];
  const contactPivots = poleZList.map((pz) => {
    const pBusTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 2.0), copperMat);
    pBusTop.position.set(2.5, 24, pz);
    const pBusBot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 2.0), copperMat);
    pBusBot.position.set(2.5, -24, pz);
    const piv = new THREE.Group();
    piv.position.set(13.5, 0, pz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 20, 2.4), copperMat);
    arm.position.set(-7.5, 0, 0);
    piv.add(arm);
    root.add(pBusTop, pBusBot, piv);
    return piv;
  });

  tagInternalObject(root);

  function update({
    isClosed = true,
    tripped = false,
    residualMa = 0,
    testPressed = false,
    dt = 0.016
  } = {}) {
    const active = Boolean(isClosed) && !Boolean(tripped);
    const targetOpenRot = active ? 0 : -0.45;
    for (const piv of contactPivots) {
      piv.rotation.z += (targetOpenRot - piv.rotation.z) * Math.min(1, dt * 18);
    }

    // Toroid differential flux imbalance visual glow
    const imbalance = THREE.MathUtils.clamp((Math.abs(residualMa) + (testPressed ? 46 : 0)) / 35, 0, 1);
    if (imbalance > 0.05 || tripped) {
      toroidCoreMat.emissive.setHex(tripped ? 0xef4444 : 0x38bdf8);
      toroidCoreMat.emissiveIntensity = tripped ? 0.65 : 0.25 + imbalance * 0.85;
      senseCoilMat.emissive.setHex(0xfbbf24);
      senseCoilMat.emissiveIntensity = 0.3 + imbalance * 0.9;
    } else {
      toroidCoreMat.emissiveIntensity = 0;
      senseCoilMat.emissiveIntensity = 0;
    }

    // Polarized relay armature kicks out on residual imbalance or trip
    const relayKick = tripped || imbalance >= 0.45 ? 0.36 : 0;
    relayArmPivot.rotation.z += (relayKick - relayArmPivot.rotation.z) * Math.min(1, dt * 20);

    // Test button bypass blade closes against brass stud when pressed
    const bladeTarget = testPressed ? 0.22 : -0.18;
    testBladePivot.rotation.z += (bladeTarget - testBladePivot.rotation.z) * Math.min(1, dt * 24);
    testSparkMat.opacity = testPressed ? 0.85 : 0;
  }

  return { group: root, update };
}

/**
 * Builds the interior cutaway assembly for an Electromechanical Impulse Relay (Télérupteur 16A A1/A2 + 1/2).
 * Includes A1/A2 excitation solenoid & plunger, bistable 8-tooth ratchet wheel + 4-lobe step cam,
 * cam follower rocker, and silver/copper power contact blade 1-2.
 */
export function buildTelerupteurInternalMechanism({
  originOffset = [0, 0, 0]
} = {}) {
  const root = new THREE.Group();
  root.name = 'telerupteur_internal_mechanism';
  root.position.set(originOffset[0], originOffset[1], originOffset[2]);

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, metalness: 0.85, roughness: 0.24
  });
  const ironCoreMat = new THREE.MeshStandardMaterial({
    color: 0x64748b, metalness: 0.78, roughness: 0.34
  });
  const coilWireMat = new THREE.MeshStandardMaterial({
    color: 0xb45309, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.84, roughness: 0.22
  });
  const coilLeadMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7, roughness: 0.42, metalness: 0.12
  });
  const ratchetMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, metalness: 0.72, roughness: 0.28
  });
  const camMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, metalness: 0.32, roughness: 0.40
  });
  const silverContactMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, metalness: 0.92, roughness: 0.16
  });

  // 1. Power Busbars (Terminals 1 Top & 2 Bottom at z = -4.2) + Coil Feed Wires (A1/A2 at z = +4.2)
  const topPowerBus = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 2.0), copperMat);
  topPowerBus.position.set(1.5, 25, -4.2);
  const botPowerBus = new THREE.Mesh(new THREE.BoxGeometry(4.2, 15, 2.0), copperMat);
  botPowerBus.position.set(-1.5, -25, -4.2);

  const a1Lead = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 16, 10), coilLeadMat);
  a1Lead.position.set(-12, 24, 4.2);
  const a2Lead = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 16, 10), coilLeadMat);
  a2Lead.position.set(-12, -24, 4.2);
  root.add(topPowerBus, botPowerBus, a1Lead, a2Lead);

  // 2. Electromagnetic Solenoid Coil (A1/A2) + Iron Yoke + Moving Plunger & Drive Pawl
  const solenoidGroup = new THREE.Group();
  solenoidGroup.position.set(-14, -8, 1.8);

  const yokeBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 22, 7.6), ironCoreMat);
  yokeBack.position.set(-10.5, 0, 0);
  const yokeTop = new THREE.Mesh(new THREE.BoxGeometry(19, 2.4, 7.6), ironCoreMat);
  yokeTop.position.set(-1, 9.8, 0);
  const yokeBot = new THREE.Mesh(new THREE.BoxGeometry(19, 2.4, 7.6), ironCoreMat);
  yokeBot.position.set(-1, -9.8, 0);
  const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 14.5, 16), ironCoreMat);
  bobbin.rotation.z = Math.PI / 2;
  bobbin.position.set(-1, 0, 0);
  solenoidGroup.add(yokeBack, yokeTop, yokeBot, bobbin);

  for (let i = -5.5; i <= 5.5; i += 1.55) {
    const turn = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.62, 8, 18), coilWireMat);
    turn.rotation.y = Math.PI / 2;
    turn.position.x = i - 1;
    solenoidGroup.add(turn);
  }

  const plungerGroup = new THREE.Group();
  plungerGroup.position.set(4.5, 0, 0);
  const plungerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 12, 14), silverContactMat);
  plungerShaft.rotation.z = Math.PI / 2;
  plungerShaft.position.set(2.5, 0, 0);
  const pawlHead = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.5, 2.8), ratchetMat);
  pawlHead.position.set(8.5, 2.8, 0);
  pawlHead.rotation.z = -0.35;
  plungerGroup.add(plungerShaft, pawlHead);
  solenoidGroup.add(plungerGroup);
  root.add(solenoidGroup);

  // 3. Bistable 8-Tooth Ratchet Wheel & 4-Lobe Step Cam (Heart of the Mechanical Télérupteur)
  const ratchetCamGroup = new THREE.Group();
  ratchetCamGroup.position.set(5, 5, 1.8);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9.2, 14), ironCoreMat);
  axle.rotation.x = Math.PI / 2;
  const ratchetDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 2.2, 16), ratchetMat);
  ratchetDisc.rotation.x = Math.PI / 2;
  ratchetDisc.position.z = 1.6;
  ratchetCamGroup.add(axle, ratchetDisc);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.1), ratchetMat);
    tooth.position.set(Math.cos(a) * 7.8, Math.sin(a) * 7.8, 1.6);
    tooth.rotation.z = a + 0.35;
    ratchetCamGroup.add(tooth);
  }

  // 4-Lobe alternating cam behind ratchet wheel (rotates 45° per pulse: lobe <-> valley)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const lobe = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 2.4), camMat);
    lobe.position.set(Math.cos(a) * 4.4, Math.sin(a) * 4.4, -1.6);
    lobe.rotation.z = a;
    ratchetCamGroup.add(lobe);
  }
  root.add(ratchetCamGroup);

  // 4. Cam Follower Rocker + Moving & Fixed Silver Power Contacts (Terminals 1-2 at z = -4.2)
  const followerPivot = new THREE.Group();
  followerPivot.position.set(16, 13, 0);
  const followerArm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 12.5, 4.2), camMat);
  followerArm.position.set(-4.5, -4.5, 0);
  followerArm.rotation.z = -0.68;
  followerPivot.add(followerArm);
  root.add(followerPivot);

  const fixedContact = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.8, 14), silverContactMat);
  fixedContact.rotation.z = Math.PI / 2;
  fixedContact.position.set(0.8, -14.5, -4.2);
  root.add(fixedContact);

  const contactPivot = new THREE.Group();
  contactPivot.position.set(13, 8, -4.2);
  const contactArm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 23, 2.4), copperMat);
  contactArm.position.set(-6.0, -10.5, 0);
  contactArm.rotation.z = -0.32;
  const movingTip = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.8, 14), silverContactMat);
  movingTip.rotation.z = Math.PI / 2;
  movingTip.position.set(-10.2, -20.5, 0);
  contactPivot.add(contactArm, movingTip);
  root.add(contactPivot);

  tagInternalObject(root);

  let lastClosed = null;
  let targetCamAngle = 0;

  function update({
    isClosed = false,
    coilEnergized = false,
    loadCurrentA = 0,
    dt = 0.016
  } = {}) {
    const active = Boolean(isClosed);
    if (lastClosed === null) {
      lastClosed = active;
      targetCamAngle = active ? Math.PI / 4 : 0;
      ratchetCamGroup.rotation.z = targetCamAngle;
    } else if (active !== lastClosed) {
      lastClosed = active;
      targetCamAngle += Math.PI / 4;
    }

    ratchetCamGroup.rotation.z += (targetCamAngle - ratchetCamGroup.rotation.z) * Math.min(1, dt * 16);

    const pulse = Boolean(coilEnergized);
    const targetPlungerX = pulse ? 8.2 : 4.5;
    plungerGroup.position.x += (targetPlungerX - plungerGroup.position.x) * Math.min(1, dt * 24);
    if (pulse) {
      coilWireMat.emissive.setHex(0x38bdf8);
      coilWireMat.emissiveIntensity = 0.85;
    } else if (active && Math.abs(loadCurrentA) > 0.1) {
      coilWireMat.emissive.setHex(0xf59e0b);
      coilWireMat.emissiveIntensity = 0.15;
    } else {
      coilWireMat.emissiveIntensity = 0;
    }

    const targetContactRot = active ? 0 : -0.44;
    contactPivot.rotation.z += (targetContactRot - contactPivot.rotation.z) * Math.min(1, dt * 18);

    const targetFollowerRot = active ? 0.24 : -0.18;
    followerPivot.rotation.z += (targetFollowerRot - followerPivot.rotation.z) * Math.min(1, dt * 18);
  }

  return { group: root, update };
}

/**
 * Builds the interior cutaway assembly for an Industrial 3-Pole Contactor (KM 3P+1NO).
 * Includes fixed E-core electromagnet, A1/A2 excitation coil, moving armature bridge,
 * 4 silver/copper contact bridges (L1/L2/L3 + 13-14), and return springs.
 */
export function buildContactorInternalMechanism({ originOffset = [0, 0, 0] } = {}) {
  const root = new THREE.Group();
  root.name = 'contactor_internal_mechanism';
  root.position.set(originOffset[0], originOffset[1], originOffset[2]);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.34 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.24 });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.52, roughness: 0.32 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.92, roughness: 0.16 });
  const carrierMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.42, metalness: 0.12 });

  // Fixed E-core yoke + A1/A2 excitation coil
  const yokeBack = new THREE.Mesh(new THREE.BoxGeometry(5, 34, 34), ironMat);
  yokeBack.position.set(-20, 0, 0);
  const yokeCenter = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 26), ironMat);
  yokeCenter.position.set(-10, 0, 0);
  const yokeTop = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 26), ironMat);
  yokeTop.position.set(-10, 14.5, 0);
  const yokeBot = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 26), ironMat);
  yokeBot.position.set(-10, -14.5, 0);
  const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 13, 18), coilMat);
  bobbin.rotation.z = Math.PI / 2;
  bobbin.position.set(-10, 0, 0);
  root.add(yokeBack, yokeCenter, yokeTop, yokeBot, bobbin);

  // Fixed pole contacts (L1, L2, L3, NO13 top / T1, T2, T3, NO14 bottom)
  const poleZ = [20, 10, 0, -10];
  for (const pz of poleZ) {
    const topFix = new THREE.Mesh(new THREE.BoxGeometry(8, 12, 3.2), copperMat);
    topFix.position.set(12, 26, pz);
    const botFix = new THREE.Mesh(new THREE.BoxGeometry(8, 12, 3.2), copperMat);
    botFix.position.set(12, -26, pz);
    const tipT = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.8, 10), silverMat);
    tipT.rotation.z = Math.PI / 2;
    tipT.position.set(7.5, 22, pz);
    const tipB = tipT.clone();
    tipB.position.set(7.5, -22, pz);
    root.add(topFix, botFix, tipT, tipB);
  }

  // Moving carrier + armature I-core + 4 contact bridges
  const carrierGroup = new THREE.Group();
  carrierGroup.position.set(18, 0, 0);
  const armCore = new THREE.Mesh(new THREE.BoxGeometry(4.5, 32, 26), ironMat);
  armCore.position.set(-14, 0, 0);
  const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(6, 10, 44), carrierMat);
  bridgeBar.position.set(-2, 0, 2);
  carrierGroup.add(armCore, bridgeBar);

  for (const pz of poleZ) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.6, 46, 3.2), copperMat);
    blade.position.set(-7.5, 0, pz);
    const cTop = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.8, 10), silverMat);
    cTop.rotation.z = Math.PI / 2;
    cTop.position.set(-6.0, 22, pz);
    const cBot = cTop.clone();
    cBot.position.set(-6.0, -22, pz);
    carrierGroup.add(blade, cTop, cBot);
  }
  root.add(carrierGroup);

  tagInternalObject(root);

  function update({ isClosed = false, dt = 0.016 } = {}) {
    const targetX = isClosed ? 13.5 : 19.2;
    carrierGroup.position.x += (targetX - carrierGroup.position.x) * Math.min(1, dt * 20);
    coilMat.emissive.setHex(isClosed ? 0x38bdf8 : 0x000000);
    coilMat.emissiveIntensity = isClosed ? 0.55 : 0;
  }

  return { group: root, update };
}

/**
 * Builds the interior cutaway assembly for a 3-Phase Thermal Overload Relay (LRD).
 * Shows 3 phase heater bimetallic strips bending & glowing under overload,
 * differential trip slide, and NC 95-96 / NO 97-98 auxiliary trip contacts.
 */
export function buildThermalRelayInternalMechanism({ originOffset = [0, 0, 0] } = {}) {
  const root = new THREE.Group();
  root.name = 'thermal_relay_internal_mechanism';
  root.position.set(originOffset[0], originOffset[1], originOffset[2]);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.34 });
  const bimetalMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.75, roughness: 0.28 });
  const heaterMat = new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.85, roughness: 0.22 });
  const slideMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.42 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.24 });

  const bimetals = [20, 10, 0].map((pz) => {
    const piv = new THREE.Group();
    piv.position.set(-4, 14, pz);
    const stripA = new THREE.Mesh(new THREE.BoxGeometry(1.4, 24, 3.4), steelMat);
    stripA.position.set(-0.7, -12, 0);
    const stripB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 24, 3.4), bimetalMat);
    stripB.position.set(0.7, -12, 0);
    piv.add(stripA, stripB);
    for (let k = -18; k <= -4; k += 4.2) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.45, 6, 12), heaterMat);
      turn.rotation.x = Math.PI / 2;
      turn.position.set(0, k, 0);
      piv.add(turn);
    }
    root.add(piv);
    return piv;
  });

  const tripSlide = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 44), slideMat);
  tripSlide.position.set(4, -6, 0);
  const aux95Pivot = new THREE.Group();
  aux95Pivot.position.set(14, 4, -14);
  const aux95Blade = new THREE.Mesh(new THREE.BoxGeometry(2.0, 16, 4.2), copperMat);
  aux95Blade.position.set(0, -8, 0);
  aux95Pivot.add(aux95Blade);
  root.add(tripSlide, aux95Pivot);

  tagInternalObject(root);

  function update({ thermalRatio = 0, tripped = false, dt = 0.016 } = {}) {
    const heat = Math.max(0, Math.min(1, tripped ? 1 : thermalRatio));
    const bend = -heat * 0.24;
    for (const bm of bimetals) {
      bm.rotation.z += (bend - bm.rotation.z) * Math.min(1, dt * 12);
    }
    if (heat > 0.08) {
      bimetalMat.emissive.setHex(heat > 0.65 ? 0xef4444 : 0xf97316);
      bimetalMat.emissiveIntensity = 0.25 + heat * 1.1;
      heaterMat.emissive.setHex(0xef4444);
      heaterMat.emissiveIntensity = heat * 0.9;
    } else {
      bimetalMat.emissiveIntensity = 0;
      heaterMat.emissiveIntensity = 0;
    }
    const targetSlideZ = tripped ? -5.5 : 0;
    tripSlide.position.z += (targetSlideZ - tripSlide.position.z) * Math.min(1, dt * 16);
    const targetAuxRot = tripped ? 0.36 : 0;
    aux95Pivot.rotation.z += (targetAuxRot - aux95Pivot.rotation.z) * Math.min(1, dt * 18);
  }

  return { group: root, update };
}

/**
 * Builds the interior cutaway assembly for a 3-Phase Induction Motor (M3~).
 * Shows 6 copper stator phase coils (U/V/W) and rotating squirrel-cage rotor + shaft.
 */
export function buildMotorInternalMechanism({ originOffset = [0, 0, 0] } = {}) {
  const root = new THREE.Group();
  root.name = 'motor_internal_mechanism';
  root.position.set(originOffset[0], originOffset[1], originOffset[2]);

  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x000000, emissiveIntensity: 0, metalness: 0.85, roughness: 0.24 });
  const statorIronMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.42 });
  const rotorAluMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.86, roughness: 0.22 });
  const barCopperMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.24 });

  const statorRing = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 46, 20, 1, true), statorIronMat);
  statorRing.rotation.x = Math.PI / 2;
  root.add(statorRing);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const coil = new THREE.Mesh(new THREE.BoxGeometry(6.5, 6.5, 50), copperMat);
    coil.position.set(Math.cos(a) * 19.5, Math.sin(a) * 19.5, 0);
    coil.rotation.z = a;
    root.add(coil);
  }

  const rotorGroup = new THREE.Group();
  const rotorCore = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.5, 44, 18), rotorAluMat);
  rotorCore.rotation.x = Math.PI / 2;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 74, 14), statorIronMat);
  shaft.rotation.x = Math.PI / 2;
  rotorGroup.add(rotorCore, shaft);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 46), barCopperMat);
    bar.position.set(Math.cos(a) * 12.6, Math.sin(a) * 12.6, 0);
    rotorGroup.add(bar);
  }
  root.add(rotorGroup);

  tagInternalObject(root);

  function update({ direction = 'stopped', dt = 0.016 } = {}) {
    if (direction === 'forward' || direction === 'reverse') {
      rotorGroup.rotation.z += dt * (direction === 'reverse' ? -9.5 : 9.5);
      copperMat.emissive.setHex(0xf59e0b);
      copperMat.emissiveIntensity = 0.22;
    } else {
      copperMat.emissiveIntensity = 0;
    }
  }

  return { group: root, update };
}
