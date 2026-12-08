/**
 * International & Regional Electrical Engineering Standards Profiles
 * Supports hot-switching between NF C 15-100 (default residential) and IEC 60364.
 */

export const ELECTRICAL_STANDARDS = Object.freeze({
  NF_C_15_100: Object.freeze({
    code: 'NF_C_15_100',
    displayName: 'NF C 15-100',
    titleAr: 'المعيار الفرنسي NF C 15-100',
    titleFr: 'Norme NF C 15-100',
    nominalSingleV: 230,
    nominalThreeV: 400,
    frequencyHz: 50,
    safetyTouchVoltageLimitV: 50,
    rcdDefaultSensitivityMa: 30,
    rcdMaxTripTimeSec: 0.04,
    copper: Object.freeze({
      rho20OhmMm2PerM: 0.01724,
      tempCoeffAlphaPerC: 0.00393,
      referenceTempC: 20
    }),
    thermalThresholdsC: Object.freeze({
      overheatC: 70,
      insulationMeltC: 120,
      fireHazardC: 200
    }),
    breakers: Object.freeze({
      nonTripMultiplier: 1.13,
      curves: Object.freeze({
        B: Object.freeze({ minMult: 3, maxMult: 5, midpointMult: 4.0 }),
        C: Object.freeze({ minMult: 5, maxMult: 10, midpointMult: 7.5 }),
        D: Object.freeze({ minMult: 10, maxMult: 20, midpointMult: 14.0 })
      })
    }),
    conductors: Object.freeze([
      Object.freeze({ mm2: 1.5, maxAmps: 16, radius3D: 1.15, industrial: false }),
      Object.freeze({ mm2: 2.5, maxAmps: 20, radius3D: 1.38, industrial: false }),
      Object.freeze({ mm2: 4, maxAmps: 25, radius3D: 1.65, industrial: true }),
      Object.freeze({ mm2: 6, maxAmps: 32, radius3D: 1.95, industrial: true }),
      Object.freeze({ mm2: 10, maxAmps: 45, radius3D: 2.32, industrial: true })
    ])
  }),

  IEC_60364: Object.freeze({
    code: 'IEC_60364',
    displayName: 'IEC 60364',
    titleAr: 'المعيار الدولي IEC 60364',
    titleFr: 'Norme IEC 60364',
    nominalSingleV: 230,
    nominalThreeV: 400,
    frequencyHz: 50,
    safetyTouchVoltageLimitV: 50,
    rcdDefaultSensitivityMa: 30,
    rcdMaxTripTimeSec: 0.04,
    copper: Object.freeze({
      rho20OhmMm2PerM: 0.01724,
      tempCoeffAlphaPerC: 0.00393,
      referenceTempC: 20
    }),
    thermalThresholdsC: Object.freeze({
      overheatC: 70,
      insulationMeltC: 120,
      fireHazardC: 200
    }),
    breakers: Object.freeze({
      nonTripMultiplier: 1.13,
      curves: Object.freeze({
        B: Object.freeze({ minMult: 3, maxMult: 5, midpointMult: 4.0 }),
        C: Object.freeze({ minMult: 5, maxMult: 10, midpointMult: 7.5 }),
        D: Object.freeze({ minMult: 10, maxMult: 20, midpointMult: 14.0 })
      })
    }),
    conductors: Object.freeze([
      Object.freeze({ mm2: 1.5, maxAmps: 16, radius3D: 1.15, industrial: false }),
      Object.freeze({ mm2: 2.5, maxAmps: 21, radius3D: 1.38, industrial: false }),
      Object.freeze({ mm2: 4, maxAmps: 28, radius3D: 1.65, industrial: true }),
      Object.freeze({ mm2: 6, maxAmps: 36, radius3D: 1.95, industrial: true }),
      Object.freeze({ mm2: 10, maxAmps: 50, radius3D: 2.32, industrial: true })
    ])
  })
});

let activeStandardCode = 'NF_C_15_100';

export function getActiveStandard(code = activeStandardCode) {
  return ELECTRICAL_STANDARDS[code] ?? ELECTRICAL_STANDARDS.NF_C_15_100;
}

export function setActiveStandard(code) {
  if (ELECTRICAL_STANDARDS[code]) {
    activeStandardCode = code;
  }
  return getActiveStandard();
}

export function getConductorAmpacity(mm2, standardCode = activeStandardCode) {
  const std = getActiveStandard(standardCode);
  const match = std.conductors.find((c) => c.mm2 === mm2);
  if (match) return match.maxAmps;
  for (let i = std.conductors.length - 1; i >= 0; i--) {
    if (mm2 >= std.conductors[i].mm2) return std.conductors[i].maxAmps;
  }
  return std.conductors[0].maxAmps;
}

export function getCurveMagneticMultiplier(curve, standardCode = activeStandardCode) {
  const std = getActiveStandard(standardCode);
  return std.breakers.curves[curve]?.midpointMult ?? std.breakers.curves.C.midpointMult;
}

export function classifyTemperatureByStandard(temperatureC, isArcing = false, standardCode = activeStandardCode) {
  const th = getActiveStandard(standardCode).thermalThresholdsC;
  if (isArcing || temperatureC >= th.fireHazardC) return 'FIRE_HAZARD';
  if (temperatureC >= th.insulationMeltC) return 'INSULATION_MELT';
  if (temperatureC >= th.overheatC) return 'OVERHEAT';
  return 'NORMAL';
}
