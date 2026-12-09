import type {
  CircuitBranch,
  CircuitModel,
  SafetyEvent,
  SimulationSnapshot,
  VoltageSourceBranch
} from '../types/simulation.types.ts';
import { evaluateMcbBreaker, evaluateRcdBreaker } from './breakers.ts';
import { solveMnaCircuit, type PassiveMnaElement } from './mnaSolver.ts';
import { analyzeSafetyEvents } from './safetyAnalyzer.ts';
import { computeContactResistance, updateScrewTerminalThermal } from './screwTerminal.ts';

const OPEN_CIRCUIT_RESISTANCE_OHM = 1e9;
const MIN_EFFECTIVE_RESISTANCE_OHM = 1e-4;

function cloneCircuit(circuit: CircuitModel): CircuitModel {
  return JSON.parse(JSON.stringify(circuit)) as CircuitModel;
}

function collectOpenBreakerBranches(circuit: CircuitModel): Set<string> {
  const openBranches = new Set<string>();

  for (const mcb of Object.values(circuit.mcbs)) {
    if (mcb.state !== 'CLOSED') {
      openBranches.add(mcb.phaseBranchId);
      if (Array.isArray(mcb.extraPhaseBranchIds)) {
        for (const bid of mcb.extraPhaseBranchIds) {
          openBranches.add(bid);
        }
      }
      if (mcb.neutralBranchId) {
        openBranches.add(mcb.neutralBranchId);
      }
    }
  }

  for (const rcd of Object.values(circuit.rcds)) {
    if (rcd.state !== 'CLOSED') {
      openBranches.add(rcd.phaseBranchId);
      if (Array.isArray(rcd.extraPhaseBranchIds)) {
        for (const bid of rcd.extraPhaseBranchIds) {
          openBranches.add(bid);
        }
      }
      openBranches.add(rcd.neutralBranchId);
    }
  }

  return openBranches;
}

function computeBranchResistance(
  branch: CircuitBranch,
  openBreakerBranches: Set<string>
): number {
  if (openBreakerBranches.has(branch.id)) {
    return OPEN_CIRCUIT_RESISTANCE_OHM;
  }

  switch (branch.kind) {
    case 'VOLTAGE_SOURCE':
      return Math.max(MIN_EFFECTIVE_RESISTANCE_OHM, branch.internalResistance);
    case 'WIRE': {
      if (branch.isBroken) return OPEN_CIRCUIT_RESISTANCE_OHM;
      const alpha = 0.00393;
      const rho20 = 0.01724;
      const baseR = (rho20 * Math.max(0.05, branch.lengthMeters)) / Math.max(0.5, branch.crossSectionMm2);
      const rTemp = baseR * (1 + alpha * (branch.temperatureC - 20));
      return Math.max(MIN_EFFECTIVE_RESISTANCE_OHM, rTemp);
    }
    case 'SWITCH':
      return branch.isClosed
        ? Math.max(MIN_EFFECTIVE_RESISTANCE_OHM, branch.rClosed)
        : Math.max(1e6, branch.rOpen);
    case 'LOAD': {
      const calcNominal =
        branch.ratedPowerW > 0
          ? (branch.ratedVoltageV * branch.ratedVoltageV) / branch.ratedPowerW
          : branch.nominalResistance;
      if (!Number.isFinite(branch.nominalResistance) || branch.nominalResistance <= 0) {
        branch.nominalResistance = calcNominal;
      }
      return Math.max(MIN_EFFECTIVE_RESISTANCE_OHM, branch.nominalResistance);
    }
    case 'FAULT_BRIDGE':
      return branch.isActive
        ? Math.max(MIN_EFFECTIVE_RESISTANCE_OHM, branch.faultResistance)
        : OPEN_CIRCUIT_RESISTANCE_OHM;
  }
}

/**
 * القاعدة الإلزامية رقم 3 (Runtime Guards):
 * التحقق من أن جميع القيم الفيزيائية المحسوبة أرقام منتهية دون NaN أو Infinity.
 */
function validateCircuitFinite(circuit: CircuitModel): boolean {
  for (const node of Object.values(circuit.nodes)) {
    if (!Number.isFinite(node.voltage) || !Number.isFinite(node.voltageToEarth)) {
      return false;
    }
  }

  for (const term of Object.values(circuit.terminals)) {
    if (
      !Number.isFinite(term.tightness) ||
      !Number.isFinite(term.oxidationFactor) ||
      !Number.isFinite(term.contactResistance) ||
      !Number.isFinite(term.current) ||
      !Number.isFinite(term.voltageDrop) ||
      !Number.isFinite(term.powerLossW) ||
      !Number.isFinite(term.temperatureC)
    ) {
      return false;
    }
  }

  for (const br of Object.values(circuit.branches)) {
    if (!Number.isFinite(br.effectiveResistance) || !Number.isFinite(br.current)) {
      return false;
    }
    if (br.kind === 'LOAD') {
      if (!Number.isFinite(br.actualPowerW) || !Number.isFinite(br.operatingRatio)) {
        return false;
      }
    } else if (br.kind === 'WIRE') {
      if (!Number.isFinite(br.temperatureC)) {
        return false;
      }
    }
  }

  for (const mcb of Object.values(circuit.mcbs)) {
    if (!Number.isFinite(mcb.thermalEnergyAccumulated) || !Number.isFinite(mcb.thermalLoadPercent)) {
      return false;
    }
  }

  for (const rcd of Object.values(circuit.rcds)) {
    if (!Number.isFinite(rcd.measuredResidualCurrentMa) || !Number.isFinite(rcd.tripDelayTimerSec)) {
      return false;
    }
  }

  return true;
}

export class ElectricalSimulationEngine {
  private circuit: CircuitModel;
  private simTimeSec = 0;
  private lastEvents: SafetyEvent[] = [];
  private isConverged = true;

  constructor(initialCircuit: CircuitModel) {
    this.circuit = cloneCircuit(initialCircuit);
  }

  getCircuit(): CircuitModel {
    return this.circuit;
  }

  getSnapshot(): SimulationSnapshot {
    return {
      simTimeSec: this.simTimeSec,
      isConverged: this.isConverged,
      circuit: cloneCircuit(this.circuit),
      activeEvents: [...this.lastEvents]
    };
  }

  setTerminalTightness(terminalId: string, tightness: number, isIntermittent?: boolean): void {
    const term = this.circuit.terminals[terminalId];
    if (!term) return;
    term.tightness = Math.max(0, Math.min(1, tightness));
    if (typeof isIntermittent === 'boolean') {
      term.isIntermittent = isIntermittent;
    }
  }

  setSwitchClosed(branchId: string, isClosed: boolean): void {
    const br = this.circuit.branches[branchId];
    if (br && br.kind === 'SWITCH') {
      br.isClosed = isClosed;
    }
  }

  setMcbClosed(mcbId: string, closed: boolean): void {
    const mcb = this.circuit.mcbs[mcbId];
    if (!mcb) return;
    if (closed) {
      mcb.state = 'CLOSED';
      mcb.tripReason = 'NONE';
    } else {
      mcb.state = 'OPEN';
      mcb.tripReason = 'MANUAL_OFF';
    }
  }

  setRcdClosed(rcdId: string, closed: boolean): void {
    const rcd = this.circuit.rcds[rcdId];
    if (!rcd) return;
    if (closed) {
      rcd.state = 'CLOSED';
      rcd.tripReason = 'NONE';
      rcd.tripDelayTimerSec = 0;
    } else {
      rcd.state = 'OPEN';
      rcd.tripReason = 'MANUAL_OFF';
    }
  }

  setFaultBridgeActive(branchId: string, isActive: boolean, faultResistance?: number): void {
    const br = this.circuit.branches[branchId];
    if (br && br.kind === 'FAULT_BRIDGE') {
      br.isActive = isActive;
      if (typeof faultResistance === 'number' && Number.isFinite(faultResistance) && faultResistance > 0) {
        br.faultResistance = faultResistance;
      }
    }
  }

  /**
   * ينفّذ خطوة محاكاة زمنية واحدة بالاستناد إلى timeStepSec أو dt الممرر.
   */
  step(customDtSec?: number): SimulationSnapshot {
    const dtSec = customDtSec ?? this.circuit.timeStepSec;
    if (!Number.isFinite(dtSec) || dtSec <= 0) {
      this.isConverged = false;
      return this.getSnapshot();
    }

    const terminalArcing = new Map<string, boolean>();
    const prevOpenCount = collectOpenBreakerBranches(this.circuit).size;

    const runSolvePass = (updateThermal: boolean): boolean => {
      const openBreakerBranches = collectOpenBreakerBranches(this.circuit);
      const passiveElements: PassiveMnaElement[] = [];
      const voltageSources: VoltageSourceBranch[] = [];

      // 1) نمذجة جميع البراغي كأفرع تسلسلية دقيقة (Dual-Node Terminal Pattern)
      for (const term of Object.values(this.circuit.terminals)) {
        const { resistance, isArcing } = computeContactResistance(term, this.simTimeSec);
        term.contactResistance = resistance;
        terminalArcing.set(term.id, isArcing);
        passiveElements.push({
          id: `term:${term.id}`,
          nodeA: term.wireNodeId,
          nodeB: term.internalNodeId,
          resistance
        });
      }

      // 2) تحضير أفرع الدائرة لمصفوفة MNA (أقطاب القواطع المفتوحة تُعامل كفجوة عزل حقيقية بلا تسرّب 115V)
      for (const br of Object.values(this.circuit.branches)) {
        const r = computeBranchResistance(br, openBreakerBranches);
        br.effectiveResistance = r;
        if (openBreakerBranches.has(br.id)) {
          continue;
        }
        if (br.kind === 'VOLTAGE_SOURCE') {
          voltageSources.push(br);
        } else {
          passiveElements.push({
            id: `br:${br.id}`,
            nodeA: br.nodeA,
            nodeB: br.nodeB,
            resistance: r
          });
        }
      }

      const solved = solveMnaCircuit(this.circuit, passiveElements, voltageSources);
      if (!solved.converged) {
        return false;
      }

      // إيجاد جهد عقدة الأرضي PE إن وُجدت لحساب voltageToEarth بدقة
      const peNode = Object.values(this.circuit.nodes).find((n) => n.expectedRole === 'PE');
      const peVoltage = peNode ? (solved.nodeVoltages[peNode.id] ?? 0) : 0;

      for (const node of Object.values(this.circuit.nodes)) {
        const v = solved.nodeVoltages[node.id] ?? 0;
        node.voltage = v;
        node.voltageToEarth = Math.abs(v - peVoltage);
      }

      for (const br of Object.values(this.circuit.branches)) {
        if (br.kind === 'VOLTAGE_SOURCE') {
          br.current = solved.sourceCurrents[br.id] ?? 0;
        } else {
          br.current = solved.passiveCurrents[`br:${br.id}`] ?? 0;
          if (br.kind === 'LOAD') {
            const vA = solved.nodeVoltages[br.nodeA] ?? 0;
            const vB = solved.nodeVoltages[br.nodeB] ?? 0;
            const vDrop = Math.abs(vA - vB);
            br.actualPowerW = (vDrop * vDrop) / br.effectiveResistance;
            br.operatingRatio = br.ratedPowerW > 0 ? br.actualPowerW / br.ratedPowerW : 0;
          } else if (br.kind === 'WIRE' && updateThermal) {
            const wirePower = br.current * br.current * br.effectiveResistance;
            const cooling = 0.35 * Math.max(0.2, br.lengthMeters) * (br.temperatureC - this.circuit.ambientTempC);
            const cap = Math.max(5, 8 * Math.max(0.2, br.lengthMeters) * (br.crossSectionMm2 / 1.5));
            br.temperatureC += ((wirePower - cooling) / cap) * dtSec;
          }
        }
      }

      for (const term of Object.values(this.circuit.terminals)) {
        const iTerm = solved.passiveCurrents[`term:${term.id}`] ?? 0;
        if (updateThermal) {
          updateScrewTerminalThermal(
            term,
            iTerm,
            this.circuit.ambientTempC,
            dtSec,
            terminalArcing.get(term.id) ?? false
          );
        } else {
          term.current = iTerm;
          term.voltageDrop = Math.abs(iTerm) * term.contactResistance;
          term.powerLossW = iTerm * iTerm * term.contactResistance;
        }
      }

      return true;
    };

    const okFirst = runSolvePass(true);
    if (!okFirst) {
      this.isConverged = false;
      return this.getSnapshot();
    }

    this.simTimeSec = Number((this.simTimeSec + dtSec).toFixed(6));

    // تقييم القواطع والحماية قبل حسم الحالة النهائية للخطوة
    for (const mcb of Object.values(this.circuit.mcbs)) {
      evaluateMcbBreaker(mcb, this.circuit, dtSec);
    }
    for (const rcd of Object.values(this.circuit.rcds)) {
      evaluateRcdBreaker(rcd, this.circuit, dtSec);
    }

    // إذا فصل قاطع خلال هذه الخطوة، نعيد حل الشبكة فوراً لتعكس اللقطة انقطاع الجهد الفعلي دون تحديث مزدوج للحرارة
    const nextOpenCount = collectOpenBreakerBranches(this.circuit).size;
    if (nextOpenCount !== prevOpenCount) {
      const okPostTrip = runSolvePass(false);
      if (!okPostTrip) {
        this.isConverged = false;
        return this.getSnapshot();
      }
    }

    // فحص الحراسة الرقمية قبل تسليم اللقطة للواجهة
    if (!validateCircuitFinite(this.circuit)) {
      this.isConverged = false;
      return this.getSnapshot();
    }

    this.isConverged = true;
    this.lastEvents = analyzeSafetyEvents(this.circuit, this.simTimeSec);
    return this.getSnapshot();
  }

  /**
   * تشغيل عدة خطوات متتالية للوصول السريع إلى الحالة المستقرة أو اختبار أزمنة الفصل.
   */
  runSteps(count: number, customDtSec?: number): SimulationSnapshot {
    let snap = this.getSnapshot();
    for (let i = 0; i < count; i++) {
      snap = this.step(customDtSec);
      if (!snap.isConverged) break;
    }
    return snap;
  }
}
