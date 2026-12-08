                                                                                 

const MIN_CONTACT_RESISTANCE_OHM = 0.01;
const MIN_HEAT_CAPACITY = 15;
const DEFAULT_COOLING_COEFF = 0.4;

/**
 * يصنّف الحالة الحرارية للمربط حسب العتبات المعيارية المحددة في العقد.
 */
export function classifyThermalStatus(temperatureC        , isArcing = false)                {
  if (isArcing || temperatureC >= 200) {
    return 'FIRE_HAZARD';
  }
  if (temperatureC >= 120) {
    return 'INSULATION_MELT';
  }
  if (temperatureC >= 70) {
    return 'OVERHEAT';
  }
  return 'NORMAL';
}

/**
 * تجزئة حتمية بسيطة لمعرف المربط مع الزمن لمحاكاة التلامس المتقطع دون عشوائية غير قابلة للتكرار.
 */
function deterministicPulse(id        , simTimeSec        )         {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const slot = Math.floor(simTimeSec * 25); // نافذة 40ms
  let x = (hash ^ (slot * 2654435761)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967295;
}

/**
 * القاعدة الإلزامية رقم 2:
 * R_contact = 0.01 + 5.0 * (1 - tightness)^3 * oxidationFactor
 * مع محاكاة تذبذب التلامس المتقطع عند تفعيله.
 */
export function computeContactResistance(
  terminal               ,
  simTimeSec = 0
)                                            {
  const tightness = Math.max(0, Math.min(1, terminal.tightness));
  const oxidation = Math.max(1.0, terminal.oxidationFactor);
  let r = MIN_CONTACT_RESISTANCE_OHM + 5.0 * Math.pow(1 - tightness, 3) * oxidation;

  let isArcing = false;
  if (terminal.isIntermittent && tightness < 0.85) {
    const sample = deterministicPulse(terminal.id, simTimeSec);
    if (sample > 0.72) {
      r *= 4.5 + sample * 8.0;
      isArcing = true;
    } else if (sample < 0.14 && tightness < 0.45) {
      r = 1e6;
      isArcing = true;
    }
  }

  return { resistance: Math.max(MIN_CONTACT_RESISTANCE_OHM, r), isArcing };
}

/**
 * يحدّث المتغيرات الكهربائية والحرارية لمربط البرغي في الخطوة الزمنية الواحدة:
 * P_loss = I² * R_contact
 * dT/dt = (P_loss - k_cool * (T - T_amb)) / C_th
 */
export function updateScrewTerminalThermal(
  terminal               ,
  currentA        ,
  ambientTempC        ,
  dtSec        ,
  isArcing = false
)       {
  const safeI = Number.isFinite(currentA) ? currentA : NaN;
  const safeR = Number.isFinite(terminal.contactResistance) ? terminal.contactResistance : NaN;

  terminal.current = safeI;
  terminal.voltageDrop = Math.abs(safeI) * safeR;
  terminal.powerLossW = safeI * safeI * safeR;

  const capacity = terminal.thermalCapacityJPerC > 0 ? terminal.thermalCapacityJPerC : MIN_HEAT_CAPACITY;
  const cooling = terminal.coolingCoeffWPerC > 0 ? terminal.coolingCoeffWPerC : DEFAULT_COOLING_COEFF;

  const netHeatW = terminal.powerLossW - cooling * (terminal.temperatureC - ambientTempC);
  terminal.temperatureC += (netHeatW / capacity) * dtSec;

  // تسارع بطيء وحتمي للأكسدة عند السخونة المفرطة فوق 95°C
  if (terminal.temperatureC > 95 && Math.abs(safeI) > 0.05 && Number.isFinite(terminal.temperatureC)) {
    const oxGrowth = 0.002 * ((terminal.temperatureC - 95) / 100) * dtSec;
    terminal.oxidationFactor = Math.min(3.5, Math.max(1.0, terminal.oxidationFactor) + oxGrowth);
  }

  terminal.thermalStatus = classifyThermalStatus(terminal.temperatureC, isArcing);
}
