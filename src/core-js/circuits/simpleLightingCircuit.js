                                                                 

/**
 * ينشئ التوأم الرقمي المطابق لدارة الإنارة البسيطة (Simple Allumage) في المشهد ثلاثي الأبعاد:
 * تفاضلي 40A 30mA + قاطع 10A منحنى C + براغي قابلة للفك (4 مرابط) + قاطعة + مصباح + أخطاء تجريبية اختيارية.
 */
export function createSimpleLightingCircuit(options                               )               {
  const lampPowerW = options?.lampRatedPowerW ?? 100;
  const lampNominalR = (230 * 230) / lampPowerW;

  return {
    id: 'simple_allumage_3d',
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

      n_sw_L_wire: { id: 'n_sw_L_wire', matrixIndex: 10, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'wall_switch' },
      n_sw_L_internal: { id: 'n_sw_L_internal', matrixIndex: 11, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'wall_switch' },
      n_sw_1_internal: { id: 'n_sw_1_internal', matrixIndex: 12, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'wall_switch' },
      n_sw_1_wire: { id: 'n_sw_1_wire', matrixIndex: 13, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'wall_switch' },

      n_lamp_L: { id: 'n_lamp_L', matrixIndex: 14, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'room_lamp' },
      n_lamp_N: { id: 'n_lamp_N', matrixIndex: 15, expectedRole: 'N', isGroundReference: false, voltage: 0, voltageToEarth: 0, componentId: 'room_lamp' }
    },
    terminals: {
      bTop: {
        id: 'bTop',
        componentId: 'mcb_main',
        label: 'L_IN (قاطع أعلى)',
        wireNodeId: 'n_mcb_top_wire',
        internalNodeId: 'n_mcb_top_internal',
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
      },
      bBot: {
        id: 'bBot',
        componentId: 'mcb_main',
        label: 'L_OUT (قاطع أسفل)',
        wireNodeId: 'n_mcb_bot_wire',
        internalNodeId: 'n_mcb_bot_internal',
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
      },
      swL: {
        id: 'swL',
        componentId: 'wall_switch',
        label: 'قاطعة L (أعلى اليمين)',
        wireNodeId: 'n_sw_L_wire',
        internalNodeId: 'n_sw_L_internal',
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
      },
      sw1: {
        id: 'sw1',
        componentId: 'wall_switch',
        label: 'قاطعة 1 (أسفل اليسار)',
        wireNodeId: 'n_sw_1_wire',
        internalNodeId: 'n_sw_1_internal',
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
      }
    },
    branches: {
      br_mains: {
        id: 'br_mains',
        kind: 'VOLTAGE_SOURCE',
        nodeA: 'n_src_L',
        nodeB: 'n_src_N',
        effectiveResistance: 0.05,
        current: 0,
        rmsVoltage: 230,
        frequencyHz: 50,
        internalResistance: 0.05
      },
      br_pe_ground: {
        id: 'br_pe_ground',
        kind: 'WIRE',
        nodeA: 'n_pe_earth',
        nodeB: 'n_src_N',
        effectiveResistance: 0.05,
        current: 0,
        color: 'GREEN_YELLOW',
        role: 'PE',
        crossSectionMm2: 6,
        lengthMeters: 2,
        maxAmpacityA: 40,
        temperatureC: 25,
        isBroken: false
      },
      br_rcd_L: {
        id: 'br_rcd_L',
        kind: 'WIRE',
        nodeA: 'n_src_L',
        nodeB: 'n_rcd_L_out',
        effectiveResistance: 0.01,
        current: 0,
        color: 'RED',
        role: 'L',
        crossSectionMm2: 6,
        lengthMeters: 0.3,
        maxAmpacityA: 40,
        temperatureC: 25,
        isBroken: false
      },
      br_rcd_N: {
        id: 'br_rcd_N',
        kind: 'WIRE',
        nodeA: 'n_rcd_N_out',
        nodeB: 'n_src_N',
        effectiveResistance: 0.01,
        current: 0,
        color: 'BLUE',
        role: 'N',
        crossSectionMm2: 6,
        lengthMeters: 0.3,
        maxAmpacityA: 40,
        temperatureC: 25,
        isBroken: false
      },
      br_rcd_to_mcb_L: {
        id: 'br_rcd_to_mcb_L',
        kind: 'WIRE',
        nodeA: 'n_rcd_L_out',
        nodeB: 'n_mcb_top_wire',
        effectiveResistance: 0.01,
        current: 0,
        color: 'RED',
        role: 'L',
        crossSectionMm2: 2.5,
        lengthMeters: 0.4,
        maxAmpacityA: 20,
        temperatureC: 25,
        isBroken: false
      },
      br_mcb_L: {
        id: 'br_mcb_L',
        kind: 'WIRE',
        nodeA: 'n_mcb_top_internal',
        nodeB: 'n_mcb_bot_internal',
        effectiveResistance: 0.01,
        current: 0,
        color: 'RED',
        role: 'L',
        crossSectionMm2: 2.5,
        lengthMeters: 0.1,
        maxAmpacityA: 20,
        temperatureC: 25,
        isBroken: false
      },
      br_mcb_N: {
        id: 'br_mcb_N',
        kind: 'WIRE',
        nodeA: 'n_mcb_N_out',
        nodeB: 'n_rcd_N_out',
        effectiveResistance: 0.01,
        current: 0,
        color: 'BLUE',
        role: 'N',
        crossSectionMm2: 2.5,
        lengthMeters: 0.4,
        maxAmpacityA: 20,
        temperatureC: 25,
        isBroken: false
      },
      br_phase_to_switch: {
        id: 'br_phase_to_switch',
        kind: 'WIRE',
        nodeA: 'n_mcb_bot_wire',
        nodeB: 'n_sw_L_wire',
        effectiveResistance: 0.03,
        current: 0,
        color: 'RED',
        role: 'L',
        crossSectionMm2: 1.5,
        lengthMeters: 2.5,
        maxAmpacityA: 16,
        temperatureC: 25,
        isBroken: false
      },
      sw_wall: {
        id: 'sw_wall',
        kind: 'SWITCH',
        nodeA: 'n_sw_L_internal',
        nodeB: 'n_sw_1_internal',
        effectiveResistance: 0.01,
        current: 0,
        switchType: 'SINGLE_POLE',
        isClosed: true,
        rClosed: 0.01,
        rOpen: 1e9
      },
      br_switched_return: {
        id: 'br_switched_return',
        kind: 'WIRE',
        nodeA: 'n_sw_1_wire',
        nodeB: 'n_lamp_L',
        effectiveResistance: 0.03,
        current: 0,
        color: 'ORANGE',
        role: 'SWITCHED_RETURN',
        crossSectionMm2: 1.5,
        lengthMeters: 3.0,
        maxAmpacityA: 16,
        temperatureC: 25,
        isBroken: false
      },
      br_lamp: {
        id: 'br_lamp',
        kind: 'LOAD',
        nodeA: 'n_lamp_L',
        nodeB: 'n_lamp_N',
        effectiveResistance: lampNominalR,
        current: 0,
        loadCategory: 'LAMP',
        ratedPowerW: lampPowerW,
        ratedVoltageV: 230,
        nominalResistance: lampNominalR,
        hasMetallicChassis: false,
        actualPowerW: 0,
        operatingRatio: 0
      },
      br_lamp_neutral: {
        id: 'br_lamp_neutral',
        kind: 'WIRE',
        nodeA: 'n_lamp_N',
        nodeB: 'n_mcb_N_out',
        effectiveResistance: 0.03,
        current: 0,
        color: 'BLUE',
        role: 'N',
        crossSectionMm2: 1.5,
        lengthMeters: 3.0,
        maxAmpacityA: 16,
        temperatureC: 25,
        isBroken: false
      },
      br_fault_short: {
        id: 'br_fault_short',
        kind: 'FAULT_BRIDGE',
        nodeA: 'n_lamp_L',
        nodeB: 'n_lamp_N',
        effectiveResistance: 1e9,
        current: 0,
        faultType: 'DIRECT_SHORT',
        isActive: false,
        faultResistance: 0.05
      },
      br_fault_leakage: {
        id: 'br_fault_leakage',
        kind: 'FAULT_BRIDGE',
        nodeA: 'n_lamp_L',
        nodeB: 'n_pe_earth',
        effectiveResistance: 1e9,
        current: 0,
        faultType: 'EARTH_LEAKAGE',
        isActive: false,
        faultResistance: 5000
      }
    },
    mcbs: {
      mcb_main: {
        id: 'mcb_main',
        kind: 'MCB',
        poles: '1P+N',
        curve: 'C',
        ratedCurrentIn: 10,
        state: 'CLOSED',
        tripReason: 'NONE',
        phaseBranchId: 'br_mcb_L',
        neutralBranchId: 'br_mcb_N',
        thermalEnergyAccumulated: 0,
        thermalTripThreshold: 600,
        thermalLoadPercent: 0,
        coolingRateK: 0.05
      }
    },
    rcds: {
      rcd_main: {
        id: 'rcd_main',
        kind: 'RCD',
        rcdType: 'AC',
        ratedCurrentIn: 40,
        sensitivityMa: 30,
        state: 'CLOSED',
        tripReason: 'NONE',
        phaseBranchId: 'br_rcd_L',
        neutralBranchId: 'br_rcd_N',
        measuredResidualCurrentMa: 0,
        tripDelayTimerSec: 0
      }
    }
  };
}

/**
 * دائرة مثال القسم 3 (سخان 2200W مع برغي مرتخٍ tightness: 0.2 وقاطع 16A).
 */
export function createDemoLooseScrewCircuit()               {
  const heaterPowerW = 2200;
  const heaterR = (230 * 230) / heaterPowerW;

  return {
    id: 'demo_loose_screw_circuit',
    ambientTempC: 25,
    timeStepSec: 0.01,
    nodes: {
      n_src_L: { id: 'n_src_L', matrixIndex: 1, expectedRole: 'L', isGroundReference: false, voltage: 230, voltageToEarth: 230, componentId: 'source_1' },
      n_src_N: { id: 'n_src_N', matrixIndex: 0, expectedRole: 'N', isGroundReference: true, voltage: 0, voltageToEarth: 0, componentId: 'source_1' },
      n_load_wire_in: { id: 'n_load_wire_in', matrixIndex: 2, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 229.5, voltageToEarth: 229.5, componentId: 'heater_1' },
      n_load_internal_in: { id: 'n_load_internal_in', matrixIndex: 3, expectedRole: 'SWITCHED_RETURN', isGroundReference: false, voltage: 214.8, voltageToEarth: 214.8, componentId: 'heater_1' }
    },
    terminals: {
      term_heater_L: {
        id: 'term_heater_L',
        componentId: 'heater_1',
        label: 'L_IN',
        wireNodeId: 'n_load_wire_in',
        internalNodeId: 'n_load_internal_in',
        tightness: 0.2,
        isIntermittent: false,
        oxidationFactor: 1.0,
        contactResistance: 2.57,
        current: 0,
        voltageDrop: 0,
        powerLossW: 0,
        temperatureC: 25,
        thermalCapacityJPerC: 15,
        coolingCoeffWPerC: 0.4,
        thermalStatus: 'NORMAL'
      }
    },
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
      br_mcb_L: {
        id: 'br_mcb_L',
        kind: 'WIRE',
        nodeA: 'n_src_L',
        nodeB: 'n_load_wire_in',
        effectiveResistance: 0.02,
        current: 0,
        color: 'RED',
        role: 'L',
        crossSectionMm2: 2.5,
        lengthMeters: 2.0,
        maxAmpacityA: 20,
        temperatureC: 25,
        isBroken: false
      },
      br_heater: {
        id: 'br_heater',
        kind: 'LOAD',
        nodeA: 'n_load_internal_in',
        nodeB: 'n_src_N',
        effectiveResistance: heaterR,
        current: 0,
        loadCategory: 'HEATER',
        ratedPowerW: heaterPowerW,
        ratedVoltageV: 230,
        nominalResistance: heaterR,
        hasMetallicChassis: true,
        chassisNodeId: undefined,
        actualPowerW: 0,
        operatingRatio: 0
      }
    },
    mcbs: {
      mcb_16a: {
        id: 'mcb_16a',
        kind: 'MCB',
        poles: '1P+N',
        curve: 'C',
        ratedCurrentIn: 16,
        state: 'CLOSED',
        tripReason: 'NONE',
        phaseBranchId: 'br_mcb_L',
        thermalEnergyAccumulated: 0,
        thermalTripThreshold: 1200,
        thermalLoadPercent: 0,
        coolingRateK: 0.05
      }
    },
    rcds: {}
  };
}
