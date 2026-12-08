import type { CircuitModel, ScrewTerminal } from '../types/simulation.types.ts';

function makeTerm(id: string, componentId: string, label: string, wireNodeId: string, internalNodeId: string): ScrewTerminal {
  return {
    id,
    componentId,
    label,
    wireNodeId,
    internalNodeId,
    tightness: 1.0,
    isIntermittent: false,
    oxidationFactor: 1.0,
    contactResistance: 0.01,
    current: 0,
    voltageDrop: 0,
    powerLossW: 0,
    temperatureC: 25,
    thermalCapacityJPerC: 15,
    coolingCoeffWPerC: 0.4,
    thermalStatus: 'NORMAL'
  };
}

/**
 * ينشئ التوأم الرقمي لدارة ذهاب وإياب (Va-et-Vient - القسم 3):
 * تفاضلي 40A 30mA + قاطع 10A + قاطعتان عكسيتان SPDT موصولتان بسلكي Navettes (برتقالي/بنفسجي) + مصباح.
 */
export function createVaEtVientCircuit(options?: { lampRatedPowerW?: number }): CircuitModel {
  const lampPowerW = options?.lampRatedPowerW ?? 100;
  const lampR = (230 * 230) / lampPowerW;

  return {
    id: 'va_et_vient_3d',
    ambientTempC: 25,
    timeStepSec: 0.01,
    nodes: {
      n_src_L: { id: 'n_src_L', matrixIndex: 1, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'mains_230v' },
      n_src_N: { id: 'n_src_N', matrixIndex: 0, expectedRole: 'N', isGroundReference: true, voltage: 0, voltageToEarth: 0, componentId: 'mains_230v' },
      n_pe_earth: { id: 'n_pe_earth', matrixIndex: 2, expectedRole: 'PE', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'earth_bar' },

      n_rcd_L_out: { id: 'n_rcd_L_out', matrixIndex: 3, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'rcd_main' },
      n_rcd_N_out: { id: 'n_rcd_N_out', matrixIndex: 4, expectedRole: 'N', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'rcd_main' },

      n_mcb_top_wire: { id: 'n_mcb_top_wire', matrixIndex: 5, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'mcb_main' },
      n_mcb_top_internal: { id: 'n_mcb_top_internal', matrixIndex: 6, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'mcb_main' },
      n_mcb_bot_internal: { id: 'n_mcb_bot_internal', matrixIndex: 7, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'mcb_main' },
      n_mcb_bot_wire: { id: 'n_mcb_bot_wire', matrixIndex: 8, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'mcb_main' },
      n_mcb_N_out: { id: 'n_mcb_N_out', matrixIndex: 9, expectedRole: 'N', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'mcb_main' },

      n_vv1_L_wire: { id: 'n_vv1_L_wire', matrixIndex: 10, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv1_switch' },
      n_vv1_L_int: { id: 'n_vv1_L_int', matrixIndex: 11, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv1_switch' },
      n_vv1_n1_int: { id: 'n_vv1_n1_int', matrixIndex: 12, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv1_switch' },
      n_vv1_n1_wire: { id: 'n_vv1_n1_wire', matrixIndex: 13, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv1_switch' },
      n_vv1_n2_int: { id: 'n_vv1_n2_int', matrixIndex: 14, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'vv1_switch' },
      n_vv1_n2_wire: { id: 'n_vv1_n2_wire', matrixIndex: 15, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'vv1_switch' },

      n_vv2_n1_wire: { id: 'n_vv2_n1_wire', matrixIndex: 16, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv2_switch' },
      n_vv2_n1_int: { id: 'n_vv2_n1_int', matrixIndex: 17, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv2_switch' },
      n_vv2_n2_wire: { id: 'n_vv2_n2_wire', matrixIndex: 18, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'vv2_switch' },
      n_vv2_n2_int: { id: 'n_vv2_n2_int', matrixIndex: 19, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'vv2_switch' },
      n_vv2_ret_int: { id: 'n_vv2_ret_int', matrixIndex: 20, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv2_switch' },
      n_vv2_ret_wire: { id: 'n_vv2_ret_wire', matrixIndex: 21, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'vv2_switch' },

      n_lamp_L: { id: 'n_lamp_L', matrixIndex: 22, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'room_lamp' },
      n_lamp_N: { id: 'n_lamp_N', matrixIndex: 23, expectedRole: 'N', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'room_lamp' }
    },
    terminals: {
      bTop: makeTerm('bTop', 'mcb_main', 'L_IN (قاطع أعلى)', 'n_mcb_top_wire', 'n_mcb_top_internal'),
      bBot: makeTerm('bBot', 'mcb_main', 'L_OUT (قاطع أسفل)', 'n_mcb_bot_wire', 'n_mcb_bot_internal'),
      vv1L: makeTerm('vv1L', 'vv1_switch', 'قاطعة 1 - L (طور)', 'n_vv1_L_wire', 'n_vv1_L_int'),
      vv1N1: makeTerm('vv1N1', 'vv1_switch', 'قاطعة 1 - ممر 1', 'n_vv1_n1_wire', 'n_vv1_n1_int'),
      vv1N2: makeTerm('vv1N2', 'vv1_switch', 'قاطعة 1 - ممر 2', 'n_vv1_n2_wire', 'n_vv1_n2_int'),
      vv2N1: makeTerm('vv2N1', 'vv2_switch', 'قاطعة 2 - ممر 1', 'n_vv2_n1_wire', 'n_vv2_n1_int'),
      vv2N2: makeTerm('vv2N2', 'vv2_switch', 'قاطعة 2 - ممر 2', 'n_vv2_n2_wire', 'n_vv2_n2_int'),
      vv2Ret: makeTerm('vv2Ret', 'vv2_switch', 'قاطعة 2 - راجع L', 'n_vv2_ret_wire', 'n_vv2_ret_int')
    },
    branches: {
      br_mains: {
        id: 'br_mains', kind: 'VOLTAGE_SOURCE', nodeA: 'n_src_L', nodeB: 'n_src_N',
        effectiveResistance: 0.05, current: 0, rmsVoltage: 230, frequencyHz: 50, internalResistance: 0.05
      },
      br_pe_ground: {
        id: 'br_pe_ground', kind: 'WIRE', nodeA: 'n_pe_earth', nodeB: 'n_src_N',
        effectiveResistance: 0.05, current: 0, color: 'GREEN_YELLOW', role: 'PE',
        crossSectionMm2: 6, lengthMeters: 2, maxAmpacityA: 40, temperatureC: 25, isBroken: false
      },
      br_rcd_L: {
        id: 'br_rcd_L', kind: 'WIRE', nodeA: 'n_src_L', nodeB: 'n_rcd_L_out',
        effectiveResistance: 0.01, current: 0, color: 'RED', role: 'L',
        crossSectionMm2: 6, lengthMeters: 0.3, maxAmpacityA: 40, temperatureC: 25, isBroken: false
      },
      br_rcd_N: {
        id: 'br_rcd_N', kind: 'WIRE', nodeA: 'n_rcd_N_out', nodeB: 'n_src_N',
        effectiveResistance: 0.01, current: 0, color: 'BLUE', role: 'N',
        crossSectionMm2: 6, lengthMeters: 0.3, maxAmpacityA: 40, temperatureC: 25, isBroken: false
      },
      br_rcd_to_mcb_L: {
        id: 'br_rcd_to_mcb_L', kind: 'WIRE', nodeA: 'n_rcd_L_out', nodeB: 'n_mcb_top_wire',
        effectiveResistance: 0.01, current: 0, color: 'RED', role: 'L',
        crossSectionMm2: 2.5, lengthMeters: 0.4, maxAmpacityA: 20, temperatureC: 25, isBroken: false
      },
      br_mcb_L: {
        id: 'br_mcb_L', kind: 'WIRE', nodeA: 'n_mcb_top_internal', nodeB: 'n_mcb_bot_internal',
        effectiveResistance: 0.01, current: 0, color: 'RED', role: 'L',
        crossSectionMm2: 2.5, lengthMeters: 0.1, maxAmpacityA: 20, temperatureC: 25, isBroken: false
      },
      br_mcb_N: {
        id: 'br_mcb_N', kind: 'WIRE', nodeA: 'n_mcb_N_out', nodeB: 'n_rcd_N_out',
        effectiveResistance: 0.01, current: 0, color: 'BLUE', role: 'N',
        crossSectionMm2: 2.5, lengthMeters: 0.4, maxAmpacityA: 20, temperatureC: 25, isBroken: false
      },
      br_phase_to_vv1: {
        id: 'br_phase_to_vv1', kind: 'WIRE', nodeA: 'n_mcb_bot_wire', nodeB: 'n_vv1_L_wire',
        effectiveResistance: 0.03, current: 0, color: 'RED', role: 'L',
        crossSectionMm2: 1.5, lengthMeters: 2.2, maxAmpacityA: 16, temperatureC: 25, isBroken: false
      },
      sw_k1_a: {
        id: 'sw_k1_a', kind: 'SWITCH', nodeA: 'n_vv1_L_int', nodeB: 'n_vv1_n1_int',
        effectiveResistance: 0.01, current: 0, switchType: 'TWO_WAY', isClosed: true, rClosed: 0.01, rOpen: 1e9
      },
      sw_k1_b: {
        id: 'sw_k1_b', kind: 'SWITCH', nodeA: 'n_vv1_L_int', nodeB: 'n_vv1_n2_int',
        effectiveResistance: 1e9, current: 0, switchType: 'TWO_WAY', isClosed: false, rClosed: 0.01, rOpen: 1e9
      },
      br_navette_1: {
        id: 'br_navette_1', kind: 'WIRE', nodeA: 'n_vv1_n1_wire', nodeB: 'n_vv2_n1_wire',
        effectiveResistance: 0.03, current: 0, color: 'ORANGE', role: 'SWITCHED_RETURN',
        crossSectionMm2: 1.5, lengthMeters: 2.8, maxAmpacityA: 16, temperatureC: 25, isBroken: false
      },
      br_navette_2: {
        id: 'br_navette_2', kind: 'WIRE', nodeA: 'n_vv1_n2_wire', nodeB: 'n_vv2_n2_wire',
        effectiveResistance: 0.03, current: 0, color: 'VIOLET', role: 'SWITCHED_RETURN',
        crossSectionMm2: 1.5, lengthMeters: 2.8, maxAmpacityA: 16, temperatureC: 25, isBroken: false
      },
      sw_k2_a: {
        id: 'sw_k2_a', kind: 'SWITCH', nodeA: 'n_vv2_n1_int', nodeB: 'n_vv2_ret_int',
        effectiveResistance: 0.01, current: 0, switchType: 'TWO_WAY', isClosed: true, rClosed: 0.01, rOpen: 1e9
      },
      sw_k2_b: {
        id: 'sw_k2_b', kind: 'SWITCH', nodeA: 'n_vv2_n2_int', nodeB: 'n_vv2_ret_int',
        effectiveResistance: 1e9, current: 0, switchType: 'TWO_WAY', isClosed: false, rClosed: 0.01, rOpen: 1e9
      },
      br_switched_return: {
        id: 'br_switched_return', kind: 'WIRE', nodeA: 'n_vv2_ret_wire', nodeB: 'n_lamp_L',
        effectiveResistance: 0.03, current: 0, color: 'ORANGE', role: 'SWITCHED_RETURN',
        crossSectionMm2: 1.5, lengthMeters: 2.5, maxAmpacityA: 16, temperatureC: 25, isBroken: false
      },
      br_lamp: {
        id: 'br_lamp', kind: 'LOAD', nodeA: 'n_lamp_L', nodeB: 'n_lamp_N',
        effectiveResistance: lampR, current: 0, loadCategory: 'LAMP',
        ratedPowerW: lampPowerW, ratedVoltageV: 230, nominalResistance: lampR,
        hasMetallicChassis: false, actualPowerW: 0, operatingRatio: 0
      },
      br_lamp_neutral: {
        id: 'br_lamp_neutral', kind: 'WIRE', nodeA: 'n_lamp_N', nodeB: 'n_mcb_N_out',
        effectiveResistance: 0.03, current: 0, color: 'BLUE', role: 'N',
        crossSectionMm2: 1.5, lengthMeters: 3.0, maxAmpacityA: 16, temperatureC: 25, isBroken: false
      },
      br_fault_short: {
        id: 'br_fault_short', kind: 'FAULT_BRIDGE', nodeA: 'n_lamp_L', nodeB: 'n_lamp_N',
        effectiveResistance: 1e9, current: 0, faultType: 'DIRECT_SHORT', isActive: false, faultResistance: 0.05
      },
      br_fault_leakage: {
        id: 'br_fault_leakage', kind: 'FAULT_BRIDGE', nodeA: 'n_lamp_L', nodeB: 'n_pe_earth',
        effectiveResistance: 1e9, current: 0, faultType: 'EARTH_LEAKAGE', isActive: false, faultResistance: 5000
      }
    },
    mcbs: {
      mcb_main: {
        id: 'mcb_main', kind: 'MCB', poles: '1P+N', curve: 'C', ratedCurrentIn: 10,
        state: 'CLOSED', tripReason: 'NONE', phaseBranchId: 'br_mcb_L', neutralBranchId: 'br_mcb_N',
        thermalEnergyAccumulated: 0, thermalTripThreshold: 600, thermalLoadPercent: 0, coolingRateK: 0.05
      }
    },
    rcds: {
      rcd_main: {
        id: 'rcd_main', kind: 'RCD', rcdType: 'AC', ratedCurrentIn: 40, sensitivityMa: 30,
        state: 'CLOSED', tripReason: 'NONE', phaseBranchId: 'br_rcd_L', neutralBranchId: 'br_rcd_N',
        measuredResidualCurrentMa: 0, tripDelayTimerSec: 0
      }
    }
  };
}
