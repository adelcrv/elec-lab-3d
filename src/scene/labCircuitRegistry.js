import { createSimpleLightingCircuit } from '../core-js/circuits/simpleLightingCircuit.js';
import { createDoubleLightingCircuit } from '../core-js/circuits/doubleLightingCircuit.js';
import { createVaEtVientCircuit } from '../core-js/circuits/vaEtVientCircuit.js';
import { BOARD_LAYOUT } from '../workshop/boardLayout.js';
import { t } from '../i18n/translations.js';

export const LAB_COMMON_PROBES = Object.freeze([
  { nodeId: 'n_src_L', label: 'تغذية L', pos: [53, 272, 13] },
  { nodeId: 'n_src_N', label: 'تغذية N (0V)', pos: [53, 272, 31] },
  { nodeId: 'n_rcd_L_out', label: 'مخرج التفاضلي L', pos: [53, 174, 13] },
  { nodeId: 'n_mcb_bot_wire', label: 'مخرج القاطع L', pos: [53, 160, -28.5] },
  { nodeId: 'n_mcb_N_out', label: 'مخرج القاطع N', pos: [53, 160, -19.5] }
]);

function updateSingleLoadPower(branch, nextPower = 100) {
  if (branch && branch.kind === 'LOAD' && branch.ratedPowerW !== nextPower) {
    branch.ratedPowerW = nextPower;
    branch.nominalResistance = (230 * 230) / nextPower;
  }
}

export const LAB_CIRCUIT_REGISTRY = Object.freeze({
  1: {
    id: 1,
    tpCode: 'TP 01',
    titlePrefix: 'مصباح الغرفة',
    createCircuit: () => createSimpleLightingCircuit({ lampRatedPowerW: 100 }),
    visibleGroups: {
      sec13CommonGroup: true,
      circuit1Group: true,
      circuit2Group: false,
      circuit3Group: false,
      junctionBoxGroup: true,
      junctionBoxSec2Group: false,
      junctionBoxSec3Group: false,
      jbSec1Group: true
    },
    meterGroupKey: 'meterGroup1',
    probes: [
      { nodeId: 'n_sw_L_wire', label: 'قاطعة دخل L', pos: [-5, -75, -56] },
      { nodeId: 'n_sw_1_wire', label: 'قاطعة خرج 1', pos: [-5, -114, -32] },
      { nodeId: 'n_lamp_L', label: 'مصباح L', pos: [4, -85, 48] },
      { nodeId: 'n_lamp_N', label: 'مصباح N', pos: [4, -105, 48] }
    ],
    getFocusFraming: (zone, isMobileLand) => {
      if (zone === 'panel') return { target: [24, isMobileLand ? 190 : 210, -2], needH: 265, needW: 265 };
      if (zone === 'jbox') return { target: [2, 55, 0], needH: 142, needW: 148 };
      if (zone === 'bottom') return { target: [6, -94, 0], needH: 145, needW: 190 };
      return { target: [0, isMobileLand ? -32 : BOARD_LAYOUT.board.centerY, BOARD_LAYOUT.board.centerZ], needH: 665, needW: 470 };
    },
    applySwitchInputs: (mnaEngine, { wallSwitchOn }) => {
      mnaEngine.setSwitchClosed('sw_wall', wallSwitchOn);
    },
    applyFaultAndScrewMap: ({ circuit, openTerms, anyBreakerScrewOpen, looseThermalDemo }) => {
      if (circuit.branches.br_mcb_L?.kind === 'WIRE') circuit.branches.br_mcb_L.isBroken = anyBreakerScrewOpen;
      if (circuit.branches.br_phase_to_switch?.kind === 'WIRE') circuit.branches.br_phase_to_switch.isBroken = openTerms.has('swL');
      if (circuit.branches.br_switched_return?.kind === 'WIRE') {
        circuit.branches.br_switched_return.isBroken = openTerms.has('sw1') || openTerms.has('lamp1_s1_L');
      }
      if (circuit.branches.br_lamp_neutral?.kind === 'WIRE') {
        circuit.branches.br_lamp_neutral.isBroken = openTerms.has('lamp1_s1_N');
      }
      updateSingleLoadPower(circuit.branches.br_lamp, looseThermalDemo ? 2200 : 100);
    },
    readDisplayState: ({ circuit, snap, rcdOn, isOn, allBreakerScrewsTight, allSwitchScrewsTight, allLampScrewsTight, lampBrightnessMult, lamps }) => {
      const mcb = circuit.mcbs.mcb_main;
      const rcd = circuit.rcds.rcd_main;
      const lampBr = circuit.branches.br_lamp;
      const ratio = lampBr && lampBr.kind === 'LOAD' ? Math.min(1.2, Math.max(0, lampBr.operatingRatio)) : 0;
      const lampLit = snap.isConverged && ratio > 0.05;
      lamps.lampSingle.setLitRatio(ratio, lampLit, lampBrightnessMult);

      const lampV = Math.abs((circuit.nodes.n_lamp_L?.voltage ?? 0) - (circuit.nodes.n_lamp_N?.voltage ?? 0));
      const totalI = lampBr ? Math.abs(lampBr.current) : 0;
      const totalW = lampBr && lampBr.kind === 'LOAD' ? lampBr.actualPowerW : 0;
      const title = t('lab.lamp_title');

      let statusText;
      if (lampLit) {
        statusText = ratio < 0.9 ? t('lab.dim', { title, pct: Math.round(ratio * 100) }) : t('lab.lit', { title });
      } else if (rcd?.state === 'TRIPPED') {
        statusText = t('lab.off_rcd_trip', { title });
      } else if (!rcdOn) {
        statusText = t('lab.off_rcd_open', { title });
      } else if (mcb?.state === 'TRIPPED') {
        statusText = mcb.tripReason === 'MAGNETIC_SHORT_CIRCUIT'
          ? t('lab.off_mcb_short', { title })
          : t('lab.off_mcb_therm', { title });
      } else if (!isOn) {
        statusText = t('lab.off_mcb_open', { title });
      } else if (!allBreakerScrewsTight) {
        statusText = t('lab.off_loose_breaker', { title });
      } else if (!allSwitchScrewsTight) {
        statusText = t('lab.off_loose_switch', { title });
      } else if (!allLampScrewsTight) {
        statusText = t('lab.off_loose_lamp', { title });
      } else {
        statusText = t('lab.off_switch', { title });
      }

      return { lampLit, lampV, totalI, totalW, statusText };
    }
  },

  2: {
    id: 2,
    tpCode: 'TP 02',
    titlePrefix: 'مزدوجة',
    createCircuit: () => createDoubleLightingCircuit({ lamp1PowerW: 100, lamp2PowerW: 100 }),
    visibleGroups: {
      sec13CommonGroup: false,
      circuit1Group: false,
      circuit2Group: true,
      circuit3Group: false,
      junctionBoxGroup: false,
      junctionBoxSec2Group: true,
      junctionBoxSec3Group: false,
      jbSec1Group: false
    },
    meterGroupKey: 'meterGroup2',
    probes: [
      { nodeId: 'n_sw_L_wire', label: 'مزدوج دخل L', pos: [-2, 19, -172] },
      { nodeId: 'n_sw_1_wire', label: 'مزدوج خرج 1', pos: [-2, -18, -183] },
      { nodeId: 'n_sw_2_wire', label: 'مزدوج خرج 2', pos: [-2, -18, -161] },
      { nodeId: 'n_lamp1_L', label: 'مصباح 1 L', pos: [4, -137, 70.0] },
      { nodeId: 'n_lamp1_N', label: 'مصباح 1 N', pos: [4, -137, 85.6] },
      { nodeId: 'n_lamp2_L', label: 'مصباح 2 L', pos: [4, -137, -102.0] },
      { nodeId: 'n_lamp2_N', label: 'مصباح 2 N', pos: [4, -137, -86.4] }
    ],
    getFocusFraming: (zone, isMobileLand) => {
      if (zone === 'panel') return { target: [24, isMobileLand ? 190 : 210, -2], needH: 265, needW: 265 };
      if (zone === 'jbox') return { target: [4, 0, 118], needH: 185, needW: 230 };
      if (zone === 'bottom') return { target: [6, -68, -10], needH: 290, needW: 460 };
      return { target: [0, isMobileLand ? -32 : BOARD_LAYOUT.board.centerY, BOARD_LAYOUT.board.centerZ], needH: 665, needW: 470 };
    },
    applySwitchInputs: (mnaEngine, { wallSwitchOn, wallSwitch2On }) => {
      mnaEngine.setSwitchClosed('sw_k1', wallSwitchOn);
      mnaEngine.setSwitchClosed('sw_k2', wallSwitch2On);
    },
    applyFaultAndScrewMap: ({ circuit, openTerms, anyBreakerScrewOpen, looseThermalDemo }) => {
      if (circuit.branches.br_mcb_L?.kind === 'WIRE') circuit.branches.br_mcb_L.isBroken = anyBreakerScrewOpen;
      if (circuit.branches.br_phase_to_switch?.kind === 'WIRE') circuit.branches.br_phase_to_switch.isBroken = openTerms.has('swL');
      if (circuit.branches.br_return_1?.kind === 'WIRE') circuit.branches.br_return_1.isBroken = openTerms.has('sw1') || openTerms.has('lamp1_s2_L');
      if (circuit.branches.br_lamp1_neutral?.kind === 'WIRE') circuit.branches.br_lamp1_neutral.isBroken = openTerms.has('lamp1_s2_N');
      if (circuit.branches.br_return_2?.kind === 'WIRE') circuit.branches.br_return_2.isBroken = openTerms.has('sw2') || openTerms.has('lamp2_s2_L');
      if (circuit.branches.br_lamp2_neutral?.kind === 'WIRE') circuit.branches.br_lamp2_neutral.isBroken = openTerms.has('lamp2_s2_N');
      updateSingleLoadPower(circuit.branches.br_lamp_1, looseThermalDemo ? 2200 : 100);
    },
    readDisplayState: ({ circuit, snap, rcdOn, isOn, lampBrightnessMult, lamps }) => {
      const rcd = circuit.rcds.rcd_main;
      const l1 = circuit.branches.br_lamp_1;
      const l2 = circuit.branches.br_lamp_2;
      const r1 = l1 && l1.kind === 'LOAD' ? Math.min(1.2, Math.max(0, l1.operatingRatio)) : 0;
      const r2 = l2 && l2.kind === 'LOAD' ? Math.min(1.2, Math.max(0, l2.operatingRatio)) : 0;
      const lit1 = snap.isConverged && r1 > 0.05;
      const lit2 = snap.isConverged && r2 > 0.05;
      const lampLit = lit1 || lit2;
      lamps.lampDbl1.setLitRatio(r1, lit1, lampBrightnessMult);
      lamps.lampDbl2.setLitRatio(r2, lit2, lampBrightnessMult);

      const v1 = Math.abs((circuit.nodes.n_lamp1_L?.voltage ?? 0) - (circuit.nodes.n_lamp1_N?.voltage ?? 0));
      const v2 = Math.abs((circuit.nodes.n_lamp2_L?.voltage ?? 0) - (circuit.nodes.n_lamp2_N?.voltage ?? 0));
      const lampV = Math.max(v1, v2);
      const totalI = (l1 ? Math.abs(l1.current) : 0) + (l2 ? Math.abs(l2.current) : 0);
      const totalW = (l1 && l1.kind === 'LOAD' ? l1.actualPowerW : 0) + (l2 && l2.kind === 'LOAD' ? l2.actualPowerW : 0);

      const title = t('lab.double_title');
      let statusText;
      if (lit1 && lit2) statusText = t('lab.both_lit');
      else if (lit1) statusText = t('lab.one_lit');
      else if (lit2) statusText = t('lab.two_lit');
      else if (rcd?.state === 'TRIPPED') statusText = t('lab.off_rcd_trip', { title });
      else if (!rcdOn || !isOn) statusText = t('lab.off_mcb_open', { title });
      else statusText = t('lab.both_off');

      return { lampLit, lampV, totalI, totalW, statusText };
    }
  },

  3: {
    id: 3,
    tpCode: 'TP 03',
    titlePrefix: 'ذهاب وإياب',
    hotScrewTermId: 'vv1L',
    createCircuit: () => createVaEtVientCircuit({ lampRatedPowerW: 100 }),
    visibleGroups: {
      sec13CommonGroup: false,
      circuit1Group: false,
      circuit2Group: false,
      circuit3Group: true,
      junctionBoxGroup: false,
      junctionBoxSec2Group: false,
      junctionBoxSec3Group: true,
      jbSec1Group: false
    },
    meterGroupKey: 'meterGroup3',
    probes: [
      { nodeId: 'n_vv1_L_wire', label: 'قاطعة 1 دخل L', pos: [-2, -62, 115] },
      { nodeId: 'n_vv1_n1_wire', label: 'ناقل 1 (بنفسجي)', pos: [-2, -86, 56] },
      { nodeId: 'n_vv1_n2_wire', label: 'ناقل 2 (بنفسجي)', pos: [-2, -98, 56] },
      { nodeId: 'n_vv2_ret_wire', label: 'قاطعة 2 راجع L', pos: [-2, -62, -135] },
      { nodeId: 'n_lamp_L', label: 'مصباح L', pos: [4, -187, -16.4] },
      { nodeId: 'n_lamp_N', label: 'مصباح N', pos: [4, -187, 0.2] }
    ],
    getFocusFraming: (zone, isMobileLand) => {
      if (zone === 'panel') return { target: [24, isMobileLand ? 190 : 210, -2], needH: 265, needW: 265 };
      if (zone === 'jbox') return { target: [4, 10, -10], needH: 145, needW: 205 };
      if (zone === 'bottom') return { target: [6, -135, -10], needH: 260, needW: 390 };
      return { target: [0, isMobileLand ? -32 : BOARD_LAYOUT.board.centerY, BOARD_LAYOUT.board.centerZ], needH: 665, needW: 470 };
    },
    applySwitchInputs: (mnaEngine, { wallSwitchOn, wallSwitch2On }) => {
      mnaEngine.setSwitchClosed('sw_k1_a', wallSwitchOn);
      mnaEngine.setSwitchClosed('sw_k1_b', !wallSwitchOn);
      mnaEngine.setSwitchClosed('sw_k2_a', wallSwitch2On);
      mnaEngine.setSwitchClosed('sw_k2_b', !wallSwitch2On);
    },
    applyFaultAndScrewMap: ({ circuit, openTerms, anyBreakerScrewOpen, openWagos, looseThermalDemo }) => {
      if (circuit.branches.br_mcb_L?.kind === 'WIRE') circuit.branches.br_mcb_L.isBroken = anyBreakerScrewOpen;
      if (circuit.branches.br_phase_to_vv1?.kind === 'WIRE') circuit.branches.br_phase_to_vv1.isBroken = openTerms.has('vv1L');
      if (circuit.branches.br_navette_1?.kind === 'WIRE') {
        circuit.branches.br_navette_1.isBroken = Boolean(openWagos?.nav1) || openTerms.has('vv1N1') || openTerms.has('vv2N1');
      }
      if (circuit.branches.br_navette_2?.kind === 'WIRE') {
        circuit.branches.br_navette_2.isBroken = Boolean(openWagos?.nav2) || openTerms.has('vv1N2') || openTerms.has('vv2N2');
      }
      if (circuit.branches.br_switched_return?.kind === 'WIRE') {
        circuit.branches.br_switched_return.isBroken = openTerms.has('vv2Ret') || openTerms.has('lampVv_s3_L');
      }
      if (circuit.branches.br_lamp_neutral?.kind === 'WIRE') {
        circuit.branches.br_lamp_neutral.isBroken = openTerms.has('lampVv_s3_N');
      }
      updateSingleLoadPower(circuit.branches.br_lamp, looseThermalDemo ? 2200 : 100);
    },
    readDisplayState: ({ circuit, snap, wallSwitchOn, rcdOn, isOn, allBreakerScrewsTight, allSwitchScrewsTight, allLampScrewsTight, lampBrightnessMult, lamps }) => {
      const mcb = circuit.mcbs.mcb_main;
      const rcd = circuit.rcds.rcd_main;
      const lampBr = circuit.branches.br_lamp;
      const ratio = lampBr && lampBr.kind === 'LOAD' ? Math.min(1.2, Math.max(0, lampBr.operatingRatio)) : 0;
      const lampLit = snap.isConverged && ratio > 0.05;
      lamps.lampVv.setLitRatio(ratio, lampLit, lampBrightnessMult);

      const lampV = Math.abs((circuit.nodes.n_lamp_L?.voltage ?? 0) - (circuit.nodes.n_lamp_N?.voltage ?? 0));
      const totalI = lampBr ? Math.abs(lampBr.current) : 0;
      const totalW = lampBr && lampBr.kind === 'LOAD' ? lampBr.actualPowerW : 0;
      const title = t('lab.vv_title');

      let statusText;
      if (lampLit) {
        statusText = ratio < 0.9 ? t('lab.dim', { title, pct: Math.round(ratio * 100) }) : t('lab.lit', { title });
      } else if (rcd?.state === 'TRIPPED') {
        statusText = t('lab.off_rcd_trip', { title });
      } else if (!rcdOn) {
        statusText = t('lab.off_rcd_open', { title });
      } else if (mcb?.state === 'TRIPPED') {
        statusText = mcb.tripReason === 'MAGNETIC_SHORT_CIRCUIT'
          ? t('lab.off_mcb_short', { title })
          : t('lab.off_mcb_therm', { title });
      } else if (!isOn) {
        statusText = t('lab.off_mcb_open', { title });
      } else if (!allBreakerScrewsTight) {
        statusText = t('lab.off_loose_breaker', { title });
      } else if (!allSwitchScrewsTight) {
        statusText = t('lab.off_loose_switch', { title });
      } else if (!allLampScrewsTight) {
        statusText = t('lab.off_loose_lamp', { title });
      } else {
        statusText = t('lab.vv_opp');
      }

      return { lampLit, lampV, totalI, totalW, statusText };
    }
  }
});

export function getLabCircuitConfig(secId) {
  return LAB_CIRCUIT_REGISTRY[secId] ?? LAB_CIRCUIT_REGISTRY[1];
}
