             
               
             
             
                                      
import { getActiveStandard } from '../../standards/electricalStandards.js';

function isNodeConnectedToPe(circuit              , startNodeId         )          {
  if (!startNodeId || !circuit.nodes[startNodeId]) return false;

  const visited = new Set        ([startNodeId]);
  const queue           = [startNodeId];

  while (queue.length > 0) {
    const cur = queue.shift() ;
    const node = circuit.nodes[cur];
    if (node && (node.expectedRole === 'PE' || node.isGroundReference)) {
      if (node.expectedRole === 'PE') return true;
    }

    for (const branch of Object.values(circuit.branches)) {
      if (branch.kind === 'WIRE' && !branch.isBroken) {
        let next                = null;
        if (branch.nodeA === cur) next = branch.nodeB;
        else if (branch.nodeB === cur) next = branch.nodeA;

        if (next && !visited.has(next)) {
          visited.add(next);
          if (branch.role === 'PE' || circuit.nodes[next]?.expectedRole === 'PE') {
            return true;
          }
          queue.push(next);
        }
      }
    }
  }

  return false;
}

/**
 * يستنتج أحداث السلامة والأعطال الكهربائية والحرارية من الحالة الحالية للدائرة دون أي تعديل عليها.
 */
export function analyzeSafetyEvents(circuit              , simTimeSec        )                {
  const events                = [];

  // 1) أحداث فصل القواطع MCB
  for (const mcb of Object.values(circuit.mcbs)) {
    if (mcb.state === 'TRIPPED') {
      if (mcb.tripReason === 'MAGNETIC_SHORT_CIRCUIT') {
        events.push({
          code: 'SHORT_CIRCUIT_TRIP',
          severity: 'TRIP',
          componentId: mcb.id,
          timestampSec: simTimeSec,
          message: `فصل القاطع ${mcb.id} مغناطيسياً بسبب دارة قصر.`
        });
      } else if (mcb.tripReason === 'THERMAL_OVERLOAD') {
        events.push({
          code: 'THERMAL_OVERLOAD_TRIP',
          severity: 'TRIP',
          componentId: mcb.id,
          timestampSec: simTimeSec,
          measuredValue: mcb.thermalLoadPercent,
          message: `فصل القاطع ${mcb.id} حرارياً بسبب حمل زائد مستمر.`
        });
      }
    }
  }

  // 2) أحداث فصل القواطع التفاضلية RCD
  for (const rcd of Object.values(circuit.rcds)) {
    if (rcd.state === 'TRIPPED' && rcd.tripReason === 'RCD_EARTH_LEAKAGE') {
      events.push({
        code: 'RCD_EARTH_LEAKAGE_TRIP',
        severity: 'TRIP',
        componentId: rcd.id,
        timestampSec: simTimeSec,
        measuredValue: rcd.measuredResidualCurrentMa,
        message: `فصل التفاضلي ${rcd.id} بسبب تسرب أرضي تجاوز ${rcd.sensitivityMa}mA.`
      });
    }
  }

  // 3) أحداث السخونة وخطر الحريق عند المرابط
  for (const term of Object.values(circuit.terminals)) {
    if (term.thermalStatus === 'FIRE_HAZARD') {
      events.push({
        code: 'FIRE_HAZARD',
        severity: 'CRITICAL',
        componentId: term.componentId || term.id,
        timestampSec: simTimeSec,
        measuredValue: term.temperatureC,
        message: `خطر حريق أو قوس كهربائي في المربط ${term.label} (${term.temperatureC.toFixed(1)}°C).`
      });
    } else if (term.thermalStatus === 'INSULATION_MELT') {
      events.push({
        code: 'INSULATION_MELT',
        severity: 'CRITICAL',
        componentId: term.componentId || term.id,
        timestampSec: simTimeSec,
        measuredValue: term.temperatureC,
        message: `انصهار عازل محتمل في المربط ${term.label} (${term.temperatureC.toFixed(1)}°C).`
      });
    } else if (term.thermalStatus === 'OVERHEAT') {
      events.push({
        code: 'TERMINAL_OVERHEAT',
        severity: 'WARNING',
        componentId: term.componentId || term.id,
        timestampSec: simTimeSec,
        measuredValue: term.temperatureC,
        message: `ارتفاع حرارة المربط ${term.label} (${term.temperatureC.toFixed(1)}°C).`
      });
    }
  }

  // 4) كشف الأخطاء الدلالية في الأحمال: قطع المحايد، ربط على التوالي، فقدان التأريض
  const anyBreakerClosed =
    Object.values(circuit.mcbs).some((b) => b.state === 'CLOSED') ||
    Object.values(circuit.rcds).some((r) => r.state === 'CLOSED');

  const loads               = [];
  for (const br of Object.values(circuit.branches)) {
    if (br.kind === 'LOAD') loads.push(br);
  }

  for (const load of loads) {
    const vA = circuit.nodes[load.nodeA]?.voltageToEarth ?? 0;
    const vB = circuit.nodes[load.nodeB]?.voltageToEarth ?? 0;

    // الحمل مطفأ عملياً لكن أحد طرفيه ما زال تحت الجهد (>= safetyTouchVoltageLimitV) -> قاطع مركّب على المحايد بدل الطور!
    const touchLimitV = getActiveStandard().safetyTouchVoltageLimitV;
    if (anyBreakerClosed && load.operatingRatio < 0.05 && load.actualPowerW < 1 && (vA >= touchLimitV || vB >= touchLimitV)) {
      events.push({
        code: 'HAZARD_LIVE_AT_OFF_LOAD',
        severity: 'CRITICAL',
        componentId: load.id,
        timestampSec: simTimeSec,
        measuredValue: Math.max(vA, vB),
        message: `خطر صعق: الحمل ${load.id} مطفأ لكن الطور (${Math.max(vA, vB).toFixed(0)}V) ما زال واصلاً بسبب قطع المحايد!`
      });
    }

    if (load.hasMetallicChassis && !isNodeConnectedToPe(circuit, load.chassisNodeId)) {
      events.push({
        code: 'MISSING_EARTH_CONNECTION',
        severity: 'WARNING',
        componentId: load.id,
        timestampSec: simTimeSec,
        message: `هيكل معدني غير مؤرّض في الحمل ${load.id}.`
      });
    }
  }

  // كشف حملين مربوطين على التوالي خطأً (ضعف متزامن في نسبة التشغيل ووجود مسار مشترك متسلسل)
  const underpoweredLoads = loads.filter((l) => Math.abs(l.current) > 0.01 && l.operatingRatio > 0.05 && l.operatingRatio < 0.65);
  if (underpoweredLoads.length >= 2) {
    // التحقق من وجود تيار متقارب يمر عبر حملين دون خطأ مربط مرتخٍ
    const anyLooseTerminal = Object.values(circuit.terminals).some((t) => t.tightness < 0.7 && t.voltageDrop > 10);
    if (!anyLooseTerminal) {
      for (let i = 0; i < underpoweredLoads.length; i++) {
        for (let j = i + 1; j < underpoweredLoads.length; j++) {
          const a = underpoweredLoads[i];
          const b = underpoweredLoads[j];
          const diff = Math.abs(Math.abs(a.current) - Math.abs(b.current));
          if (diff < 0.02) {
            events.push({
              code: 'SERIES_LOAD_WARNING',
              severity: 'WARNING',
              componentId: `${a.id},${b.id}`,
              timestampSec: simTimeSec,
              measuredValue: Math.min(a.operatingRatio, b.operatingRatio),
              message: `تحذير توصيل: الحملان ${a.id} و ${b.id} موصولان على التوالي مما يضعف أداءهما.`
            });
            break;
          }
        }
      }
    }
  }

  return events;
}
