import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { injectSemicircularHopOvers, stripHopOverArcs, isArcWaypoint } from '../src/core/engine/wireHopOvers.ts';
import { evaluateRcdBreaker } from '../src/core/engine/breakers.ts';
import { FreeWorkshopEngine } from '../src/workshop/workshopEngine.js';
import { getAllTpPresets, TP_PRESETS, verifyGuidedTp } from '../src/workshop/tpPresets.js';
import { WIRE_DIAMETER_OPTIONS, WORKSHOP_CATALOG, getWireRadiusMm } from '../src/workshop/workshopTypes.js';
import { getDeviceSpec } from '../src/workshop/deviceRegistry.js';
import {
  BOARD_LAYOUT,
  createBoardLayoutProfile,
  getDriviaStaticAABBs,
  getIndustrialCabinetSpec,
  getMainsSupplySpec,
  computeZoneFocusBox,
  computeSafeViewportCamera
} from '../src/workshop/boardLayout.js';
import { buildComponentAABBs, getComponentWorldPos } from '../src/workshop/workshopRouter.js';
import { renderMultifilarSchematicSvg } from '../src/workshop/multifilarSchematicBuilder.js';
import { detectWireObstacleCollisions } from '../src/core/engine/pointTracer.ts';
import {
  LAB_CIRCUIT_REGISTRY,
  LAB_COMMON_PROBES,
  getLabCircuitConfig
} from '../src/scene/labCircuitRegistry.js';
import { createLabReadOnlySession } from '../src/scene/labReadOnlyAdapter.js';
import { CURRICULUM_SECTIONS } from '../src/ui/curriculumData.js';
import {
  CURRICULUM_MANIFEST,
  getCurriculumCount,
  getCurriculumExercise
} from '../src/ui/curriculumManifest.js';
import {
  getActiveStandard,
  setActiveStandard,
  getConductorAmpacity,
  getCurveMagneticMultiplier,
  classifyTemperatureByStandard
} from '../src/standards/electricalStandards.js';
import {
  t,
  TRANSLATIONS,
  SUPPORTED_LANGUAGES,
  getCurrentLanguage,
  setCurrentLanguage,
  toggleLanguage,
  cycleLanguage
} from '../src/i18n/translations.js';
import * as THREE from '../vendor/three/build/three.module.js';
import { mergeGroupGeometriesWithMirror } from '../src/scene/prefabs/geometryUtils.js';
import { createSlerpWireMorph } from '../src/scene/wireSlerpAnimator.js';
import {
  buildMcbInternalMechanism,
  buildRcdInternalMechanism,
  buildTelerupteurInternalMechanism,
  buildContactorInternalMechanism,
  buildThermalRelayInternalMechanism,
  buildMotorInternalMechanism
} from '../src/scene/prefabs/breakerInternalsFactory.js';
import {
  computeEarthingCoordination,
  computeVoltageDrop,
  computeChasingAndMix,
  computeDevisEstimate,
  getEduChecklistTotal,
  renderInteractiveWidget
} from '../src/edu/eduWidgets.js';
import {
  renderEarthingSystemSvg,
  renderLaserHeightsSvg,
  renderFundingCompareSvg
} from '../src/edu/eduDiagrams.js';
import {
  ASSETS_MANIFEST,
  FINISH_PRESETS,
  BOARD_FINISH_PRESETS,
  getModelecTextureUrl
} from '../src/config/assetsManifest.js';

test('wireHopOvers injects semicircular bridges at planar crossings and strips cleanly', () => {
  const entries = [
    {
      id: 'w1',
      waypoints: [
        [-11.5, 0, -40],
        [-11.5, 0, 40]
      ]
    },
    {
      id: 'w2',
      waypoints: [
        [-11.5, -40, 0],
        [-11.5, 40, 0]
      ]
    }
  ];

  injectSemicircularHopOvers(entries);
  assert.equal(entries[0].waypoints.some(isArcWaypoint), false);
  const arcs = entries[1].waypoints.filter(isArcWaypoint);
  assert.ok(arcs.length >= 7, `expected smooth arc samples, got ${arcs.length}`);
  assert.ok(arcs.every((p) => p[0] >= -11.5), 'hop-over bridge must never dip behind board plane');
  assert.ok(Math.max(...arcs.map((p) => p[0])) >= -11.5 + 6.7, 'hop-over peak must lift forward in +X');

  const stripped = stripHopOverArcs(entries[1].waypoints);
  assert.equal(stripped.length, 2);
  assert.deepEqual(stripped[0], [-11.5, -40, 0]);
  assert.deepEqual(stripped[1], [-11.5, 40, 0]);
});

test('evaluateRcdBreaker detects earth leakage on 4P RCD via extraPhaseBranchIds', () => {
  const mkRcd = () => ({
    id: 'rcd_4p',
    kind: 'RCD' as const,
    rcdType: 'AC' as const,
    ratedCurrentIn: 40 as const,
    sensitivityMa: 30 as const,
    state: 'CLOSED' as const,
    tripReason: 'NONE' as const,
    phaseBranchId: 'br_l1',
    extraPhaseBranchIds: ['br_l2', 'br_l3'],
    neutralBranchId: 'br_n',
    measuredResidualCurrentMa: 0,
    tripDelayTimerSec: 0
  });

  // Balanced 3-phase vector sum == 0 -> stays closed
  const rcdBalanced = mkRcd();
  evaluateRcdBreaker(
    rcdBalanced,
    {
      branches: {
        br_l1: { current: 10 },
        br_l2: { current: -5 },
        br_l3: { current: -5 },
        br_n: { current: 0 }
      }
    } as any,
    0.02
  );
  assert.equal(rcdBalanced.state, 'CLOSED');
  assert.ok(rcdBalanced.measuredResidualCurrentMa < 1e-3);

  // 50mA earth fault on L1 -> trips within <= 0.02s
  const rcdFault = mkRcd();
  evaluateRcdBreaker(
    rcdFault,
    {
      branches: {
        br_l1: { current: 10.05 },
        br_l2: { current: -5 },
        br_l3: { current: -5 },
        br_n: { current: 0 }
      }
    } as any,
    0.02
  );
  assert.equal(rcdFault.state, 'TRIPPED');
  assert.equal(rcdFault.tripReason, 'RCD_EARTH_LEAKAGE');
});

test('All guided TPs (TP 01 .. TP 06) solve with 0 compliance findings and non-overlapping routing', () => {
  const eng = new FreeWorkshopEngine();
  for (const tp of Object.values(TP_PRESETS)) {
    eng.loadPreset(tp, true);
    const telem = eng.getTelemetry();
    const findings = telem?.complianceFindings ?? [];
    const guided = verifyGuidedTp(tp.id, eng, findings);
    assert.equal(findings.length, 0, `${tp.code} had findings: ${JSON.stringify(findings)}`);
    assert.equal(guided.passed, true, `${tp.code} guided verification failed: ${guided.detailAr}`);
  }
});

test('TP 03 Va-et-Vient toggles lamp cleanly and keeps JBox inner shelves >= 9mm clear above bottom rim', () => {
  const eng = new FreeWorkshopEngine();
  eng.loadPreset(TP_PRESETS[3], true);

  const lit0 = (eng.getTelemetry()?.lampLitRatio?.lamp1 ?? 0) > 0.5;
  eng.toggleComponentControl('vv1');
  const lit1 = (eng.getTelemetry()?.lampLitRatio?.lamp1 ?? 0) > 0.5;
  assert.notEqual(lit1, lit0, 'toggling vv1 must invert lamp state');

  eng.toggleComponentControl('vv2');
  const lit2 = (eng.getTelemetry()?.lampLitRatio?.lamp1 ?? 0) > 0.5;
  assert.equal(lit2, lit0, 'toggling vv2 must restore initial lamp state');

  // Verify zero horizontal wire inside jb1 drops closer than 9mm to inner wall (jbY=-8 -> bottom rim=-64 -> inner wall=-60.5 -> threshold=-51.5)
  for (const w of eng.getWires()) {
    if (!w.fromTerminalId.startsWith('jb1__') && !w.toTerminalId.startsWith('jb1__')) continue;
    const pts = w.orthoWaypoints || w.waypoints;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const isHoriz = Math.abs(a[1] - b[1]) < 0.5 && Math.abs(a[2] - b[2]) > 3.5;
      if (isHoriz && a[1] > -64 && a[1] < 20) {
        assert.ok(a[1] >= -51.6, `TP03 wire ${w.id} horizontal segment at Y=${a[1]} too close to jb1 bottom rim`);
      }
    }
  }
});

test('Workshop Engine preserves 2A MCB rating, compiles mcb_3p as 3P, and syncs wireRadius table', () => {
  for (const opt of WIRE_DIAMETER_OPTIONS) {
    assert.equal(getWireRadiusMm(opt.mm2), opt.radius3D);
  }

  const eng = new FreeWorkshopEngine();
  eng.setSupplyMode('three_400v');
  const m2a = eng.addComponent('mcb_1pn', 4);
  m2a.ratingA = 2;
  const m3p = eng.addComponent('mcb_3p', 6);
  eng.refreshTerminalsAndSim();

  const model = eng.compileCircuitModel('re');
  assert.equal(model.mcbs[m2a.id].ratedCurrentIn, 2);
  assert.equal(model.mcbs[m3p.id].poles, '3P');
});

test('Device Registry is complete and consistent across all 30 catalog entries', () => {
  assert.equal(WORKSHOP_CATALOG.length, 30);
  for (const item of WORKSHOP_CATALOG) {
    const spec = getDeviceSpec(item.kind);
    assert.ok(spec, `missing spec for ${item.kind}`);
    assert.ok(spec.halfExtents && spec.halfExtents.hx > 0 && spec.halfExtents.hy > 0 && spec.halfExtents.hz > 0);
    assert.ok(Array.isArray(spec.terminals) && spec.terminals.length >= 2, `${item.kind} must define terminals`);
    assert.equal(typeof spec.mountX, 'number', `${item.kind} missing mountX`);
  }
});

test('Parametric Board Layout, dynamic 1~/3~ mains supply, and Box3 zone framing behave consistently', () => {
  assert.equal(BOARD_LAYOUT.board.widthMm, 460);
  assert.equal(BOARD_LAYOUT.board.heightMm, 680);

  const custom = createBoardLayoutProfile({ boardWidthMm: 520, dinRailY: 220 });
  assert.equal(custom.board.minZ, -270);
  assert.equal(custom.board.maxZ, 250);
  assert.equal(custom.rails.dinTopBotSplitY, 210);
  assert.equal(custom.rails.busbarAnchorY, 262);

  const singleSpec = getMainsSupplySpec('single_230v');
  assert.equal(singleSpec.is3P, false);
  assert.deepEqual(singleSpec.feeds.map((f) => f.key), ['N', 'L', 'PE']);

  const threeSpec = getMainsSupplySpec('three_400v');
  assert.equal(threeSpec.is3P, true);
  assert.deepEqual(threeSpec.feeds.map((f) => f.key), ['N', 'L1', 'L2', 'L3', 'PE']);

  const eng = new FreeWorkshopEngine();
  eng.loadPreset(TP_PRESETS[3], true);
  const comps = eng.getComponents();
  const dinBox = computeZoneFocusBox('din', comps, getComponentWorldPos, getDeviceSpec, false, BOARD_LAYOUT);
  const fieldBox = computeZoneFocusBox('field', comps, getComponentWorldPos, getDeviceSpec, false, BOARD_LAYOUT);
  const allBox = computeZoneFocusBox('all', comps, getComponentWorldPos, getDeviceSpec, false, BOARD_LAYOUT);

  assert.ok(dinBox.target[1] > fieldBox.target[1], 'DIN zone focus center Y must sit above field zone focus center Y');
  assert.ok(allBox.needH > dinBox.needH && allBox.needH > fieldBox.needH, 'Full board framing must span taller than single zone');

  const unpaddedCam = computeSafeViewportCamera(allBox, { viewportW: 1280, viewportH: 800, aspect: 1.6, topPx: 0, bottomPx: 0 });
  const hudCam = computeSafeViewportCamera(allBox, { viewportW: 1280, viewportH: 800, aspect: 1.6, topPx: 58, bottomPx: 162 });
  assert.ok(hudCam.dist > unpaddedCam.dist, 'HUD safe insets must pull camera back so board fits clear band');
  assert.ok(hudCam.target[1] < unpaddedCam.target[1], 'Taller bottom dock must shift camera target down so board lifts above dock');

  const engInd = new FreeWorkshopEngine('three_400v');
  engInd.loadPreset(TP_PRESETS[101], true);
  const indBox = computeZoneFocusBox('all', engInd.getComponents(), getComponentWorldPos, getDeviceSpec, false, BOARD_LAYOUT);
  assert.ok(indBox.needH >= 800 && indBox.target[1] > -20, 'Industrial framing box must keep motor + top enclosure balanced');
});

test('Lab Circuit Registry & Read-Only Dynamic Adapter cover all curriculum TPs cleanly', () => {
  assert.ok(LAB_COMMON_PROBES.length >= 5);
  for (const id of [1, 2, 3]) {
    const cfg = getLabCircuitConfig(id);
    assert.equal(cfg.id, id);
    const circuit = cfg.createCircuit();
    assert.ok(circuit && circuit.nodes && circuit.branches);
    assert.ok(Array.isArray(cfg.probes) && cfg.probes.length >= 4);
    assert.ok(cfg.getFocusFraming('all', false).needH > cfg.getFocusFraming('panel', false).needH);
  }
  assert.equal(Object.keys(LAB_CIRCUIT_REGISTRY).length, 3);

  for (const sec of CURRICULUM_SECTIONS) {
    const session = createLabReadOnlySession(sec.id);
    assert.equal(session.isReadOnly, true);
    const probes = session.getProbes();
    assert.ok(probes.length >= 8, `${sec.tpCode} read-only probes should auto-derive from mounted terminals`);
    const routedWires = session.routeAllDynamicWires();
    assert.ok(Array.isArray(routedWires) && routedWires.length >= 6);
    for (const w of routedWires) {
      assert.ok(Array.isArray(w.waypoints) && w.waypoints.length >= 2, `${sec.tpCode} wire ${w.id} routed`);
    }
    const srcL = probes.find((p) => p.terminalId.includes('L_OUT') || p.terminalId.includes('L_IN'));
    const srcN = probes.find((p) => p.terminalId.includes('N_OUT') || p.terminalId.includes('N_IN'));
    if (srcL && srcN) {
      const m = session.measureProbePair(srcL, srcN);
      assert.ok(Number.isFinite(m.voltageDiff), `${sec.tpCode} probe diff must be finite`);
    }
  }
});

test('Electrical Standards, Bilingual i18n, and Flexible Curriculum Manifest behave cleanly', () => {
  try {
    assert.equal(getActiveStandard().code, 'NF_C_15_100');
    assert.equal(getConductorAmpacity(2.5), 20);
    assert.equal(getCurveMagneticMultiplier('C'), 7.5);
    assert.equal(classifyTemperatureByStandard(130), 'INSULATION_MELT');
    assert.equal(classifyTemperatureByStandard(205), 'FIRE_HAZARD');

    setActiveStandard('IEC_60364');
    assert.equal(getActiveStandard().code, 'IEC_60364');
    assert.equal(getConductorAmpacity(2.5), 21);

    assert.equal(getCurrentLanguage(), 'ar');
    assert.ok(t('status.lit').includes('مضيئة'));
    assert.equal(toggleLanguage(), 'fr');
    assert.ok(t('compliance.blue_phase_msg', { std: 'NF C 15-100' }).includes('neutre N'));

    assert.equal(getCurriculumCount(), CURRICULUM_MANIFEST.length);
    assert.ok(getCurriculumExercise(6)?.tpCode === 'TP 06');

    // Verify dynamic anyOf equivalent-terminal rule matching in verifyGuidedTp
    const eng = new FreeWorkshopEngine();
    eng.loadPreset(TP_PRESETS[1], true);
    const origReqs = TP_PRESETS[1].requiredTerminals;
    TP_PRESETS[1].requiredTerminals = [
      { anyOf: ['mcb1__L_IN', 'nonexistent__alt'], hint: 'Equivalent terminal test' }
    ];
    try {
      const check = verifyGuidedTp(1, eng, []);
      assert.equal(check.passed, true);
    } finally {
      TP_PRESETS[1].requiredTerminals = origReqs;
    }
  } finally {
    setActiveStandard('NF_C_15_100');
    setCurrentLanguage('ar');
  }
});

test('Centralized Assets Manifest exposes all CAD paths, Modelec presets, and atlas map cleanly', () => {
  assert.ok(ASSETS_MANIFEST.breakerGeometryUrl.endsWith('.js'));
  assert.equal(Object.keys(ASSETS_MANIFEST.models).length, 3);
  assert.equal(ASSETS_MANIFEST.textures.modelecFiles.length, 6);
  assert.equal(ASSETS_MANIFEST.atlas.size, 1024);
  assert.ok(ASSETS_MANIFEST.atlas.rects.rcd_upper && ASSETS_MANIFEST.atlas.rects.mc_upper);
  assert.equal(FINISH_PRESETS.length, 5);
  assert.equal(BOARD_FINISH_PRESETS.length, 4);
  assert.ok(getModelecTextureUrl('Modelec Matt White.jpg').includes('Modelec%20Matt%20White.jpg'));
});

test('Drivia CAD obstacle collision detector catches wall/lug penetrations while mains supply feeds clear cleanly', () => {
  const driviaObstacles = getDriviaStaticAABBs();

  // Verify passive 1~ and 3~ mains feeds clear Drivia lugs cleanly
  for (const mode of ['single_230v', 'three_400v']) {
    const eng = new FreeWorkshopEngine(mode);
    const mainsSpec = getMainsSupplySpec(mode);
    const comps = eng.getComponents();
    const terms = eng.getTerminals();
    const rcd = comps.find((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
    const pe = comps.find((c) => c.kind === 'busbar_pe');
    const allObs = buildComponentAABBs(comps, true);

    const feedTracks = [];
    for (const feed of mainsSpec.feeds) {
      const targetComp = feed.isEarth ? pe : rcd;
      const targetTerm = terms.find((t) => t.componentId === targetComp.id && t.portKey === feed.portKey);
      const wp = eng.getTerminalWorldPos(targetTerm);
      const startX = mainsSpec.blockPos[0] + feed.dx;
      const startZ = mainsSpec.blockPos[2] + feed.dz;
      const pts = feed.isEarth
        ? [[startX, mainsSpec.entryY, startZ], [wp[0], mainsSpec.entryY, startZ], [wp[0], feed.bendY, startZ], [wp[0], feed.bendY, wp[2]], wp]
        : [[startX, mainsSpec.entryY, startZ], [startX, feed.bendY, startZ], [startX, feed.bendY, wp[2]], [wp[0], feed.bendY, wp[2]], wp];
      feedTracks.push({
        id: `feed_${mode}_${feed.key}`,
        wireTag: feed.key,
        ignoreObstacleIds: [targetComp.id],
        samples: pts.map((p) => ({ x: p[0], y: p[1], z: p[2] }))
      });
    }
    const hits = detectWireObstacleCollisions(feedTracks, allObs, { endpointExemptSegments: 2 });
    assert.equal(hits.length, 0, `${mode} mains feed collided: ${JSON.stringify(hits)}`);
  }

  // Verify legacy bug coordinate (X=18, Y=319->268, Z=+127) IS detected inside drivia_lug_top_left
  const badHits = detectWireObstacleCollisions(
    [
      {
        id: 'legacy_neutral',
        wireTag: 'N',
        samples: [
          { x: 18, y: 319, z: 127 },
          { x: 18, y: 268, z: 127 }
        ]
      }
    ],
    driviaObstacles
  );
  assert.ok(badHits.length >= 1 && badHits[0].obstacleId === 'drivia_lug_top_left');
});

test('User can interactively wire Mains Supply directly to MCB/3P/Loads and engine validates protection & penetration', () => {
  // 1) Interactive 230V 1~ wiring: remove RCD, wire mains__L & mains__N directly into mcb_1pn -> switch_simple -> lamp_e27
  const eng = new FreeWorkshopEngine('single_230v');
  eng.removeComponent('rcd_main');
  const mcb = eng.addComponent('mcb_1pn', 3);
  const sw = eng.addComponent('switch_simple', 2);
  const lamp = eng.addComponent('lamp_e27', 0);

  assert.ok(eng.addWire('mains__L', `${mcb.id}__L_IN`, 'RED', 2.5, 'L'));
  assert.ok(eng.addWire('mains__N', `${mcb.id}__N_IN`, 'BLUE', 2.5, 'N'));
  assert.ok(eng.addWire(`${mcb.id}__L_OUT`, `${sw.id}__L`, 'RED', 1.5, 'L'));
  assert.ok(eng.addWire(`${sw.id}__OUT1`, `${lamp.id}__L`, 'ORANGE', 1.5, 'SWITCHED_RETURN'));
  assert.ok(eng.addWire(`${mcb.id}__N_OUT`, `${lamp.id}__N`, 'BLUE', 1.5, 'N'));

  eng.toggleComponentControl(mcb.id);
  eng.toggleComponentControl(sw.id);
  const telem = eng.getTelemetry();
  assert.ok((telem.lampLitRatio[lamp.id] ?? 0) > 0.9, 'Lamp fed from mains -> MCB -> Switch must light cleanly');
  assert.equal(
    telem.complianceFindings.filter((f) => f.ruleId === 'wire_obstacle_penetration' || f.ruleId === 'unprotected_direct_mains').length,
    0
  );

  // 2) Intentional obstacle penetration on a manual wire must be flagged by complianceEngine
  const badWire = eng.getWires()[0];
  eng.updateWire(badWire.id, {
    manualWaypoints: [
      [28, 319, 66],
      [18, 300, 127],
      [44.5, 239.5, 53]
    ]
  });
  const penFindings = eng.getTelemetry().complianceFindings.filter((f) => f.ruleId === 'wire_obstacle_penetration');
  assert.ok(penFindings.length >= 1, 'Manual wire cutting through Drivia lug must emit wire_obstacle_penetration');

  // 3) Unprotected direct mains -> lamp without breaker triggers unprotected_direct_mains
  const engUnsafe = new FreeWorkshopEngine('single_230v');
  engUnsafe.removeComponent('rcd_main');
  const unsafeLamp = engUnsafe.addComponent('lamp_e27', 1);
  engUnsafe.addWire('mains__L', `${unsafeLamp.id}__L`, 'RED', 1.5, 'L');
  engUnsafe.addWire('mains__N', `${unsafeLamp.id}__N`, 'BLUE', 1.5, 'N');
  const unprotFindings = engUnsafe.getTelemetry().complianceFindings.filter((f) => f.ruleId === 'unprotected_direct_mains');
  assert.ok(unprotFindings.length >= 1, 'Direct mains->lamp without breaker must emit unprotected_direct_mains error');

  // 4) Interactive 400V 3~ mains wiring -> mcb_3p & PE busbar
  const eng3P = new FreeWorkshopEngine('three_400v');
  eng3P.removeComponent('rcd_main');
  const mcb3p = eng3P.addComponent('mcb_3p', 3);
  assert.ok(eng3P.addWire('mains__L1', `${mcb3p.id}__L1_IN`, 'RED', 4, 'L'));
  assert.ok(eng3P.addWire('mains__L2', `${mcb3p.id}__L2_IN`, 'BROWN', 4, 'L'));
  assert.ok(eng3P.addWire('mains__L3', `${mcb3p.id}__L3_IN`, 'BLACK', 4, 'L'));
  assert.ok(eng3P.addWire('mains__PE', 'busbar_pe__PE_1', 'GREEN_YELLOW', 4, 'PE'));
  const t3 = eng3P.getTelemetry();
  assert.equal(t3.complianceFindings.filter((f) => f.ruleId === 'wire_obstacle_penetration').length, 0);
});

test('RoverKit-ported upgrades: EN/FR/AR i18n, SLERP inextensible wire morph, and negative-det static merge', () => {
  try {
    setCurrentLanguage('ar');
    assert.equal(cycleLanguage(), 'fr');
    assert.equal(cycleLanguage(), 'en');
    assert.ok(t('ui.explode').includes('Explode'));
    assert.equal(cycleLanguage(), 'ar');
  } finally {
    setCurrentLanguage('ar');
  }

  // Test SLERP wire morph creates valid non-NaN vertices at p=0, 0.5, 1.0
  const samples = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 40, 0),
    new THREE.Vector3(0, 40, 60),
    new THREE.Vector3(-4, 0, 60)
  ];
  const morph = createSlerpWireMorph(samples, 1.25, 6);
  assert.ok(morph && morph.geo);
  for (const p of [0, 0.5, 1]) {
    morph.update(p);
    const pos = morph.geo.getAttribute('position').array;
    assert.ok(pos.length > 0 && Number.isFinite(pos[0]) && Number.isFinite(pos[pos.length - 1]));
  }
  morph.dispose();

  // Test negative-determinant mirrored geometry merge does not drop mirrored mesh
  const mat = new THREE.MeshBasicMaterial();
  const box = new THREE.BoxGeometry(10, 10, 10);
  const m1 = new THREE.Mesh(box, mat);
  const m2 = new THREE.Mesh(box, mat);
  m2.scale.set(-1, 1, 1); // negative determinant reflection
  m1.updateMatrixWorld(true);
  m2.updateMatrixWorld(true);
  const res = mergeGroupGeometriesWithMirror([m1, m2], new THREE.Matrix4());
  assert.ok(res && res.mergedMeshes.length === 2, 'Mirrored negative-determinant mesh must be merged cleanly');
  res.merged.dispose();
  box.dispose();
  mat.dispose();
});

test('Internal MCB & RCD mechanisms build tagged cutaway meshes and animate live with fault states', () => {
  const mcbInt = buildMcbInternalMechanism({ includeNeutralPole: true });
  let mcbMeshCount = 0;
  mcbInt.group.traverse((o) => {
    if (o.isMesh) {
      mcbMeshCount++;
      assert.equal(o.userData.isInternalMechanism, true);
    }
  });
  assert.ok(mcbMeshCount >= 20, 'MCB internal cutaway must include coil, bimetal, contacts, and arc chute plates');
  mcbInt.update({ isClosed: true, tripped: false, currentA: 0.43, thermalRatio: 0.1, dt: 0.016 });
  mcbInt.update({ isClosed: false, tripped: true, currentA: 120, thermalRatio: 0.95, shortCircuit: true, dt: 0.016 });

  const rcdInt = buildRcdInternalMechanism({ depthZ: 36 });
  let rcdMeshCount = 0;
  rcdInt.group.traverse((o) => {
    if (o.isMesh) {
      rcdMeshCount++;
      assert.equal(o.userData.isInternalMechanism, true);
    }
  });
  assert.ok(rcdMeshCount >= 20, 'RCD internal cutaway must include toroid, L/N/sense coils, relay, and 3k9 test circuit');
  rcdInt.update({ isClosed: true, tripped: false, residualMa: 0, testPressed: false, dt: 0.016 });
  rcdInt.update({ isClosed: false, tripped: true, residualMa: 46, testPressed: true, dt: 0.016 });
});

test('Upgraded Edu engineering calculators and vector SVG diagrams compute accurately', () => {
  // TT Earthing coordination: 35 Ohm * 30mA = 1.05V <= 50V (safe), 100 Ohm * 300mA = 30V <= 25V (unsafe in wet zone)
  const safeTT = computeEarthingCoordination({ rEarth: 35, iDeltaMa: 30, uLimit: 50 });
  assert.equal(safeTT.safe, true);
  assert.equal(safeTT.uc, 1.05);
  const unsafeBath = computeEarthingCoordination({ rEarth: 100, iDeltaMa: 300, uLimit: 25 });
  assert.equal(unsafeBath.safe, false);

  // Voltage drop check (2.5mm2 @ 16A over 25m = 7.2V = 3.13% -> ok for 5% power sockets, warns for 3% lighting & recommends 4mm2)
  const vd = computeVoltageDrop({ currentA: 16, lengthM: 25, sectionMm2: 2.5 });
  assert.equal(vd.okPower, true);
  assert.equal(vd.okLighting, false);
  assert.equal(vd.recSection, 4);
  const vdShort = computeVoltageDrop({ currentA: 16, lengthM: 15, sectionMm2: 2.5 });
  assert.equal(vdShort.okLighting, true);

  // Wall chasing & mortar mix
  const ch = computeChasingAndMix({ pipeDiaMm: 20, pipeCount: 2, lengthM: 3, wetRoom: true });
  assert.ok(ch.widthMm > 40 && ch.depthMm === 30 && ch.mixSummary.includes('1:3'));

  // Devis estimator + ANAE 0.5% IFU tax
  const dv = computeDevisEstimate({ simplePts: 4, vvPts: 1, socketsPts: 6, panelModules: 1 });
  assert.equal(dv.ifuTax, Math.round(dv.subtotal * 0.005));
  assert.equal(dv.netGain, dv.subtotal - dv.ifuTax);

  // SVG vector diagrams render clean <svg> markup
  assert.ok(renderEarthingSystemSvg({ rEarth: 35, iDeltaMa: 30 }).includes('<svg'));
  assert.ok(renderLaserHeightsSvg('kitchen').includes('LASER 360'));
  assert.ok(renderFundingCompareSvg().includes('NESDA'));
});

test('Workshop & Lab MCB/RCD levers fall forward-down (-PI/2) when OFF/tripped and never swing backward (+PI/2)', () => {
  const wsBuilderSrc = fs.readFileSync(path.resolve('src/workshop/workshopSceneBuilder.js'), 'utf8');
  const appCtrlSrc = fs.readFileSync(path.resolve('src/ui/appController.js'), 'utf8');

  assert.ok(wsBuilderSrc.includes('const BREAKER_LEVER_OFF_ROT_Z = -Math.PI / 2;'));
  assert.equal(/:\s*Math\.PI \/ 2/.test(wsBuilderSrc), false, 'Workshop breaker levers must never use +Math.PI/2');
  assert.ok(wsBuilderSrc.includes('leverPivot.rotation.z = comp.isClosed && !comp.tripped ? 0 : BREAKER_LEVER_OFF_ROT_Z;'));
  assert.ok(wsBuilderSrc.includes('leverGroup.rotation.z = comp.isClosed && !comp.tripped ? 0 : BREAKER_LEVER_OFF_ROT_Z;'));
  assert.ok(wsBuilderSrc.includes('const targetRot = comp.isClosed && !comp.tripped ? 0 : BREAKER_LEVER_OFF_ROT_Z;'));
  assert.ok(wsBuilderSrc.includes('subLevers[1].add(tieBar);'));
  assert.ok(wsBuilderSrc.includes('addLeverStateDecals('));

  assert.ok(appCtrlSrc.includes('targetRcdAngle = rcdOn ? 0 : -Math.PI / 2;'));
  assert.ok(appCtrlSrc.includes('targetAngle = isOn ? 0 : -Math.PI / 2;'));
});

test('Electromechanical Télérupteur builds tagged ratchet/cam internals and manual front lever', () => {
  const tlInt = buildTelerupteurInternalMechanism();
  let tlMeshCount = 0;
  tlInt.group.traverse((o) => {
    if (o.isMesh) {
      tlMeshCount++;
      assert.equal(o.userData.isInternalMechanism, true);
    }
  });
  assert.ok(tlMeshCount >= 22, 'Télérupteur internal cutaway must include solenoid turns, 8-tooth ratchet, 4-lobe cam, follower, and contacts');
  tlInt.update({ isClosed: false, coilEnergized: false, loadCurrentA: 0, dt: 0.016 });
  tlInt.update({ isClosed: true, coilEnergized: true, loadCurrentA: 0.43, dt: 0.016 });

  const wsBuilderSrc = fs.readFileSync(path.resolve('src/workshop/workshopSceneBuilder.js'), 'utf8');
  assert.ok(wsBuilderSrc.includes('buildTelerupteurInternalMechanism'));
  assert.ok(wsBuilderSrc.includes('tlLeverPivot.rotation.z = comp.isClosed ? 0 : BREAKER_LEVER_OFF_ROT_Z;'));
  assert.ok(wsBuilderSrc.includes('telerupteurCoilEnergized'));
});

test('Industrial Cabinet IP65: DOL, 1-0-2 Forward/Reverse, AUTO/MAN delay, LRD trip, and 3D internals work end-to-end', () => {
  const indCab = getIndustrialCabinetSpec();
  assert.ok(indCab.widthMm > 460 && indCab.heightMm >= 590 && indCab.depthMm >= 110);
  assert.equal(getAllTpPresets('domestic').length, 6);
  assert.equal(getAllTpPresets('industrial').length, 3);
  assert.ok(getDeviceSpec('pilot_orange'));
  assert.ok(getDeviceSpec('selector_2pos'));
  assert.ok(getDeviceSpec('selector_3pos'));

  // 1. Industrial X-Ray cutaway factories
  for (const factory of [buildContactorInternalMechanism, buildThermalRelayInternalMechanism, buildMotorInternalMechanism]) {
    const inst = factory();
    let count = 0;
    inst.group.traverse((o) => {
      if (o.isMesh) {
        count++;
        assert.equal(o.userData.isInternalMechanism, true);
      }
    });
    assert.ok(count >= 6);
    inst.update({ isClosed: true, thermalRatio: 0.7, tripped: false, direction: 'forward', dt: 0.02 });
  }

  // 2. IND 01: Direct-On-Line (DOL) + Green/Orange/Red Pilots + LRD Trip
  const eng = new FreeWorkshopEngine('three_400v');
  eng.loadPreset(TP_PRESETS[101], true);
  let tel = eng.step(0.02);
  assert.equal(tel.complianceFindings.length, 0);
  assert.ok((tel.lampLitRatio.pl_r ?? 0) > 0.7, 'Red pilot must indicate motor stopped when KM1 is open');

  eng.toggleComponentControl('s1');
  tel = eng.step(0.02);
  assert.equal(tel.contactorEnergized.km1, true, 'KM1 must latch via self-hold 13-14');
  assert.equal(tel.motorDirection.mot1, 'forward');
  assert.ok((tel.lampLitRatio.pl_g ?? 0) > 0.7, 'Green pilot must light when motor runs');

  eng.toggleComponentControl('lrd1');
  tel = eng.step(0.02);
  assert.equal(tel.contactorEnergized.km1, false, 'LRD 95-96 trip must drop KM1 coil');
  assert.equal(tel.motorDirection.mot1, 'stopped');
  assert.ok((tel.lampLitRatio.pl_o ?? 0) > 0.7, 'Orange pilot must light via LRD 97-98 on thermal trip');

  // 3. IND 02: 3-Pos Selector 1-0-2 Forward / Reverse + NC Interlock
  eng.loadPreset(TP_PRESETS[102], true);
  eng.toggleComponentControl('sel3'); // 0 -> -1 (Pos 1 Forward)
  tel = eng.step(0.02);
  assert.equal(tel.contactorEnergized.km1, true);
  assert.equal(tel.contactorEnergized.km2, false);
  assert.equal(tel.motorDirection.mot1, 'forward');
  assert.ok((tel.lampLitRatio.pl_g ?? 0) > 0.7);

  eng.toggleComponentControl('sel3'); // -1 -> 1 (Pos 2 Reverse)
  tel = eng.step(0.02);
  assert.equal(tel.contactorEnergized.km1, false);
  assert.equal(tel.contactorEnergized.km2, true);
  assert.equal(tel.motorDirection.mot1, 'reverse');
  assert.ok((tel.lampLitRatio.pl_r ?? 0) > 0.7);
  assert.equal(tel.complianceFindings.length, 0, 'Intentional KM1/KM2 reversal with 61-62 interlock must pass compliance');

  // 4. IND 03: 2-Pos Selector AUTO/MAN + ON-Delay Timer (55-56 orange -> 67-68 green after 3s)
  eng.loadPreset(TP_PRESETS[103], true);
  eng.toggleComponentControl('sel2');
  tel = eng.step(0.5);
  assert.equal(tel.contactorEnergized.km1, true);
  assert.ok((tel.lampLitRatio.pl_o ?? 0) > 0.7, 'Orange countdown pilot must light before 3s elapses');
  assert.ok((tel.lampLitRatio.pl_g ?? 0) < 0.2, 'Green steady pilot stays off before 3s delay completes');
  tel = eng.step(2.8);
  assert.ok((tel.lampLitRatio.pl_g ?? 0) > 0.7, 'Green pilot must light after 3s ON-Delay completes');
  assert.ok((tel.lampLitRatio.pl_o ?? 0) < 0.2, 'Orange countdown pilot must turn off after 3s completes');

  // 5. Door-mounted controls/pilots, external motor below workboard, no black ICTA conduit, and strict 0-collision wiring across IND 101-103
  for (const tpId of [101, 102, 103]) {
    const chk = new FreeWorkshopEngine('three_400v');
    chk.loadPreset(TP_PRESETS[tpId], true);
    const comps = chk.getComponents();
    const mot = comps.find((c) => c.kind === 'motor_3p');
    const plG = comps.find((c) => c.kind === 'pilot_green');
    const au1 = comps.find((c) => c.kind === 'emergency_stop');
    const motPos = getComponentWorldPos(mot, comps, 'industrial');
    const plGPos = getComponentWorldPos(plG, comps, 'industrial');
    const au1Pos = getComponentWorldPos(au1, comps, 'industrial');
    assert.ok(motPos[1] < BOARD_LAYOUT.board.minY, `IND ${tpId}: motor_3p must sit completely below workboard (${motPos[1]})`);
    assert.ok(plGPos[0] >= 60 && au1Pos[0] >= 60, `IND ${tpId}: pilot lights and controls must mount on front door fascia`);

    const obs = buildComponentAABBs(comps, false, 'industrial');
    const tracks = chk.getWires().map((w) => {
      assert.equal(w.useConduit, false, `IND ${tpId}: wire ${w.id} must not render black ICTA conduit sleeve`);
      const tF = chk.getTerminalById(w.fromTerminalId);
      const tT = chk.getTerminalById(w.toTerminalId);
      return {
        id: w.id,
        wireTag: `${w.fromTerminalId}->${w.toTerminalId}`,
        ignoreObstacleIds: [tF?.componentId, tT?.componentId].filter(Boolean),
        samples: stripHopOverArcs(w.waypoints || []).map((p) => ({ x: p[0], y: p[1], z: p[2] }))
      };
    });
    const hits = detectWireObstacleCollisions(tracks, obs, { endpointExemptSegments: 0, marginMm: 0.1 });
    assert.equal(hits.length, 0, `IND ${tpId} strict collision detected: ${JSON.stringify(hits)}`);
  }

  // 6. Opening hinged cabinet door (-1.85 rad) rotates door terminals/pilots outward cleanly and keeps circuit functional
  const doorEng = new FreeWorkshopEngine('three_400v');
  doorEng.loadPreset(TP_PRESETS[101], true);
  const closedS1Pos = getComponentWorldPos(doorEng.getComponents().find((c) => c.id === 's1'), doorEng.getComponents(), 'industrial', 0);
  doorEng.setDoorOpenAngle(-1.85);
  const openS1Pos = getComponentWorldPos(doorEng.getComponents().find((c) => c.id === 's1'), doorEng.getComponents(), 'industrial', -1.85);
  assert.ok(openS1Pos[0] > closedS1Pos[0] + 150 && openS1Pos[2] > closedS1Pos[2] + 150, 'Swung-open door must rotate controls outward left-front');
  assert.ok(doorEng.getWires().every((w) => Array.isArray(w.waypoints) && w.waypoints.length >= 2));
  doorEng.setDoorOpenAngle(0);
  assert.equal(verifyGuidedTp(101, doorEng, doorEng.getTelemetry().complianceFindings).passed, true);

  // 7. AU Emergency Stop press latches open, blocks S1 start while latched, and recovers cleanly once AU is released
  doorEng.toggleComponentControl('s1');
  assert.equal(doorEng.step(0.02).motorRunning.mot1, true);
  doorEng.toggleComponentControl('au1');
  assert.equal(doorEng.step(0.02).motorRunning.mot1, false, 'AU must stop motor immediately');
  doorEng.toggleComponentControl('s1');
  assert.equal(doorEng.step(0.02).motorRunning.mot1, false, 'S1 must stay blocked while AU is latched');
  doorEng.toggleComponentControl('au1'); // Release AU
  doorEng.toggleComponentControl('s1');
  assert.equal(doorEng.step(0.02).motorRunning.mot1, true, 'Motor must restart cleanly after releasing AU and pressing S1');
});

test('Multi-Wire Schematic Exporter generates valid IEC 60617 SVGs with all conductors across TP 01-06 & IND 01-03', () => {
  for (const preset of getAllTpPresets('all')) {
    const eng = new FreeWorkshopEngine(preset.supplyMode || 'single_230v');
    eng.loadPreset(preset, true);
    for (const theme of ['cad', 'blueprint']) {
      const out = renderMultifilarSchematicSvg({
        components: eng.getComponents(),
        wires: eng.getWires(),
        supplyMode: eng.getSupplyMode(),
        enclosureMode: eng.getEnclosureMode(),
        telemetry: eng.getTelemetry(),
        activeTpPreset: preset,
        theme,
        showLegend: true
      });
      assert.ok(out.svgString.startsWith('<svg') && out.svgString.endsWith('</svg>'));
      assert.ok(out.svgString.includes('direction:ltr'));
      assert.ok(out.svgString.includes('IEC 60617'));
      assert.ok(out.svgString.includes('صنعة 2'));
      assert.ok(out.svgString.includes(preset.code));
      if (preset.section === 'industrial') {
        assert.ok(out.svgString.includes('A4.2 4.2'), `${preset.code}: multi-wire crossings should draw clean semicircular hop-overs`);
      }
      const drawnWires = (out.svgString.match(/data-wire-id=/g) || []).length;
      assert.equal(drawnWires, out.stats.wireCount, `${preset.code} (${theme}): every conductor must render`);
      assert.equal(out.stats.compliant, true, `${preset.code} solved preset must carry compliant cartouche badge`);
    }
  }
});

test('Regression suite: 3-phase MNA open-pole isolation, L2 30mA phasor trip, ghost 115V removal, and PE multi-bar', () => {
  // 1. Open rcd_main in TP 01 leaves 0 downstream energized nodes (no 115V voltage divider ghost)
  const eng1 = new FreeWorkshopEngine('single_230v');
  eng1.loadPreset(TP_PRESETS[1], true);
  eng1.getComponents().find((c) => c.id === 'rcd_main')!.isClosed = false;
  eng1.rebuildSimEngine();
  const s1 = eng1.step(0.05);
  const leaked1 = s1.energizedNodes.filter((n) => !n.startsWith('supply_') && !n.includes('mains__') && !n.includes('rcd_main__L_IN'));
  assert.equal(leaked1.length, 0, 'Open rcd_main must yield 0 energized downstream nodes');

  // 2. Open rcd_4p in IND 01 cuts L1/L2/L3 completely even with KM1 latched
  const engInd = new FreeWorkshopEngine('three_400v');
  engInd.loadPreset(TP_PRESETS[101], true);
  engInd.getComponents().find((c) => c.id === 'rcd_main')!.isClosed = false;
  engInd.getComponents().find((c) => c.id === 'km1')!.isClosed = true;
  engInd.rebuildSimEngine();
  const sInd = engInd.step(0.05);
  const live4p = sInd.energizedNodes.filter((n) => n.includes('OUT') || n.startsWith('km1') || n.startsWith('mot1'));
  assert.equal(live4p.length, 0, 'Open rcd_4p must isolate L1, L2, and L3');
  assert.equal(sInd.motorRunning.mot1, false);

  // 3. ~45mA leakage on L2 phase (-120 deg) trips rcd_4p via RMS vector sum within < 0.04s
  const engLeak = new FreeWorkshopEngine('three_400v');
  engLeak.setEnclosureMode('industrial');
  engLeak.getComponents().find((c) => c.id === 'rcd_main')!.isClosed = true;
  engLeak.rebuildSimEngine();
  for (const se of [engLeak.simEngine, (engLeak as any).simEngineIm]) {
    const cir = se.getCircuit();
    cir.branches.fault_l2_pe = {
      id: 'fault_l2_pe',
      kind: 'FAULT_BRIDGE',
      faultType: 'EARTH_LEAKAGE',
      nodeA: 'rcd_main__L2_OUT',
      nodeB: 'busbar_pe__PE_1',
      effectiveResistance: 5111,
      current: 0,
      isActive: true,
      faultResistance: 5111
    };
  }
  engLeak.step(0.015);
  engLeak.step(0.015);
  assert.equal(engLeak.getComponents().find((c) => c.id === 'rcd_main')!.tripped, true, '45mA leakage on L2 must trip 4P RCD');

  // 4. LRD thermal trip drops KM1 while keeping 400V control power alive
  const engLrd = new FreeWorkshopEngine('three_400v');
  engLrd.loadPreset(TP_PRESETS[101], true);
  engLrd.toggleComponentControl('lrd1');
  const telLrd = engLrd.step(0.02);
  assert.equal(telLrd.isPowered, true, 'LRD trip must keep control voltage live for fault pilot light');
  assert.equal(telLrd.totalVoltageV, 400);

  // 5. Multiple busbar_pe bars keep independent internal copper bridge tags
  const engPe = new FreeWorkshopEngine('single_230v');
  const pe2 = engPe.addComponent('busbar_pe', 2);
  assert.ok(pe2);
  const b1 = engPe.getInternalBridgesForComponent(engPe.getComponents()[1]);
  const b2 = engPe.getInternalBridgesForComponent(pe2);
  assert.notEqual(b1[0].tag, b2[0].tag);

  // 6. motor_3p refuses phantom rotation on single_230v
  const eng230Mot = new FreeWorkshopEngine('single_230v');
  eng230Mot.setEnclosureMode('industrial');
  const mot = eng230Mot.addComponent('motor_3p', 0);
  assert.ok(mot);
  eng230Mot.addWire('rcd_main__L_OUT', `${mot.id}__V1`, 'RED');
  eng230Mot.addWire('rcd_main__N_OUT', `${mot.id}__W1`, 'BLUE');
  assert.equal(eng230Mot.step(0.02).motorRunning[mot.id], false);
});

test('Regression suite: Open industrial door (-1.85 rad) zero 3D collisions, compliance & Edu initial consistency', () => {
  // 1. Open door (-1.85 rad) keeps 0 strict obstacle collisions across IND 101..103
  for (const id of [101, 102, 103]) {
    const tp = TP_PRESETS[id];
    const eng = new FreeWorkshopEngine(tp.supplyMode);
    eng.loadPreset(tp, true);
    eng.setDoorOpenAngle(-1.85);
    const obstacles = buildComponentAABBs(eng.getComponents(), false, 'industrial', -1.85);
    const tracks = eng.getWires().map((w) => ({
      id: w.id,
      wireTag: w.id,
      ignoreObstacleIds: [
        eng.getTerminalById(w.fromTerminalId)?.componentId,
        eng.getTerminalById(w.toTerminalId)?.componentId
      ].filter(Boolean),
      samples: stripHopOverArcs(w.waypoints || []).map((p) => ({ x: p[0], y: p[1], z: p[2] }))
    }));
    const hits = detectWireObstacleCollisions(tracks, obstacles, { endpointExemptSegments: 2, marginMm: 0 });
    assert.equal(hits.length, 0, `${tp.code} open-door must have 0 collisions`);
  }

  // 2. TP 03 (11 hops) detects missing_jbox_splice & blue_on_phase catches A1 target
  const eng3 = new FreeWorkshopEngine('single_230v');
  eng3.loadPreset(TP_PRESETS[3], false);
  eng3.addWire('rcd_main__L_OUT', 'mcb1__L_IN', 'RED', 1.5);
  eng3.addWire('rcd_main__N_OUT', 'mcb1__N_IN', 'BLUE', 1.5);
  eng3.addWire('mcb1__L_OUT', 'vv1__COM', 'RED', 1.5);
  eng3.addWire('vv1__N1', 'vv2__N1', 'VIOLET', 1.5);
  eng3.addWire('vv1__N2', 'vv2__N2', 'VIOLET', 1.5);
  eng3.addWire('vv2__COM', 'lamp1__L', 'ORANGE', 1.5);
  eng3.addWire('mcb1__N_OUT', 'lamp1__N', 'BLUE', 1.5);
  const tel3 = eng3.step(0.02);
  assert.ok(tel3.complianceFindings.some((f) => f.ruleId === 'missing_jbox_splice'), 'TP 03 11-hop rule must detect missing JBox');

  const engCol = new FreeWorkshopEngine('single_230v');
  engCol.loadPreset(TP_PRESETS[6], false);
  engCol.addWire('mcb_light__L_OUT', 'tl1__A1', 'BLUE', 1.5);
  assert.ok(engCol.step(0.02).complianceFindings.some((f) => f.ruleId === 'blue_on_phase'), 'BLUE wire into A1 must be caught');

  // 3. Voltage drop widget initial HTML reflects >3% lighting warning + falsy 0 coercion + NaN sanitization
  const vdHtml = renderInteractiveWidget('voltage_drop_calc');
  assert.ok(vdHtml.includes('data-state="warn"'), 'voltage_drop_calc 3.13% must show warn state initially');
  assert.ok(vdHtml.includes('value="16"'), '16 mm2 option must exist in voltage_drop_calc');
  const vdZero = computeVoltageDrop({ currentA: 10, lengthM: 10, sectionMm2: 0 });
  assert.equal(vdZero.dU, 9);
  const devisSan = computeDevisEstimate({ simplePts: -3, vvPts: Number.NaN as any });
  assert.equal(devisSan.subtotal > 0 && Number.isFinite(devisSan.subtotal), true);

  // 4. Negative-determinant mirror batch preserves outward normal sign
  const root = new THREE.Group();
  const baseGeo = new THREE.BoxGeometry(10, 10, 10);
  const mat = new THREE.MeshBasicMaterial();
  const m1 = new THREE.Mesh(baseGeo, mat);
  const m2 = new THREE.Mesh(baseGeo, mat);
  m2.scale.set(-1, 1, 1);
  m2.position.set(20, 0, 0);
  root.add(m1, m2);
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const res = mergeGroupGeometriesWithMirror([m1, m2], invRoot);
  assert.ok(res && res.merged);
  const merged = res.merged;
  const pos = merged.getAttribute('position');
  const norm = merged.getAttribute('normal');
  // Check triangles on mirrored cube centered at x=20: normal and (pos - center) must have positive dot product
  let badNormals = 0;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    if (px > 12) {
      const dot = (px - 20) * norm.getX(i) + pos.getY(i) * norm.getY(i) + pos.getZ(i) * norm.getZ(i);
      if (dot < -1e-4) badNormals++;
    }
  }
  assert.equal(badNormals, 0, 'Mirrored negative-det geometry must preserve outward normals');
  merged.dispose();
  baseGeo.dispose();
  mat.dispose();
});

test('Workshop Undo/Redo snapshots restore wiring & components and Digital Voltmeter reads ~230V', () => {
  const eng = new FreeWorkshopEngine('single_230v');
  eng.loadPreset(TP_PRESETS[1], false);
  assert.equal(eng.canUndo(), false);
  assert.equal(eng.canRedo(), false);

  const initialCompCount = eng.components.length;
  const initialWireCount = eng.wires.length;

  eng.recordCheckpoint();
  eng.addWire('rcd_main__L_OUT', 'mcb1__L_IN', 'RED', 1.5);
  assert.equal(eng.canUndo(), true);
  assert.equal(eng.wires.length, initialWireCount + 1);

  eng.recordCheckpoint();
  eng.addComponent('lamp_e27', 'extra_lamp');
  assert.equal(eng.components.length, initialCompCount + 1);

  assert.equal(eng.undo(), true);
  assert.equal(eng.components.length, initialCompCount);
  assert.equal(eng.canRedo(), true);

  assert.equal(eng.redo(), true);
  assert.equal(eng.components.length, initialCompCount + 1);

  assert.equal(eng.undo(), true);
  assert.equal(eng.undo(), true);
  assert.equal(eng.wires.length, initialWireCount);

  const tel = eng.step(0.02);
  assert.ok(tel);
  const vDiff = eng.getTerminalVoltageDiffRms('rcd_main__L_OUT', 'rcd_main__N_OUT');
  assert.ok(vDiff >= 220 && vDiff <= 240, `Expected ~230V across rcd_main L/N out, got ${vDiff}`);
  const vSame = eng.getTerminalVoltageDiffRms('rcd_main__L_OUT', 'rcd_main__L_OUT');
  assert.ok(Math.abs(vSame) < 1e-3, `Expected ~0V on same node, got ${vSame}`);
});

test('Trilingual i18n parity, Edu polish, SVG exporter branding, and Parallel UI cleanup checks', () => {
  const arKeys = Object.keys(TRANSLATIONS.ar);
  for (const lang of SUPPORTED_LANGUAGES) {
    const langKeys = Object.keys(TRANSLATIONS[lang]);
    const missing = arKeys.filter((k) => !langKeys.includes(k));
    assert.deepEqual(missing, [], `Language "${lang}" missing keys: ${missing.join(', ')}`);
  }
  assert.ok(TRANSLATIONS.ar['status.ready_1p'].includes('\u2066230V 1~\u2069'), 'BiDi isolate missing on Arabic 230V token');

  // Edu polish checks
  assert.equal(getEduChecklistTotal(), 16);
  const earthWidgetHtml = renderInteractiveWidget('earthing_calc');
  assert.ok(earthWidgetHtml.includes('ew-label-row'), 'earthing_calc must use clean flexbox label row');
  assert.ok(!earthWidgetHtml.includes('):'), 'earthing_calc must not wrap punctuation after RTL unit pill');
  const quizHtml = renderInteractiveWidget('safety_quiz');
  assert.ok(quizHtml.includes('ewQuizResetBtn'), 'safety_quiz must render reset button');

  // Multifilar SVG exporter checks
  const eng = new FreeWorkshopEngine('single_230v');
  eng.loadPreset(TP_PRESETS[1], true);
  eng.step(0.02);
  const svgOut = renderMultifilarSchematicSvg({
    components: eng.getComponents(),
    wires: eng.getWires(),
    supplyMode: eng.getSupplyMode(),
    enclosureMode: eng.getEnclosureMode(),
    telemetry: eng.getTelemetry(),
    activeTpPreset: TP_PRESETS[1],
    showLegend: true
  });
  assert.ok(svgOut.svgString.includes('Sanaa 2 3D'), 'SVG title block must say Sanaa 2 3D');
  assert.ok(svgOut.svgString.includes('unicode-bidi="plaintext"'), 'SVG labels must carry explicit unicode-bidi');
  assert.equal(/text-anchor="end"[^>]*direction="rtl"/.test(svgOut.svgString), false, 'RTL SVG text must use text-anchor="start" so text does not spill rightwards');

  // Branding, offline fonts, manifest, and no user-scalable=no checks across entry points
  const rootDir = path.resolve(process.cwd());
  for (const htmlFile of ['index.html', 'viewer.html', 'parallel.html']) {
    const html = fs.readFileSync(path.join(rootDir, htmlFile), 'utf8');
    assert.equal(/user-scalable\s*=\s*no/i.test(html), false, `${htmlFile} must allow pinch zoom`);
    assert.equal(/fonts\.googleapis\.com/i.test(html), false, `${htmlFile} must not load Google Fonts CDN`);
    assert.ok(html.includes('manifest.webmanifest'), `${htmlFile} must link manifest.webmanifest`);
  }
  const idxHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.equal(/Disjoncteur 406771/i.test(idxHtml), false, 'index.html must not leak Disjoncteur 406771');
  assert.ok(
    idxHtml.includes('topMoreMenu') && idxHtml.includes('wsQuickStrip') && idxHtml.includes('wsFocusToggleBtn'),
    'index.html missing redesigned HUD hooks'
  );
  const wsCtrlSrc = fs.readFileSync(path.join(rootDir, 'src', 'workshop', 'workshopController.js'), 'utf8');
  assert.ok(
    wsCtrlSrc.includes("document.body.classList.add('workshop-active')") &&
      wsCtrlSrc.includes("document.body.classList.remove('workshop-active')"),
    'workshopController must apply and clean up body.workshop-active'
  );

  const parallelSrc = fs.readFileSync(path.join(rootDir, 'parallel-app', 'src', 'ParallelApp.jsx'), 'utf8');
  assert.equal(/>legrand<\/span>/.test(parallelSrc), false, 'ParallelApp header must replace legrand with Sanaa 2');
  assert.ok(parallelSrc.includes('مخطط دائرة التحكم بالمرحل النبضي'), 'ParallelApp drawer legend must handle telerupteur');

  const parallelBundle = fs.readFileSync(path.join(rootDir, 'src', 'parallel', 'parallel.bundle.js'), 'utf8');
  const decodedBundle = parallelBundle.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  assert.equal(decodedBundle.includes('legrand · الدوائر الكهربائية'), false, 'Compiled parallel bundle must not contain legacy header branding');
  assert.ok(decodedBundle.includes('مخطط دائرة التحكم بالمرحل النبضي'), 'Compiled parallel bundle must include telerupteur legend heading fix');
});
