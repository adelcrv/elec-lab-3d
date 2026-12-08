import { FreeWorkshopEngine } from '../workshop/workshopEngine.js';
import { getTpPreset } from '../workshop/tpPresets.js';
import { getDeviceCapabilities } from '../workshop/deviceRegistry.js';
import { getComponentWorldPos, routeAllWorkshopWires } from '../workshop/workshopRouter.js';

/**
 * Dynamic Read-Only Inspection Adapter over FreeWorkshopEngine + TP_PRESETS.
 * Eliminates fixedPts & secId===1..3 hardcoding by loading any preset TP 01..TP 06,
 * routing wires cleanly via the unified parametric router, and auto-deriving voltage probe points.
 */
export function createLabReadOnlySession(tpId = 1) {
  const preset = getTpPreset(tpId);
  const engine = new FreeWorkshopEngine();
  engine.loadPreset(preset, true);

  function deriveProbes() {
    const comps = engine.getComponents();
    const compMap = new Map(comps.map((c) => [c.id, c]));
    const terms = engine.getTerminals();
    return terms.map((term) => {
      const comp = compMap.get(term.compId);
      const basePos = comp ? getComponentWorldPos(comp, comps) : [0, 0, 0];
      const worldPos = [
        basePos[0] + (term.localPos?.[0] ?? 0),
        basePos[1] + (term.localPos?.[1] ?? 0),
        basePos[2] + (term.localPos?.[2] ?? 0)
      ];
      return {
        terminalId: term.id,
        nodeId: term.nodeId,
        compId: term.compId,
        label: term.labelAr || term.id,
        worldPos,
        roleHint: term.roleHint
      };
    });
  }

  function routeAllDynamicWires() {
    const comps = engine.getComponents();
    const wires = engine.getWires();
    const termsById = new Map(engine.getTerminals().map((t) => [t.id, t]));
    routeAllWorkshopWires(wires, comps, termsById, (t) => t.worldPos || t.localPos || [0, 0, 0]);
    return wires;
  }

  function toggleInteractiveControl(compId, isSecondary = false) {
    const comp = engine.getComponents().find((c) => c.id === compId);
    if (!comp) return null;
    const caps = getDeviceCapabilities(comp.kind);
    if (!caps.isControlDevice && !caps.isProtection && !caps.isRcd && !caps.isJBox) {
      return null;
    }
    return engine.toggleComponentControl(compId, isSecondary);
  }

  function measureProbePair(probeA, probeB = null) {
    const snap = engine.getLastSnapshot?.();
    const nodes = snap?.circuit?.nodes ?? {};
    const vA = nodes[probeA?.nodeId]?.voltage ?? 0;
    const vB = probeB ? (nodes[probeB.nodeId]?.voltage ?? 0) : 0;
    return {
      vA,
      vB,
      voltageDiff: Math.abs(vA - vB)
    };
  }

  return {
    preset,
    engine,
    isReadOnly: true,
    getProbes: deriveProbes,
    routeAllDynamicWires,
    toggleControl: toggleInteractiveControl,
    setScrewTightness: (termId, tightness) => engine.setTerminalTightness(termId, tightness),
    measureProbePair,
    getTelemetry: () => engine.getTelemetry()
  };
}
