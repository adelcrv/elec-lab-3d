             
               
               
             
            
                                      
import {
  getActiveStandard,
  getCurveMagneticMultiplier
} from '../../standards/electricalStandards.js';

function getMagneticMultiplier(curve              )         {
  return getCurveMagneticMultiplier(curve);
}

/**
 * يحدّث حالة القاطع الحراري-المغناطيسي (MCB) بناءً على تيار فرع الطور:
 * 1) فصل مغناطيسي فوري عند تيار القصر (>= I_mag)
 * 2) تراكم الطاقة الحرارية I²·dt عند تيار الحمل الزائد (> 1.13 * In) وتبريد أسي دونه
 */
export function evaluateMcbBreaker(
  mcb            ,
  circuit              ,
  dtSec        
)       {
  if (mcb.state !== 'CLOSED') {
    if (mcb.thermalEnergyAccumulated > 0) {
      const cooled = mcb.thermalEnergyAccumulated * Math.exp(-Math.max(0.01, mcb.coolingRateK) * dtSec);
      mcb.thermalEnergyAccumulated = cooled < 1e-3 ? 0 : cooled;
      mcb.thermalLoadPercent = mcb.thermalTripThreshold > 0
        ? Math.min(100, (mcb.thermalEnergyAccumulated / mcb.thermalTripThreshold) * 100)
        : 0;
    }
    return;
  }

  const poleIds = [mcb.phaseBranchId, ...(Array.isArray(mcb.extraPhaseBranchIds) ? mcb.extraPhaseBranchIds : [])];
  let currentAbs = 0;
  for (const bid of poleIds) {
    const br = circuit.branches[bid];
    if (br) {
      if (!Number.isFinite(br.current)) return;
      currentAbs = Math.max(currentAbs, Math.abs(br.current));
    }
  }

  // 1) الفصل المغناطيسي الفوري (Short-Circuit Trip)
  const magneticTripA = mcb.ratedCurrentIn * getMagneticMultiplier(mcb.curve);
  if (currentAbs >= magneticTripA) {
    mcb.state = 'TRIPPED';
    mcb.tripReason = 'MAGNETIC_SHORT_CIRCUIT';
    return;
  }

  // 2) النموذج الحراري ثنائي المعدن (Bimetal I²t Overload)
  const nonTripCurrentA = getActiveStandard().breakers.nonTripMultiplier * mcb.ratedCurrentIn;
  if (currentAbs > nonTripCurrentA) {
    const excessSq = currentAbs * currentAbs - nonTripCurrentA * nonTripCurrentA;
    mcb.thermalEnergyAccumulated += excessSq * dtSec;
  } else {
    const k = Math.max(0.01, mcb.coolingRateK);
    mcb.thermalEnergyAccumulated *= Math.exp(-k * dtSec);
    if (mcb.thermalEnergyAccumulated < 1e-3) {
      mcb.thermalEnergyAccumulated = 0;
    }
  }

  const threshold = mcb.thermalTripThreshold > 0 ? mcb.thermalTripThreshold : 1200;
  mcb.thermalLoadPercent = Math.min(100, Math.max(0, (mcb.thermalEnergyAccumulated / threshold) * 100));

  if (mcb.thermalEnergyAccumulated >= threshold) {
    mcb.thermalEnergyAccumulated = threshold;
    mcb.thermalLoadPercent = 100;
    mcb.state = 'TRIPPED';
    mcb.tripReason = 'THERMAL_OVERLOAD';
  }
}

/**
 * يحدّث حالة القاطع التفاضلي (RCD):
 * يحسب الفرق اللحظي |I_L - I_N| بالميلي أمبير ويفصل في أقل من 0.04 ثانية عند تجاوز الحساسية.
 */
export function evaluateRcdBreaker(
  rcd            ,
  circuit              ,
  dtSec        
)       {
  if (rcd.state !== 'CLOSED') {
    rcd.measuredResidualCurrentMa = 0;
    rcd.tripDelayTimerSec = 0;
    return;
  }

  const phaseBranch = circuit.branches[rcd.phaseBranchId];
  const neutralBranch = circuit.branches[rcd.neutralBranchId];
  const iL = phaseBranch ? phaseBranch.current : 0;
  const iN = neutralBranch ? neutralBranch.current : 0;

  if (!Number.isFinite(iL) || !Number.isFinite(iN)) {
    return;
  }

  // مواءمة الإشارة بين خطوط الطور وخط الرجوع في المحايد لقياس التيار المتبقي الفعلي (أحادي أو رباعي الأقطاب)
  const residualMa = Array.isArray(rcd.extraPhaseBranchIds) && rcd.extraPhaseBranchIds.length > 0
    ? Math.abs(
        iL +
        rcd.extraPhaseBranchIds.reduce((sum, bid) => sum + (circuit.branches[bid]?.current ?? 0), 0) +
        iN
      ) * 1000
    : Math.abs(Math.abs(iL) - Math.abs(iN)) * 1000;
  rcd.measuredResidualCurrentMa = residualMa;

  if (residualMa >= rcd.sensitivityMa) {
    rcd.tripDelayTimerSec += dtSec;
    // العتبة الحتمية <= 0.02s لتأمين الفصل الأكيد قبل 0.04s عند أي خطوة زمنية <= 0.01s
    const maxAllowedDelay = residualMa >= rcd.sensitivityMa * 4 ? 0.01 : 0.02;
    if (rcd.tripDelayTimerSec >= maxAllowedDelay) {
      rcd.state = 'TRIPPED';
      rcd.tripReason = 'RCD_EARTH_LEAKAGE';
    }
  } else {
    rcd.tripDelayTimerSec = 0;
  }
}
