import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createDemoLooseScrewCircuit,
  createSimpleLightingCircuit
} from '../src/core/circuits/simpleLightingCircuit.ts';
import { createDoubleLightingCircuit } from '../src/core/circuits/doubleLightingCircuit.ts';
import { createVaEtVientCircuit } from '../src/core/circuits/vaEtVientCircuit.ts';
import { ElectricalSimulationEngine } from '../src/core/engine/simulationEngine.ts';
import { detectWirePointCollisions, tracePointFlowAndFaults } from '../src/core/engine/pointTracer.ts';
import type { CircuitModel } from '../src/core/types/simulation.types.ts';

test('Rule 1 & Rule 2: loose screw terminal (tightness=0.2) raises R_contact and heats up to INSULATION_MELT', () => {
  const engine = new ElectricalSimulationEngine(createDemoLooseScrewCircuit());

  const initial = engine.step(0.01);
  assert.equal(initial.isConverged, true);

  const term0 = initial.circuit.terminals.term_heater_L;
  const expectedR = 0.01 + 5.0 * Math.pow(1 - 0.2, 3) * 1.0; // 2.57 Ohm
  assert.ok(Math.abs(term0.contactResistance - expectedR) < 1e-4);
  assert.ok(term0.voltageDrop > 15);
  assert.ok(term0.powerLossW > 120);

  // تشغيل 10 ثوانٍ (1000 خطوة × 10ms) لمراقبة التصاعد الحراري مع القاطع السليم 16A
  const heated = engine.runSteps(1000, 0.01);
  const termHot = heated.circuit.terminals.term_heater_L;
  assert.equal(heated.circuit.mcbs.mcb_16a.state, 'CLOSED');
  assert.ok(termHot.temperatureC >= 120, `expected >= 120C, got ${termHot.temperatureC}`);
  assert.ok(
    termHot.thermalStatus === 'INSULATION_MELT' || termHot.thermalStatus === 'FIRE_HAZARD',
    `expected melt/fire status, got ${termHot.thermalStatus}`
  );
  assert.ok(
    heated.activeEvents.some((e) => e.code === 'INSULATION_MELT' || e.code === 'FIRE_HAZARD')
  );
});

test('Tightened screw (tightness=1.0) keeps R_contact=0.01 Ohm and NORMAL thermal status', () => {
  const engine = new ElectricalSimulationEngine(createDemoLooseScrewCircuit());
  engine.setTerminalTightness('term_heater_L', 1.0);
  const snap = engine.runSteps(500, 0.01);
  const term = snap.circuit.terminals.term_heater_L;

  assert.ok(Math.abs(term.contactResistance - 0.01) < 1e-5);
  assert.ok(term.temperatureC < 35);
  assert.equal(term.thermalStatus, 'NORMAL');
});

test('Simple Allumage 3D twin: lamp lights at ~1.0 operatingRatio and turns off cleanly with switch or screw', () => {
  const engine = new ElectricalSimulationEngine(createSimpleLightingCircuit({ lampRatedPowerW: 100 }));
  const onSnap = engine.step(0.01);

  assert.equal(onSnap.isConverged, true);
  const lampOn = onSnap.circuit.branches.br_lamp;
  assert.equal(lampOn.kind, 'LOAD');
  if (lampOn.kind === 'LOAD') {
    assert.ok(lampOn.operatingRatio > 0.99 && lampOn.operatingRatio <= 1.01);
    assert.ok(lampOn.actualPowerW > 99);
  }
  assert.ok(onSnap.circuit.rcds.rcd_main.measuredResidualCurrentMa < 0.1);

  // إطفاء قاطعة الإنارة
  engine.setSwitchClosed('sw_wall', false);
  const offSnap = engine.step(0.01);
  const lampOff = offSnap.circuit.branches.br_lamp;
  if (lampOff.kind === 'LOAD') {
    assert.ok(lampOff.actualPowerW < 1e-4);
    assert.ok(lampOff.operatingRatio < 1e-5);
  }

  // إعادة التشغيل ثم فك برغي القاطع bTop كلياً + تلامس متقطع يقطع الدارة
  engine.setSwitchClosed('sw_wall', true);
  engine.setTerminalTightness('bTop', 0.0, true);
  const brokenSnap = engine.step(0.01);
  const lampAfterLoose = brokenSnap.circuit.branches.br_lamp;
  assert.ok(brokenSnap.circuit.terminals.bTop.contactResistance >= 5.0);
  if (lampAfterLoose.kind === 'LOAD') {
    assert.ok(lampAfterLoose.operatingRatio < 1.0);
  }
});

test('MCB Curve C trips instantaneously on magnetic short-circuit fault bridge', () => {
  const engine = new ElectricalSimulationEngine(createSimpleLightingCircuit());
  engine.setFaultBridgeActive('br_fault_short', true, 0.05);

  const snap = engine.step(0.01);
  assert.equal(snap.isConverged, true);
  assert.equal(snap.circuit.mcbs.mcb_main.state, 'TRIPPED');
  assert.equal(snap.circuit.mcbs.mcb_main.tripReason, 'MAGNETIC_SHORT_CIRCUIT');
  assert.ok(snap.activeEvents.some((e) => e.code === 'SHORT_CIRCUIT_TRIP'));

  const lamp = snap.circuit.branches.br_lamp;
  if (lamp.kind === 'LOAD') {
    assert.ok(lamp.actualPowerW < 1e-3);
  }
});

test('RCD 30mA trips in < 0.04s on ~46mA earth leakage fault (5000 Ohm)', () => {
  const engine = new ElectricalSimulationEngine(createSimpleLightingCircuit());
  engine.setFaultBridgeActive('br_fault_leakage', true, 5000);

  const snap1 = engine.step(0.01);
  assert.equal(snap1.circuit.rcds.rcd_main.state, 'CLOSED');
  assert.ok(snap1.circuit.rcds.rcd_main.measuredResidualCurrentMa >= 40);

  const snap2 = engine.step(0.01);
  assert.equal(snap2.circuit.rcds.rcd_main.state, 'TRIPPED');
  assert.equal(snap2.circuit.rcds.rcd_main.tripReason, 'RCD_EARTH_LEAKAGE');
  assert.ok(snap2.simTimeSec < 0.04);
  assert.ok(snap2.activeEvents.some((e) => e.code === 'RCD_EARTH_LEAKAGE_TRIP'));
});

test('MCB thermal bimetal I^2*t model trips on sustained overload', () => {
  const circuit = createSimpleLightingCircuit({ lampRatedPowerW: 3680 }); // ~16A على قاطع 10A
  const engine = new ElectricalSimulationEngine(circuit);

  // عند In=10A: 1.13*In = 11.3A -> (16^2 - 11.3^2) = 128.3 A^2 -> 600 / 128.3 ~= 4.68s
  const snap = engine.runSteps(550, 0.01);
  assert.equal(snap.circuit.mcbs.mcb_main.state, 'TRIPPED');
  assert.equal(snap.circuit.mcbs.mcb_main.tripReason, 'THERMAL_OVERLOAD');
  assert.ok(snap.activeEvents.some((e) => e.code === 'THERMAL_OVERLOAD_TRIP'));
});

test('Safety analyzer detects HAZARD_LIVE_AT_OFF_LOAD when neutral is switched instead of phase', () => {
  const circuit: CircuitModel = {
    id: 'switched_neutral_hazard',
    ambientTempC: 25,
    timeStepSec: 0.01,
    nodes: {
      n_src_L: { id: 'n_src_L', matrixIndex: 1, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'src' },
      n_src_N: { id: 'n_src_N', matrixIndex: 0, expectedRole: 'N', isGroundReference: true, voltage: 0, voltageToEarth: 0, componentId: 'src' },
      n_lamp_N: { id: 'n_lamp_N', matrixIndex: 2, expectedRole: 'N', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'lamp' }
    },
    terminals: {},
    branches: {
      br_src: {
        id: 'br_src',
        kind: 'VOLTAGE_SOURCE',
        nodeA: 'n_src_L',
        nodeB: 'n_src_N',
        effectiveResistance: 0.05,
        current: 0,
        rmsVoltage: 230,
        frequencyHz: 50,
        internalResistance: 0.05
      },
      br_lamp: {
        id: 'br_lamp',
        kind: 'LOAD',
        nodeA: 'n_src_L',
        nodeB: 'n_lamp_N',
        effectiveResistance: 529,
        current: 0,
        loadCategory: 'LAMP',
        ratedPowerW: 100,
        ratedVoltageV: 230,
        nominalResistance: 529,
        hasMetallicChassis: true,
        chassisNodeId: undefined,
        actualPowerW: 0,
        operatingRatio: 0
      },
      sw_wrong_neutral: {
        id: 'sw_wrong_neutral',
        kind: 'SWITCH',
        nodeA: 'n_lamp_N',
        nodeB: 'n_src_N',
        effectiveResistance: 1e9,
        current: 0,
        switchType: 'SINGLE_POLE',
        isClosed: false,
        rClosed: 0.01,
        rOpen: 1e9
      }
    },
    mcbs: {
      mcb_10: {
        id: 'mcb_10',
        kind: 'MCB',
        poles: '1P+N',
        curve: 'C',
        ratedCurrentIn: 10,
        state: 'CLOSED',
        tripReason: 'NONE',
        phaseBranchId: 'br_lamp',
        thermalEnergyAccumulated: 0,
        thermalTripThreshold: 600,
        thermalLoadPercent: 0,
        coolingRateK: 0.05
      }
    },
    rcds: {}
  };

  const engine = new ElectricalSimulationEngine(circuit);
  const snap = engine.step(0.01);
  assert.ok(snap.activeEvents.some((e) => e.code === 'HAZARD_LIVE_AT_OFF_LOAD'));
  assert.ok(snap.activeEvents.some((e) => e.code === 'MISSING_EARTH_CONNECTION'));
});

test('Rule 3 Runtime Guard sets isConverged=false cleanly if NaN enters the circuit', () => {
  const circuit = createSimpleLightingCircuit();
  circuit.branches.br_mains.kind === 'VOLTAGE_SOURCE' && (circuit.branches.br_mains.rmsVoltage = Number.NaN);
  const engine = new ElectricalSimulationEngine(circuit);
  const snap = engine.step(0.01);
  assert.equal(snap.isConverged, false);
});

test('Double Allumage: both lamps power independently in parallel without series warning', () => {
  const engine = new ElectricalSimulationEngine(createDoubleLightingCircuit({ lamp1PowerW: 100, lamp2PowerW: 100 }));
  const bothOn = engine.step(0.01);
  assert.equal(bothOn.isConverged, true);
  assert.equal(bothOn.activeEvents.some((e) => e.code === 'SERIES_LOAD_WARNING'), false);

  const l1 = bothOn.circuit.branches.br_lamp_1;
  const l2 = bothOn.circuit.branches.br_lamp_2;
  if (l1.kind === 'LOAD' && l2.kind === 'LOAD') {
    assert.ok(l1.operatingRatio > 0.99 && l2.operatingRatio > 0.99);
    assert.ok(l1.actualPowerW + l2.actualPowerW > 198);
  }

  // فصل الزر 1 فقط -> ينطفئ المصباح 1 ويبقى المصباح 2 مضيئاً بكامل قدرته
  engine.setSwitchClosed('sw_k1', false);
  const only2 = engine.step(0.01);
  if (only2.circuit.branches.br_lamp_1.kind === 'LOAD' && only2.circuit.branches.br_lamp_2.kind === 'LOAD') {
    assert.ok(only2.circuit.branches.br_lamp_1.actualPowerW < 1e-3);
    assert.ok(only2.circuit.branches.br_lamp_2.actualPowerW > 99);
  }
});

test('Va-et-Vient (Section 3): toggles lamp across all 4 SPDT switch combinations without live-at-off hazard', () => {
  const engine = new ElectricalSimulationEngine(createVaEtVientCircuit({ lampRatedPowerW: 100 }));
  const setPos = (k1A: boolean, k2A: boolean) => {
    engine.setSwitchClosed('sw_k1_a', k1A);
    engine.setSwitchClosed('sw_k1_b', !k1A);
    engine.setSwitchClosed('sw_k2_a', k2A);
    engine.setSwitchClosed('sw_k2_b', !k2A);
    return engine.step(0.01);
  };

  // (A, A) -> ON via Navette 1
  const sAA = setPos(true, true);
  assert.equal(sAA.isConverged, true);
  if (sAA.circuit.branches.br_lamp.kind === 'LOAD') {
    assert.ok(sAA.circuit.branches.br_lamp.operatingRatio > 0.99);
    assert.ok(Math.abs(sAA.circuit.branches.br_navette_1.current) > 0.4);
    assert.ok(Math.abs(sAA.circuit.branches.br_navette_2.current) < 1e-6);
  }

  // (A, B) -> OFF cleanly
  const sAB = setPos(true, false);
  if (sAB.circuit.branches.br_lamp.kind === 'LOAD') {
    assert.ok(sAB.circuit.branches.br_lamp.operatingRatio < 1e-4);
  }
  assert.equal(sAB.activeEvents.some((e) => e.code === 'HAZARD_LIVE_AT_OFF_LOAD'), false);

  // (B, B) -> ON via Navette 2
  const sBB = setPos(false, false);
  if (sBB.circuit.branches.br_lamp.kind === 'LOAD') {
    assert.ok(sBB.circuit.branches.br_lamp.operatingRatio > 0.99);
    assert.ok(Math.abs(sBB.circuit.branches.br_navette_2.current) > 0.4);
    assert.ok(Math.abs(sBB.circuit.branches.br_navette_1.current) < 1e-6);
  }

  // (B, A) -> OFF cleanly
  const sBA = setPos(false, true);
  if (sBA.circuit.branches.br_lamp.kind === 'LOAD') {
    assert.ok(sBA.circuit.branches.br_lamp.operatingRatio < 1e-4);
  }
});

test('PointTracer algorithm detects orthogonal wire penetration & spatial short-circuit and clears when Wago elevated', () => {
  // 1) نفس العمق X=-4: تلامس واختراق بين الراجع البرتقالي (br_return_1) والراجع البنفسجي (br_return_2) عند Z=98.8
  const colliding = detectWirePointCollisions([
    {
      id: 'w_orange',
      wireTag: 'br_return_1',
      radiusMm: 1.25,
      samples: [{ x: -4, y: 0, z: 126.8 }, { x: -4, y: 0, z: 40 }]
    },
    {
      id: 'w_violet',
      wireTag: 'br_return_2',
      radiusMm: 1.25,
      samples: [{ x: -4, y: 9.4, z: 98.8 }, { x: -4, y: -10, z: 98.8 }]
    }
  ]);
  assert.equal(colliding.penetrations.length, 1);
  assert.equal(colliding.spatialShorts.length, 1);
  assert.ok(colliding.spatialShorts[0].distanceMm < 0.01);
  assert.ok(Math.abs(colliding.spatialShorts[0].point.z - 98.8) < 0.1);

  // 2) رفع واغو البنفسجي (+6.5mm -> X=+2.5) يفصل الأسلاك في العمق ويمنع الاختراق والقصر نهائياً
  const engine = new ElectricalSimulationEngine(createDoubleLightingCircuit());
  const snap = engine.step(0.01);
  const cleanTrace = tracePointFlowAndFaults(
    [
      {
        id: 'w_orange',
        wireTag: 'br_return_1',
        radiusMm: 1.25,
        samples: [{ x: -4, y: 0, z: 126.8 }, { x: -4, y: 0, z: 40 }]
      },
      {
        id: 'w_violet',
        wireTag: 'br_return_2',
        radiusMm: 1.25,
        samples: [{ x: 2.5, y: 9.4, z: 98.8 }, { x: 2.5, y: -10, z: 98.8 }, { x: -4, y: -10, z: 78 }]
      }
    ],
    snap.circuit
  );
  assert.equal(cleanTrace.penetrations.length, 0);
  assert.equal(cleanTrace.spatialShorts.length, 0);
  assert.equal(cleanTrace.tracedFlows.w_orange.active, true);
  assert.equal(cleanTrace.tracedFlows.w_violet.active, true);
});
