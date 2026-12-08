import test from 'node:test';
import assert from 'node:assert/strict';

import { injectSemicircularHopOvers, stripHopOverArcs, isArcWaypoint } from '../src/core/engine/wireHopOvers.ts';
import { evaluateRcdBreaker } from '../src/core/engine/breakers.ts';
import { FreeWorkshopEngine } from '../src/workshop/workshopEngine.js';
import { TP_PRESETS, verifyGuidedTp } from '../src/workshop/tpPresets.js';
import { WIRE_DIAMETER_OPTIONS, WORKSHOP_CATALOG, getWireRadiusMm } from '../src/workshop/workshopTypes.js';
import { getDeviceSpec } from '../src/workshop/deviceRegistry.js';
import {
  BOARD_LAYOUT,
  createBoardLayoutProfile,
  getMainsSupplySpec,
  computeZoneFocusBox
} from '../src/workshop/boardLayout.js';
import { getComponentWorldPos } from '../src/workshop/workshopRouter.js';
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
  getCurrentLanguage,
  setCurrentLanguage,
  toggleLanguage
} from '../src/i18n/translations.js';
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

test('Device Registry is complete and consistent across all 27 catalog entries', () => {
  assert.equal(WORKSHOP_CATALOG.length, 27);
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
