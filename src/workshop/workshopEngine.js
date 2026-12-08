import { ElectricalSimulationEngine } from '../core-js/engine/simulationEngine.js';
import { runComplianceCheck } from './complianceEngine.js';
import {
  buildTerminalsForComponent,
  computeAutoWireWaypoints,
  getComponentWorldPos,
  routeAllWorkshopWires,
  routeWireWithVias,
  slideWireSegmentOrtho,
  splitWireSegmentForBend
} from './workshopRouter.js';
import {
  DIN_TOTAL_SLOTS,
  EARTH_RAIL_SLOTS,
  FIELD_RAIL_SLOTS,
  getCatalogItem,
  MAX_DIN_CIRCUIT_DEVICES,
  WIRE_DIAMETER_OPTIONS
} from './workshopTypes.js';

function ampacityForMm2(mm2) {
  return WIRE_DIAMETER_OPTIONS.find((d) => d.mm2 === mm2)?.maxAmps ?? 16;
}

function toCoreWireColor(col) {
  if (col === 'GREY') return 'BLACK';
  return col;
}

export class FreeWorkshopEngine {
  constructor(initialSupplyMode = 'single_230v') {
    this.supplyMode = initialSupplyMode;
    this.components = [];
    this.wires = [];
    this.tightnessMap = {};
    this.terminalsById = new Map();
    this.simEngine = null;
    this.lastTelemetry = null;
    this.lastRejectReason = null;
    this.compSeq = 1;
    this.wireSeq = 1;
    this.momentaryTimers = new Map();
    this.initDefaults();
  }

  createCompRecord(id, kind, label, slotIndex, attachedToId) {
    const def = getCatalogItem(kind);
    const mountZone = def?.mountZone ?? (kind === 'busbar_pe' ? 'earth_rail' : 'field_rail_1');
    const slotWidth = def?.slotWidth ?? (kind === 'rcd_main' ? 2 : kind === 'rcd_4p' ? 4 : 1);
    const comp = {
      id,
      kind,
      label,
      mountZone,
      slotIndex,
      slotWidth,
      attachedToId,
      ratingA: def?.defaultRatingA ?? 16,
      isClosed:
        kind === 'rcd_main' ||
        kind === 'rcd_4p' ||
        kind === 'pushbutton_nc' ||
        kind === 'emergency_stop',
      secondaryClosed: false,
      tripped: false,
      delaySec: def?.defaultDelaySec ?? 3,
      energizedTimerSec: 0,
      prevCoilEnergized: false,
      plugLoadActive: false,
      lidOpen: true,
      activatedGrommets: [],
      terminals: []
    };
    comp.terminals = buildTerminalsForComponent(comp);
    return comp;
  }

  initDefaults() {
    const rcdKind = this.supplyMode === 'three_400v' ? 'rcd_4p' : 'rcd_main';
    const rcdLabel = this.supplyMode === 'three_400v' ? 'تفاضلي 4P (40A/30mA)' : 'التفاضلي الرئيسي 40A/30mA';
    const rcd = this.createCompRecord('rcd_main', rcdKind, rcdLabel, 0);
    const pe = this.createCompRecord('busbar_pe', 'busbar_pe', 'مجمع التأريض PE', 1);
    this.components = [rcd, pe];
    this.wires = [];
    this.tightnessMap = {};
    this.momentaryTimers.clear();
    this.compSeq = 1;
    this.wireSeq = 1;
    this.lastRejectReason = null;
    this.refreshTerminalsAndSim();
  }

  resetWorkshop() {
    this.initDefaults();
  }

  loadPreset(preset, includeSolutionWires = false) {
    if (!preset) return;
    this.supplyMode = preset.supplyMode || 'single_230v';
    this.components = [];
    this.wires = [];
    this.tightnessMap = {};
    this.momentaryTimers.clear();
    this.compSeq = 20;
    this.wireSeq = 1;
    this.lastRejectReason = null;

    for (const spec of preset.components || []) {
      const def = getCatalogItem(spec.kind);
      const comp = this.createCompRecord(
        spec.id,
        spec.kind,
        spec.label || def?.shortAr || spec.kind,
        spec.slotIndex ?? 0,
        spec.attachedToId
      );
      if (spec.ratingA !== undefined) comp.ratingA = spec.ratingA;
      if (spec.delaySec !== undefined) comp.delaySec = spec.delaySec;
      if (spec.isClosed !== undefined) comp.isClosed = Boolean(spec.isClosed);
      if (spec.lidOpen !== undefined) comp.lidOpen = Boolean(spec.lidOpen);
      if (spec.plugLoadActive !== undefined) comp.plugLoadActive = Boolean(spec.plugLoadActive);
      this.components.push(comp);
    }

    this.refreshTerminalsAndSim();

    if (includeSolutionWires && Array.isArray(preset.solutionWires)) {
      for (const ws of preset.solutionWires) {
        this.addWire(ws.from, ws.to, ws.color, ws.mm2 ?? 1.5, ws.role);
      }
    }
  }

  getSupplyMode() {
    return this.supplyMode;
  }

  getLastRejectReason() {
    return this.lastRejectReason;
  }

  setSupplyMode(mode) {
    if (this.supplyMode === mode) return;
    this.supplyMode = mode;
    const defaultRcd = this.components.find((c) => c.id === 'rcd_main');
    if (defaultRcd) {
      const nextKind = mode === 'three_400v' ? 'rcd_4p' : 'rcd_main';
      if (nextKind === 'rcd_4p') {
        const occupiedNear = this.components.some(
          (c) =>
            c.mountZone === 'din_rail' &&
            c.kind !== 'busbar_pe' &&
            c.id !== 'rcd_main' &&
            c.slotIndex < defaultRcd.slotIndex + 4 &&
            defaultRcd.slotIndex < c.slotIndex + c.slotWidth
        );
        if (occupiedNear) {
          this.refreshTerminalsAndSim();
          return;
        }
      }
      const nextRcd = this.createCompRecord(
        'rcd_main',
        nextKind,
        mode === 'three_400v' ? 'تفاضلي 4P (40A/30mA)' : 'التفاضلي الرئيسي 40A/30mA',
        defaultRcd.slotIndex
      );
      nextRcd.isClosed = defaultRcd.isClosed;
      this.components = this.components.map((c) => (c.id === 'rcd_main' ? nextRcd : c));
      const validIds = new Set();
      this.components.forEach((c) => c.terminals.forEach((t) => validIds.add(t.id)));
      this.wires = this.wires.filter((w) => validIds.has(w.fromTerminalId) && validIds.has(w.toTerminalId));
    }
    this.refreshTerminalsAndSim();
  }

  getComponents() {
    return this.components;
  }

  getDinDeviceCount() {
    return this.components.filter((c) => c.mountZone === 'din_rail' && c.kind !== 'busbar_pe').length;
  }

  getWires() {
    return this.wires;
  }

  getTerminals() {
    return Array.from(this.terminalsById.values());
  }

  getTerminalById(id) {
    return this.terminalsById.get(id);
  }

  getTerminalTightness(termId) {
    return this.tightnessMap[termId] ?? 1;
  }

  setTerminalTightness(termId, tightness) {
    const val = Math.max(0, Math.min(1, tightness));
    this.tightnessMap[termId] = val;
    try {
      this.simEngine.setTerminalTightness(termId, val);
    } catch (_) {}
  }

  getTerminalWorldPos(term) {
    const comp = this.components.find((c) => c.id === term.componentId);
    if (!comp) return term.localPos;
    const base = getComponentWorldPos(comp, this.components);
    return [base[0] + term.localPos[0], base[1] + term.localPos[1], base[2] + term.localPos[2]];
  }

  canPlaceAt(kind, slotIndex, attachedToId, ignoreComponentId = null) {
    this.lastRejectReason = null;
    const def = getCatalogItem(kind);
    if (!def) return false;

    if (def.mountZone === 'din_rail') {
      if (!ignoreComponentId && this.getDinDeviceCount() >= MAX_DIN_CIRCUIT_DEVICES) {
        this.lastRejectReason = `الحد الأقصى على سكة DIN هو ${MAX_DIN_CIRCUIT_DEVICES} أجهزة`;
        return false;
      }
      if (slotIndex < 0 || slotIndex + def.slotWidth > DIN_TOTAL_SLOTS) return false;
      return !this.components.some((c) => {
        if (c.id === ignoreComponentId) return false;
        if (c.mountZone !== 'din_rail' || c.kind === 'busbar_pe') return false;
        return slotIndex < c.slotIndex + c.slotWidth && slotIndex + def.slotWidth > c.slotIndex;
      });
    }

    if (def.mountZone === 'earth_rail') {
      if (slotIndex < 0 || slotIndex >= EARTH_RAIL_SLOTS) return false;
      return !this.components.some((c) => c.id !== ignoreComponentId && c.mountZone === 'earth_rail' && c.slotIndex === slotIndex);
    }

    if (def.mountZone === 'field_rail_1' || def.mountZone === 'field_rail_2') {
      if (slotIndex < 0 || slotIndex + def.slotWidth > FIELD_RAIL_SLOTS) return false;
      return !this.components.some((c) => {
        if (c.id === ignoreComponentId) return false;
        if (c.mountZone !== def.mountZone) return false;
        return slotIndex < c.slotIndex + c.slotWidth && slotIndex + def.slotWidth > c.slotIndex;
      });
    }

    if (def.mountZone === 'contactor_bottom' || def.mountZone === 'contactor_top') {
      const parent = this.components.find((c) => c.id === attachedToId && c.kind === 'contactor_3p');
      if (!parent) return false;
      return !this.components.some(
        (c) => c.id !== ignoreComponentId && c.mountZone === def.mountZone && c.attachedToId === attachedToId
      );
    }

    return false;
  }

  canMoveTo(componentId, slotIndex, attachedToId) {
    const comp = this.components.find((c) => c.id === componentId);
    if (!comp) return false;
    return this.canPlaceAt(comp.kind, slotIndex, attachedToId, componentId);
  }

  moveComponent(componentId, slotIndex, attachedToId) {
    const comp = this.components.find((c) => c.id === componentId);
    if (!comp) return false;
    if (!this.canMoveTo(componentId, slotIndex, attachedToId)) return false;
    comp.slotIndex = slotIndex;
    if (attachedToId !== undefined) comp.attachedToId = attachedToId;
    this.refreshTerminalsAndSim();
    return true;
  }

  addComponent(kind, slotIndex, attachedToId) {
    if (!this.canPlaceAt(kind, slotIndex, attachedToId)) return null;
    const def = getCatalogItem(kind);
    const id = `${kind}_${this.compSeq++}`;
    const comp = this.createCompRecord(id, kind, def.shortAr, slotIndex, attachedToId);
    this.components.push(comp);
    if (kind === 'rcd_4p') {
      this.supplyMode = 'three_400v';
    }
    this.refreshTerminalsAndSim();
    return comp;
  }

  removeComponent(componentId) {
    const target = this.components.find((c) => c.id === componentId);
    if (!target) return false;

    const toRemove = new Set([componentId]);
    this.components.forEach((c) => {
      if (c.attachedToId === componentId) toRemove.add(c.id);
    });

    const termIdsToRemove = new Set();
    this.components.forEach((c) => {
      if (toRemove.has(c.id)) {
        c.terminals.forEach((t) => termIdsToRemove.add(t.id));
      }
    });

    this.components = this.components.filter((c) => !toRemove.has(c.id));
    this.wires = this.wires.filter((w) => !termIdsToRemove.has(w.fromTerminalId) && !termIdsToRemove.has(w.toTerminalId));
    this.refreshTerminalsAndSim();
    return true;
  }

  setComponentRating(componentId, ratingA) {
    const comp = this.components.find((c) => c.id === componentId);
    if (!comp) return;
    comp.ratingA = ratingA;
    this.refreshTerminalsAndSim();
  }

  setComponentDelay(componentId, delaySec) {
    const comp = this.components.find((c) => c.id === componentId);
    if (!comp) return;
    comp.delaySec = delaySec;
    this.refreshTerminalsAndSim();
  }

  toggleRcdTest(componentId) {
    const rcd = componentId
      ? this.components.find((c) => c.id === componentId && (c.kind === 'rcd_main' || c.kind === 'rcd_4p'))
      : this.components.find((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
    if (!rcd) return 'لا يوجد قاطع تفاضلي';
    if (!rcd.isClosed || rcd.tripped) return 'التفاضلي مفصول بالفعل — أعد تشغيل الذراع';
    rcd.isClosed = false;
    rcd.tripped = true;
    this.refreshTerminalsAndSim();
    return 'اختبار التفاضلي 30mA: فصل فوري سليم!';
  }

  toggleComponentControl(componentId, secondary = false) {
    const comp = this.components.find((c) => c.id === componentId);
    if (!comp) return null;

    if (comp.kind === 'jbox_small' || comp.kind === 'jbox_medium' || comp.kind === 'jbox_large') {
      comp.lidOpen = !comp.lidOpen;
      return comp.lidOpen ? 'تم فتح غطاء علبة التفرع' : 'تم إغلاق غطاء علبة التفرع';
    }

    if (comp.kind === 'rcd_main' || comp.kind === 'rcd_4p' || comp.kind === 'mcb_1pn' || comp.kind === 'mcb_3p') {
      if (comp.tripped) {
        comp.tripped = false;
        comp.isClosed = true;
      } else {
        comp.isClosed = !comp.isClosed;
      }
      this.refreshTerminalsAndSim();
      return `${comp.label}: ${comp.isClosed ? 'مغلق (ON)' : 'مفتوح (OFF)'}`;
    }

    if (comp.kind === 'switch_simple') {
      comp.isClosed = !comp.isClosed;
      this.refreshTerminalsAndSim();
      return `${comp.label}: ${comp.isClosed ? 'تشغيل' : 'إيقاف'}`;
    }

    if (comp.kind === 'switch_double') {
      if (secondary) comp.secondaryClosed = !comp.secondaryClosed;
      else comp.isClosed = !comp.isClosed;
      this.refreshTerminalsAndSim();
      return `${comp.label}: ${comp.isClosed ? 'Z1 تشغيل' : 'Z1 إيقاف'} / ${comp.secondaryClosed ? 'Z2 تشغيل' : 'Z2 إيقاف'}`;
    }

    if (comp.kind === 'switch_va_et_vient') {
      comp.isClosed = !comp.isClosed;
      this.refreshTerminalsAndSim();
      return `${comp.label}: مبدل ${comp.isClosed ? 'ممر 1' : 'ممر 2'}`;
    }

    if (comp.kind === 'emergency_stop') {
      comp.isClosed = !comp.isClosed;
      this.refreshTerminalsAndSim();
      return comp.isClosed ? 'تحرير زر التوقف الطارئ (11-12 مغلق)' : 'إيقاف طارئ مفعل! (11-12 مفتوح)';
    }

    if (comp.kind === 'pushbutton_no') {
      comp.isClosed = true;
      this.momentaryTimers.set(comp.id, 0.55);
      this.refreshTerminalsAndSim();
      return 'ضغط زر التشغيل NO (لحظي)';
    }

    if (comp.kind === 'pushbutton_nc') {
      comp.isClosed = false;
      this.momentaryTimers.set(comp.id, 0.55);
      this.refreshTerminalsAndSim();
      return 'ضغط زر الإيقاف NC (لحظي)';
    }

    if (comp.kind === 'socket_2pt') {
      comp.plugLoadActive = !comp.plugLoadActive;
      this.refreshTerminalsAndSim();
      return comp.plugLoadActive ? 'تم توصيل حمل اختباري بالمأخذ (~2.5A)' : 'تم فصل الحمل عن المأخذ';
    }

    if (comp.kind === 'telerupteur') {
      comp.isClosed = !comp.isClosed;
      this.refreshTerminalsAndSim();
      return `${comp.label}: ${comp.isClosed ? 'تعشيق يدوي (I ON)' : 'فصل يدوي (O OFF)'}`;
    }

    if (comp.kind === 'minuterie') {
      if (comp.secondaryClosed) {
        comp.secondaryClosed = false;
        comp.energizedTimerSec = 0;
      } else if (comp.energizedTimerSec > 0) {
        comp.secondaryClosed = true;
        comp.energizedTimerSec = 0;
      } else {
        comp.energizedTimerSec = comp.delaySec || 6;
      }
      this.refreshTerminalsAndSim();
      return comp.secondaryClosed
        ? `${comp.label}: وضع التشغيل الدائم (MAN 💡)`
        : comp.energizedTimerSec > 0
          ? `${comp.label}: بدء العدّ التنازلي (${comp.delaySec || 6}s ⏱️)`
          : `${comp.label}: الوضع التلقائي (AUTO)`;
    }

    if (comp.kind === 'thermal_relay_lrd') {
      comp.tripped = !comp.tripped;
      this.refreshTerminalsAndSim();
      return comp.tripped
        ? 'المرحل الحراري LRD: عطل/اختبار (95-96 مفتوح، 97-98 مغلق)'
        : 'إعادة ضبط المرحل الحراري LRD (95-96 مغلق)';
    }

    return null;
  }

  toggleJBoxGrommet(compId, grommetKey, forceOpen = null) {
    const comp = this.components.find((c) => c.id === compId);
    if (!comp || !comp.kind?.startsWith('jbox_') || !grommetKey) return null;
    if (!Array.isArray(comp.activatedGrommets)) comp.activatedGrommets = [];
    const idx = comp.activatedGrommets.indexOf(grommetKey);
    const shouldOpen = forceOpen === null ? idx < 0 : Boolean(forceOpen);
    if (shouldOpen && idx < 0) {
      comp.activatedGrommets.push(grommetKey);
    } else if (!shouldOpen && idx >= 0) {
      comp.activatedGrommets.splice(idx, 1);
      for (const w of this.wires) {
        const fc = this.terminalsById.get(w.fromTerminalId)?.componentId;
        const tc = this.terminalsById.get(w.toTerminalId)?.componentId;
        if (fc === compId && w.fromGrommetKey === grommetKey) w.fromGrommetKey = null;
        if (tc === compId && w.toGrommetKey === grommetKey) w.toGrommetKey = null;
      }
    }
    this.refreshTerminalsAndSim();
    return {
      opened: shouldOpen,
      grommetKey,
      activatedGrommets: [...comp.activatedGrommets]
    };
  }

  buildWireRoutingCtx(tFrom, tTo, role, color, trackAllocator = null, extra = {}) {
    return {
      role,
      color,
      fromTerm: tFrom,
      toTerm: tTo,
      fromComp: this.components.find((c) => c.id === tFrom?.componentId) ?? null,
      toComp: this.components.find((c) => c.id === tTo?.componentId) ?? null,
      fromGrommetKey: extra.fromGrommetKey ?? null,
      toGrommetKey: extra.toGrommetKey ?? null,
      allComponents: this.components,
      trackAllocator
    };
  }

  addWire(fromTerminalId, toTerminalId, color, diameterMm2, role, options = {}) {
    if (fromTerminalId === toTerminalId) return null;
    const tFrom = this.terminalsById.get(fromTerminalId);
    const tTo = this.terminalsById.get(toTerminalId);
    if (!tFrom || !tTo) return null;

    const dup = this.wires.some(
      (w) =>
        (w.fromTerminalId === fromTerminalId && w.toTerminalId === toTerminalId) ||
        (w.fromTerminalId === toTerminalId && w.toTerminalId === fromTerminalId)
    );
    if (dup) return null;

    const pFrom = this.getTerminalWorldPos(tFrom);
    const pTo = this.getTerminalWorldPos(tTo);
    const siblingsAtPort = this.wires.filter(
      (w) =>
        w.fromTerminalId === fromTerminalId ||
        w.toTerminalId === fromTerminalId ||
        w.fromTerminalId === toTerminalId ||
        w.toTerminalId === toTerminalId
    ).length;
    const autoLane = ((this.wires.length % 5) - 2) * 3.5 + siblingsAtPort * 2.5;
    const isCrossTier = (pFrom[1] > 140 && pTo[1] < 130) || (pTo[1] > 140 && pFrom[1] < 130);
    const fromGrommetKey = options.fromGrommetKey ?? null;
    const toGrommetKey = options.toGrommetKey ?? null;
    if (fromGrommetKey) {
      const fc = this.components.find((c) => c.id === tFrom.componentId);
      if (fc?.kind?.startsWith('jbox_')) {
        if (!Array.isArray(fc.activatedGrommets)) fc.activatedGrommets = [];
        if (!fc.activatedGrommets.includes(fromGrommetKey)) fc.activatedGrommets.push(fromGrommetKey);
      }
    }
    if (toGrommetKey) {
      const tc = this.components.find((c) => c.id === tTo.componentId);
      if (tc?.kind?.startsWith('jbox_')) {
        if (!Array.isArray(tc.activatedGrommets)) tc.activatedGrommets = [];
        if (!tc.activatedGrommets.includes(toGrommetKey)) tc.activatedGrommets.push(toGrommetKey);
      }
    }
    const ctx = this.buildWireRoutingCtx(tFrom, tTo, role, color, null, { fromGrommetKey, toGrommetKey });
    const customVias = Array.isArray(options.customVias) && options.customVias.length > 0
      ? options.customVias.map((pt) => [...pt])
      : [];
    const laneOffsetMm = Math.max(-22, Math.min(22, options.laneOffsetMm ?? autoLane));
    const bendFlip = Boolean(options.bendFlip);
    const wire = {
      id: `w_${this.wireSeq++}`,
      fromTerminalId,
      toTerminalId,
      color,
      diameterMm2,
      role,
      laneOffsetMm,
      bendFlip,
      fromGrommetKey,
      toGrommetKey,
      useConduit: options.useConduit ?? (isCrossTier && !ctx.fromComp?.kind?.startsWith('jbox_') && !ctx.toComp?.kind?.startsWith('jbox_') && customVias.length === 0),
      customVias,
      manualWaypoints: null,
      waypoints: routeWireWithVias(pFrom, tFrom.exitDir, pTo, tTo.exitDir, customVias, laneOffsetMm, bendFlip, ctx)
    };
    this.wires.push(wire);
    this.refreshTerminalsAndSim();
    return wire;
  }

  updateWire(wireId, patch) {
    const wire = this.wires.find((w) => w.id === wireId);
    if (!wire) return null;

    if (patch?.resetAutoRoute) {
      wire.customVias = [];
      wire.manualWaypoints = null;
      wire.bendFlip = false;
      this.refreshTerminalsAndSim();
      return wire;
    }

    if (patch?.slideSegment) {
      const { segIdx, delta } = patch.slideSegment;
      const basePts = Array.isArray(wire.manualWaypoints) ? wire.manualWaypoints : wire.waypoints;
      wire.manualWaypoints = slideWireSegmentOrtho(basePts, segIdx, delta);
      wire.waypoints = wire.manualWaypoints.map((p) => [...p]);
      this.refreshTerminalsAndSim();
      return wire;
    }

    if (patch?.splitSegment !== undefined) {
      const { segIdx = -1, point = null } = patch.splitSegment || {};
      const basePts = Array.isArray(wire.manualWaypoints) ? wire.manualWaypoints : wire.waypoints;
      wire.manualWaypoints = splitWireSegmentForBend(basePts, segIdx, point);
      wire.waypoints = wire.manualWaypoints.map((p) => [...p]);
      this.refreshTerminalsAndSim();
      return wire;
    }

    if ('laneOffsetMm' in patch || 'bendFlip' in patch || 'fromGrommetKey' in patch || 'toGrommetKey' in patch) {
      wire.manualWaypoints = null;
    }
    Object.assign(wire, patch);
    wire.laneOffsetMm = Math.max(-22, Math.min(22, wire.laneOffsetMm));
    if (Array.isArray(wire.manualWaypoints) && wire.manualWaypoints.length >= 2) {
      wire.waypoints = wire.manualWaypoints.map((p) => [...p]);
    } else {
      const tFrom = this.terminalsById.get(wire.fromTerminalId);
      const tTo = this.terminalsById.get(wire.toTerminalId);
      if (tFrom && tTo) {
        wire.waypoints = routeWireWithVias(
          this.getTerminalWorldPos(tFrom),
          tFrom.exitDir,
          this.getTerminalWorldPos(tTo),
          tTo.exitDir,
          wire.customVias || [],
          wire.laneOffsetMm,
          wire.bendFlip,
          this.buildWireRoutingCtx(tFrom, tTo, wire.role, wire.color, null, {
            fromGrommetKey: wire.fromGrommetKey,
            toGrommetKey: wire.toGrommetKey
          })
        );
      }
    }
    this.refreshTerminalsAndSim();
    return wire;
  }

  removeWire(wireId) {
    const before = this.wires.length;
    this.wires = this.wires.filter((w) => w.id !== wireId);
    if (this.wires.length !== before) {
      this.refreshTerminalsAndSim();
      return true;
    }
    return false;
  }

  removeLastWire() {
    if (this.wires.length === 0) return false;
    this.wires.pop();
    this.refreshTerminalsAndSim();
    return true;
  }

  refreshTerminalsAndSim() {
    this.terminalsById.clear();
    for (const c of this.components) {
      c.terminals = buildTerminalsForComponent(c);
      for (const t of c.terminals) {
        this.terminalsById.set(t.id, t);
      }
    }
    routeAllWorkshopWires(
      this.wires,
      this.components,
      this.terminalsById,
      (t) => this.getTerminalWorldPos(t)
    );
    this.rebuildSimEngine();
  }

  getInternalBridgesForComponent(comp) {
    const bridges = [];
    if (comp.kind === 'thermal_relay_lrd') {
      bridges.push(
        { fromPort: 'NC95', toPort: 'NC96', closed: !comp.tripped, resistance: 0.01, tag: `${comp.id}_nc` },
        { fromPort: 'NO97', toPort: 'NO98', closed: comp.tripped, resistance: 0.01, tag: `${comp.id}_no` }
      );
      if (comp.attachedToId) {
        bridges.push(
          { fromPort: `${comp.attachedToId}__T1`, toPort: 'T1_OUT', closed: true, resistance: 0.005, tag: `${comp.id}_p1` },
          { fromPort: `${comp.attachedToId}__T2`, toPort: 'T2_OUT', closed: true, resistance: 0.005, tag: `${comp.id}_p2` },
          { fromPort: `${comp.attachedToId}__T3`, toPort: 'T3_OUT', closed: true, resistance: 0.005, tag: `${comp.id}_p3` }
        );
      }
    } else if (comp.kind === 'switch_simple') {
      bridges.push({ fromPort: 'L', toPort: 'OUT1', closed: comp.isClosed, resistance: 0.01, tag: comp.id });
    } else if (comp.kind === 'switch_double') {
      bridges.push(
        { fromPort: 'L', toPort: 'OUT1', closed: comp.isClosed, resistance: 0.01, tag: `${comp.id}_1` },
        { fromPort: 'L', toPort: 'OUT2', closed: Boolean(comp.secondaryClosed), resistance: 0.01, tag: `${comp.id}_2` }
      );
    } else if (comp.kind === 'switch_va_et_vient') {
      bridges.push(
        { fromPort: 'COM', toPort: 'N1', closed: comp.isClosed, resistance: 0.01, tag: `${comp.id}_n1` },
        { fromPort: 'COM', toPort: 'N2', closed: !comp.isClosed, resistance: 0.01, tag: `${comp.id}_n2` }
      );
    } else if (comp.kind === 'pushbutton_no') {
      bridges.push({ fromPort: 'P3', toPort: 'P4', closed: comp.isClosed, resistance: 0.01, tag: comp.id });
    } else if (comp.kind === 'pushbutton_nc' || comp.kind === 'emergency_stop') {
      bridges.push({ fromPort: 'P1', toPort: 'P2', closed: comp.isClosed, resistance: 0.01, tag: comp.id });
    } else if (comp.kind === 'contactor_3p') {
      const active = Boolean(comp.isClosed && !comp.tripped);
      bridges.push(
        { fromPort: 'L1', toPort: 'T1', closed: active, resistance: 0.01, tag: `${comp.id}_p1` },
        { fromPort: 'L2', toPort: 'T2', closed: active, resistance: 0.01, tag: `${comp.id}_p2` },
        { fromPort: 'L3', toPort: 'T3', closed: active, resistance: 0.01, tag: `${comp.id}_p3` },
        { fromPort: 'NO13', toPort: 'NO14', closed: active, resistance: 0.01, tag: `${comp.id}_hold` }
      );
    } else if (comp.kind === 'telerupteur') {
      bridges.push({ fromPort: '1', toPort: '2', closed: comp.isClosed, resistance: 0.01, tag: comp.id });
    } else if (comp.kind === 'minuterie') {
      const timedActive = Boolean(comp.secondaryClosed || comp.energizedTimerSec > 0);
      bridges.push({ fromPort: 'L', toPort: '4', closed: timedActive, resistance: 0.01, tag: comp.id });
    } else if (comp.kind === 'aux_1no_1nc' || comp.kind === 'aux_2no' || comp.kind === 'aux_delay_on') {
      const parent = this.components.find((c) => c.id === comp.attachedToId);
      const kmActive = Boolean(parent?.isClosed);
      if (comp.kind === 'aux_1no_1nc') {
        bridges.push(
          { fromPort: 'NO53', toPort: 'NO54', closed: kmActive, resistance: 0.01, tag: `${comp.id}_no` },
          { fromPort: 'NC61', toPort: 'NC62', closed: !kmActive, resistance: 0.01, tag: `${comp.id}_nc` }
        );
      } else if (comp.kind === 'aux_2no') {
        bridges.push(
          { fromPort: 'NO53', toPort: 'NO54', closed: kmActive, resistance: 0.01, tag: `${comp.id}_no1` },
          { fromPort: 'NO63', toPort: 'NO64', closed: kmActive, resistance: 0.01, tag: `${comp.id}_no2` }
        );
      } else {
        const delayed = kmActive && comp.energizedTimerSec >= comp.delaySec;
        bridges.push(
          { fromPort: 'NC55', toPort: 'NC56', closed: !delayed, resistance: 0.01, tag: `${comp.id}_tnc` },
          { fromPort: 'NO67', toPort: 'NO68', closed: delayed, resistance: 0.01, tag: `${comp.id}_tno` }
        );
      }
    } else if (comp.kind === 'jbox_small') {
      bridges.push(
        { fromPort: 'W1A', toPort: 'W1B', closed: true, resistance: 0.002, tag: `${comp.id}_w1` },
        { fromPort: 'W2A', toPort: 'W2B', closed: true, resistance: 0.002, tag: `${comp.id}_w2` },
        { fromPort: 'W3A', toPort: 'W3B', closed: true, resistance: 0.002, tag: `${comp.id}_w3` }
      );
    } else if (comp.kind === 'jbox_medium') {
      bridges.push(
        { fromPort: 'WN1', toPort: 'WN2', closed: true, resistance: 0.002, tag: `${comp.id}_n12` },
        { fromPort: 'WN2', toPort: 'WN3', closed: true, resistance: 0.002, tag: `${comp.id}_n23` },
        { fromPort: 'WR1A', toPort: 'WR1B', closed: true, resistance: 0.002, tag: `${comp.id}_r1` },
        { fromPort: 'WR2A', toPort: 'WR2B', closed: true, resistance: 0.002, tag: `${comp.id}_r2` },
        { fromPort: 'WR3A', toPort: 'WR3B', closed: true, resistance: 0.002, tag: `${comp.id}_r3` },
        { fromPort: 'WL1', toPort: 'WL2', closed: true, resistance: 0.002, tag: `${comp.id}_l` }
      );
    } else if (comp.kind === 'jbox_large') {
      ['WL1', 'WL2', 'WL3', 'WN', 'WPE', 'WC', 'WR1', 'WR2'].forEach((pfx) => {
        bridges.push(
          { fromPort: `${pfx}_1`, toPort: `${pfx}_2`, closed: true, resistance: 0.002, tag: `${comp.id}_${pfx}a` },
          { fromPort: `${pfx}_2`, toPort: `${pfx}_3`, closed: true, resistance: 0.002, tag: `${comp.id}_${pfx}b` }
        );
      });
    } else if (comp.kind === 'busbar_pe') {
      for (let i = 1; i < 6; i++) {
        bridges.push({ fromPort: `PE_${i}`, toPort: `PE_${i + 1}`, closed: true, resistance: 0.002, tag: `pe_bar_${i}` });
      }
    }
    return bridges;
  }

  compileCircuitModel(phasorPart = 're') {
    const nodes = {};
    const branches = {};
    const terminals = {};
    const mcbs = {};
    const rcds = {};
    let mIdx = 0;

    const is3P = this.supplyMode === 'three_400v';
    const vPh1 = phasorPart === 'im' ? 0 : 230;
    const vPh2 = !is3P ? vPh1 : phasorPart === 'im' ? -199.1858 : -115;
    const vPh3 = !is3P ? vPh1 : phasorPart === 'im' ? 199.1858 : -115;

    const addNode = (id, componentId, expectedRole = 'FLOATING', isGroundReference = false, initV = 0) => {
      if (!nodes[id]) {
        nodes[id] = {
          id,
          matrixIndex: mIdx++,
          expectedRole,
          isGroundReference,
          voltage: isGroundReference ? 0 : initV,
          voltageToEarth: 0,
          componentId
        };
      }
    };

    const intNode = (termId) => `int__${termId}`;

    addNode('supply_N', 'mains_230v', 'N', true, 0);
    addNode('supply_L', 'mains_230v', 'L', false, vPh1);
    addNode('supply_L2', 'mains_230v', 'L', false, vPh2);
    addNode('supply_L3', 'mains_230v', 'L', false, vPh3);
    addNode('supply_PE', 'earth_bar', 'PE', false, 0);

    const addSource = (id, nodeA, v) => {
      branches[id] = {
        id,
        kind: 'VOLTAGE_SOURCE',
        nodeA,
        nodeB: 'supply_N',
        effectiveResistance: 0.05,
        current: 0,
        rmsVoltage: v,
        frequencyHz: 50,
        internalResistance: 0.05
      };
    };
    addSource('br_mains', 'supply_L', vPh1);
    addSource('br_mains_ph2', 'supply_L2', vPh2);
    addSource('br_mains_ph3', 'supply_L3', vPh3);

    branches['br_pe_earth'] = {
      id: 'br_pe_earth',
      kind: 'WIRE',
      nodeA: 'supply_PE',
      nodeB: 'supply_N',
      effectiveResistance: 0.02,
      current: 0,
      color: 'GREEN_YELLOW',
      role: 'PE',
      crossSectionMm2: 6,
      lengthMeters: 1.5,
      maxAmpacityA: 32,
      temperatureC: 25,
      isBroken: false
    };

    for (const t of this.terminalsById.values()) {
      const role = t.roleHint === 'PE' ? 'PE' : t.roleHint === 'N' ? 'N' : t.roleHint === 'L' ? 'L' : 'SWITCHED_RETURN';
      addNode(t.id, t.componentId, role, false);
      addNode(intNode(t.id), t.componentId, role, false);
      const tight = this.tightnessMap[t.id] ?? 1;
      const rCont = tight >= 0.99 ? 0.01 : 0.01 + (1 - tight) * 4.5;
      terminals[t.id] = {
        id: t.id,
        componentId: t.componentId,
        label: t.label,
        wireNodeId: t.id,
        internalNodeId: intNode(t.id),
        tightness: tight,
        isIntermittent: false,
        oxidationFactor: 1.0,
        contactResistance: rCont,
        current: 0,
        voltageDrop: 0,
        powerLossW: 0,
        temperatureC: 25,
        thermalCapacityJPerC: 15,
        coolingCoeffWPerC: 0.4,
        thermalStatus: 'NORMAL'
      };
    }

    const addSwitchBr = (id, nodeA, nodeB, isClosed, rClosed = 0.01) => {
      branches[id] = {
        id,
        kind: 'SWITCH',
        switchType: 'SINGLE_POLE',
        nodeA,
        nodeB,
        isClosed,
        rClosed,
        rOpen: 1e9,
        effectiveResistance: isClosed ? rClosed : 1e9,
        current: 0
      };
    };

    const peComps = this.components.filter((c) => c.kind === 'busbar_pe');
    peComps.forEach((pe) => {
      branches[`br_pe_bar_feed_${pe.id}`] = {
        id: `br_pe_bar_feed_${pe.id}`,
        kind: 'WIRE',
        nodeA: 'supply_PE',
        nodeB: intNode(`${pe.id}__PE_1`),
        effectiveResistance: 0.01,
        current: 0,
        color: 'GREEN_YELLOW',
        role: 'PE',
        crossSectionMm2: 6,
        lengthMeters: 0.5,
        maxAmpacityA: 32,
        temperatureC: 25,
        isBroken: false
      };
    });

    const mkWireBr = (id, nodeA, nodeB, col, role) => {
      branches[id] = {
        id,
        kind: 'WIRE',
        nodeA,
        nodeB,
        effectiveResistance: 0.01,
        current: 0,
        color: col,
        role,
        crossSectionMm2: 6,
        lengthMeters: 0.4,
        maxAmpacityA: 32,
        temperatureC: 25,
        isBroken: false
      };
    };

    const rcdComps = this.components.filter((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
    rcdComps.forEach((rcdComp) => {
      const rcdClosed = Boolean(rcdComp.isClosed && !rcdComp.tripped);
      const rcdLIn = rcdComp.kind === 'rcd_4p' ? `${rcdComp.id}__L1_IN` : `${rcdComp.id}__L_IN`;
      const rcdLOut = rcdComp.kind === 'rcd_4p' ? `${rcdComp.id}__L1_OUT` : `${rcdComp.id}__L_OUT`;
      const rcdNIn = `${rcdComp.id}__N_IN`;
      const rcdNOut = `${rcdComp.id}__N_OUT`;
      const lBrId = `br_${rcdComp.id}_L`;
      const nBrId = `br_${rcdComp.id}_N`;

      if (rcdComp.kind === 'rcd_4p') {
        mkWireBr(`br_mains_l1_${rcdComp.id}`, 'supply_L', intNode(`${rcdComp.id}__L1_IN`), 'RED', 'L');
        mkWireBr(`br_mains_l2_${rcdComp.id}`, 'supply_L2', intNode(`${rcdComp.id}__L2_IN`), 'BROWN', 'L');
        mkWireBr(`br_mains_l3_${rcdComp.id}`, 'supply_L3', intNode(`${rcdComp.id}__L3_IN`), 'BLACK', 'L');
        mkWireBr(`br_mains_n_${rcdComp.id}`, 'supply_N', intNode(rcdNIn), 'BLUE', 'N');
        addSwitchBr(lBrId, intNode(rcdLIn), intNode(rcdLOut), rcdClosed);
        addSwitchBr(`br_${rcdComp.id}_L2`, intNode(`${rcdComp.id}__L2_IN`), intNode(`${rcdComp.id}__L2_OUT`), rcdClosed);
        addSwitchBr(`br_${rcdComp.id}_L3`, intNode(`${rcdComp.id}__L3_IN`), intNode(`${rcdComp.id}__L3_OUT`), rcdClosed);
        addSwitchBr(nBrId, intNode(rcdNIn), intNode(rcdNOut), rcdClosed);
      } else {
        mkWireBr(`br_mains_l_${rcdComp.id}`, 'supply_L', intNode(rcdLIn), 'RED', 'L');
        mkWireBr(`br_mains_n_${rcdComp.id}`, 'supply_N', intNode(rcdNIn), 'BLUE', 'N');
        addSwitchBr(lBrId, intNode(rcdLIn), intNode(rcdLOut), rcdClosed);
        addSwitchBr(nBrId, intNode(rcdNIn), intNode(rcdNOut), rcdClosed);
      }

      rcds[rcdComp.id] = {
        id: rcdComp.id,
        kind: 'RCD',
        rcdType: 'AC',
        ratedCurrentIn: rcdComp.ratingA || 40,
        sensitivityMa: 30,
        state: rcdComp.tripped ? 'TRIPPED' : rcdComp.isClosed ? 'CLOSED' : 'OPEN',
        tripReason: rcdComp.tripped ? 'RCD_EARTH_LEAKAGE' : rcdComp.isClosed ? 'NONE' : 'MANUAL_OFF',
        phaseBranchId: lBrId,
        extraPhaseBranchIds:
          rcdComp.kind === 'rcd_4p'
            ? [`br_${rcdComp.id}_L2`, `br_${rcdComp.id}_L3`]
            : undefined,
        neutralBranchId: nBrId,
        measuredResidualCurrentMa: 0,
        tripDelayTimerSec: 0
      };
    });

    for (const c of this.components) {
      if (c.kind === 'mcb_1pn') {
        const closed = Boolean(c.isClosed && !c.tripped);
        const lBrId = `br_${c.id}_L`;
        const nBrId = `br_${c.id}_N`;
        addSwitchBr(lBrId, intNode(`${c.id}__L_IN`), intNode(`${c.id}__L_OUT`), closed, 0.008);
        addSwitchBr(nBrId, intNode(`${c.id}__N_IN`), intNode(`${c.id}__N_OUT`), closed, 0.008);
        const stdIn = [10, 16, 20, 25, 32].includes(c.ratingA) ? c.ratingA : 16;
        mcbs[c.id] = {
          id: c.id,
          kind: 'MCB',
          poles: '1P+N',
          curve: 'C',
          ratedCurrentIn: stdIn,
          state: c.tripped ? 'TRIPPED' : c.isClosed ? 'CLOSED' : 'OPEN',
          tripReason: c.tripped ? 'MAGNETIC_SHORT_CIRCUIT' : c.isClosed ? 'NONE' : 'MANUAL_OFF',
          phaseBranchId: lBrId,
          neutralBranchId: nBrId,
          thermalEnergyAccumulated: 0,
          thermalTripThreshold: stdIn * stdIn * 5,
          thermalLoadPercent: 0,
          coolingRateK: 0.15
        };
      } else if (c.kind === 'mcb_3p') {
        const closed = Boolean(c.isClosed && !c.tripped);
        ['L1', 'L2', 'L3'].forEach((ph) => {
          addSwitchBr(`br_${c.id}_${ph}`, intNode(`${c.id}__${ph}_IN`), intNode(`${c.id}__${ph}_OUT`), closed, 0.008);
        });
        const stdIn = [10, 16, 20, 25, 32].includes(c.ratingA) ? c.ratingA : 16;
        mcbs[c.id] = {
          id: c.id,
          kind: 'MCB',
          poles: '2P',
          curve: 'C',
          ratedCurrentIn: stdIn,
          state: c.tripped ? 'TRIPPED' : c.isClosed ? 'CLOSED' : 'OPEN',
          tripReason: c.tripped ? 'MAGNETIC_SHORT_CIRCUIT' : c.isClosed ? 'NONE' : 'MANUAL_OFF',
          phaseBranchId: `br_${c.id}_L1`,
          thermalEnergyAccumulated: 0,
          thermalTripThreshold: stdIn * stdIn * 5,
          thermalLoadPercent: 0,
          coolingRateK: 0.15
        };
      }

      const bridges = this.getInternalBridgesForComponent(c);
      for (const b of bridges) {
        const fromTerm = b.fromPort.includes('__') ? b.fromPort : `${c.id}__${b.fromPort}`;
        const toTerm = b.toPort.includes('__') ? b.toPort : `${c.id}__${b.toPort}`;
        addSwitchBr(`br_${b.tag}`, intNode(fromTerm), intNode(toTerm), b.closed, b.resistance);
      }

      if (c.kind === 'contactor_3p' || c.kind === 'telerupteur') {
        branches[`coil_${c.id}`] = {
          id: `coil_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'MOTOR',
          nodeA: intNode(`${c.id}__A1`),
          nodeB: intNode(`${c.id}__A2`),
          ratedPowerW: 55,
          ratedVoltageV: 230,
          nominalResistance: 960,
          effectiveResistance: 960,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
      } else if (c.kind === 'minuterie') {
        branches[`min_supply_${c.id}`] = {
          id: `min_supply_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'MOTOR',
          nodeA: intNode(`${c.id}__L`),
          nodeB: intNode(`${c.id}__N`),
          ratedPowerW: 4,
          ratedVoltageV: 230,
          nominalResistance: 13200,
          effectiveResistance: 13200,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
        branches[`min_trig_n_${c.id}`] = {
          id: `min_trig_n_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'MOTOR',
          nodeA: intNode(`${c.id}__B`),
          nodeB: intNode(`${c.id}__N`),
          ratedPowerW: 6,
          ratedVoltageV: 230,
          nominalResistance: 8800,
          effectiveResistance: 8800,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
        branches[`min_trig_l_${c.id}`] = {
          id: `min_trig_l_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'MOTOR',
          nodeA: intNode(`${c.id}__B`),
          nodeB: intNode(`${c.id}__L`),
          ratedPowerW: 6,
          ratedVoltageV: 230,
          nominalResistance: 8800,
          effectiveResistance: 8800,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
      } else if (c.kind === 'lamp_e27') {
        branches[`lamp_${c.id}`] = {
          id: `lamp_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'LAMP',
          nodeA: intNode(`${c.id}__L`),
          nodeB: intNode(`${c.id}__N`),
          ratedPowerW: 100,
          ratedVoltageV: 230,
          nominalResistance: 529,
          effectiveResistance: 529,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
      } else if (c.kind === 'bell_230v') {
        branches[`bell_${c.id}`] = {
          id: `bell_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'LAMP',
          nodeA: intNode(`${c.id}__L`),
          nodeB: intNode(`${c.id}__N`),
          ratedPowerW: 35,
          ratedVoltageV: 230,
          nominalResistance: 1510,
          effectiveResistance: 1510,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
      } else if (c.kind === 'pilot_green' || c.kind === 'pilot_red') {
        branches[`pilot_${c.id}`] = {
          id: `pilot_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'LAMP',
          nodeA: intNode(`${c.id}__X1`),
          nodeB: intNode(`${c.id}__X2`),
          ratedPowerW: 24,
          ratedVoltageV: 230,
          nominalResistance: 2200,
          effectiveResistance: 2200,
          hasMetallicChassis: false,
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
      } else if (c.kind === 'socket_2pt' && c.plugLoadActive) {
        branches[`sock_load_${c.id}`] = {
          id: `sock_load_${c.id}`,
          kind: 'LOAD',
          loadCategory: 'SOCKET_APPLIANCE',
          nodeA: intNode(`${c.id}__L`),
          nodeB: intNode(`${c.id}__N`),
          ratedPowerW: 575,
          ratedVoltageV: 230,
          nominalResistance: 92,
          effectiveResistance: 92,
          hasMetallicChassis: true,
          chassisNodeId: intNode(`${c.id}__PE`),
          actualPowerW: 0,
          operatingRatio: 0,
          current: 0
        };
      } else if (c.kind === 'motor_3p') {
        const pairs = [
          ['mot_uv', 'U1', 'V1'],
          ['mot_vw', 'V1', 'W1'],
          ['mot_wu', 'W1', 'U1']
        ];
        pairs.forEach(([pfx, pA, pB]) => {
          branches[`${pfx}_${c.id}`] = {
            id: `${pfx}_${c.id}`,
            kind: 'LOAD',
            loadCategory: 'MOTOR',
            nodeA: intNode(`${c.id}__${pA}`),
            nodeB: intNode(`${c.id}__${pB}`),
            ratedPowerW: 620,
            ratedVoltageV: 230,
            nominalResistance: 85,
            effectiveResistance: 85,
            hasMetallicChassis: true,
            chassisNodeId: intNode(`${c.id}__PE`),
            actualPowerW: 0,
            operatingRatio: 0,
            current: 0
          };
        });
      }
    }

    for (const w of this.wires) {
      branches[w.id] = {
        id: w.id,
        kind: 'WIRE',
        nodeA: w.fromTerminalId,
        nodeB: w.toTerminalId,
        effectiveResistance: 0.01,
        current: 0,
        color: toCoreWireColor(w.color),
        role: w.role,
        crossSectionMm2: w.diameterMm2,
        lengthMeters: 0.6,
        maxAmpacityA: ampacityForMm2(w.diameterMm2),
        temperatureC: 25,
        isBroken: false
      };
    }

    return {
      id: 'free_workshop_circuit',
      ambientTempC: 25,
      timeStepSec: 0.01,
      nodes,
      terminals,
      branches,
      mcbs,
      rcds
    };
  }

  rebuildSimEngine() {
    this.simEngine = new ElectricalSimulationEngine(this.compileCircuitModel('re'));
    this.simEngineIm =
      this.supplyMode === 'three_400v'
        ? new ElectricalSimulationEngine(this.compileCircuitModel('im'))
        : null;
    this.lastBranchCurrents = {};
    this.lastTelemetry = this.step(0.02);
  }

  computePhaseLabels() {
    const adj = new Map();
    const link = (a, b) => {
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push(b);
      adj.get(b).push(a);
    };

    for (const w of this.wires) link(w.fromTerminalId, w.toTerminalId);

    const rcds = this.components.filter((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
    rcds.forEach((rcd) => {
      if (rcd.isClosed && !rcd.tripped) {
        if (rcd.kind === 'rcd_4p') {
          link(`${rcd.id}__L1_IN`, `${rcd.id}__L1_OUT`);
          link(`${rcd.id}__L2_IN`, `${rcd.id}__L2_OUT`);
          link(`${rcd.id}__L3_IN`, `${rcd.id}__L3_OUT`);
          link(`${rcd.id}__N_IN`, `${rcd.id}__N_OUT`);
        } else {
          link(`${rcd.id}__L_IN`, `${rcd.id}__L_OUT`);
          link(`${rcd.id}__N_IN`, `${rcd.id}__N_OUT`);
        }
      }
    });

    for (const c of this.components) {
      if ((c.kind === 'mcb_1pn' || c.kind === 'mcb_3p') && c.isClosed && !c.tripped) {
        if (c.kind === 'mcb_1pn') {
          link(`${c.id}__L_IN`, `${c.id}__L_OUT`);
          link(`${c.id}__N_IN`, `${c.id}__N_OUT`);
        } else {
          ['L1', 'L2', 'L3'].forEach((ph) => link(`${c.id}__${ph}_IN`, `${c.id}__${ph}_OUT`));
        }
      }
      for (const b of this.getInternalBridgesForComponent(c)) {
        if (!b.closed) continue;
        const fromId = b.fromPort.includes('__') ? b.fromPort : `${c.id}__${b.fromPort}`;
        const toId = b.toPort.includes('__') ? b.toPort : `${c.id}__${b.toPort}`;
        link(fromId, toId);
      }
    }

    const labels = new Map();
    const seeds = [];
    rcds.forEach((rcd) => {
      if (rcd.kind === 'rcd_4p') {
        seeds.push(
          [`${rcd.id}__L1_IN`, 'L1'],
          [`${rcd.id}__L2_IN`, 'L2'],
          [`${rcd.id}__L3_IN`, 'L3'],
          [`${rcd.id}__N_IN`, 'N']
        );
      } else {
        seeds.push([`${rcd.id}__L_IN`, 'L1'], [`${rcd.id}__N_IN`, 'N']);
      }
    });

    for (const [start, ph] of seeds) {
      const q = [start];
      const visited = new Set([start]);
      while (q.length > 0) {
        const cur = q.shift();
        if (!labels.has(cur)) labels.set(cur, new Set());
        labels.get(cur).add(ph);
        for (const nxt of adj.get(cur) ?? []) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            q.push(nxt);
          }
        }
      }
    }
    return labels;
  }

  validateWiring(snap, phaseLabels, motorDirMap, rmsCurrents = {}) {
    const findings = runComplianceCheck({
      components: this.components,
      wires: this.wires,
      terminalsById: this.terminalsById,
      getInternalBridgesForComponent: (c) => this.getInternalBridgesForComponent(c),
      phaseLabels,
      snap,
      rmsCurrents,
      motorDirection: motorDirMap,
      tightnessMap: this.tightnessMap,
      ampacityForMm2,
      supplyMode: this.supplyMode
    });
    this.lastComplianceFindings = findings;
    return findings;
  }

  getSafeBranchTargetsForWire(wireId, sourceTermId = null) {
    const w = this.wires.find((x) => x.id === wireId);
    if (!w) return [];

    const adj = new Map();
    const link = (a, b) => {
      if (!a || !b) return;
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push(b);
      adj.get(b).push(a);
    };
    for (const wire of this.wires) link(wire.fromTerminalId, wire.toTerminalId);
    for (const c of this.components) {
      if (!c.kind.startsWith('jbox_') && c.kind !== 'busbar_pe') continue;
      for (const b of this.getInternalBridgesForComponent(c)) {
        const fromId = b.fromPort.includes('__') ? b.fromPort : `${c.id}__${b.fromPort}`;
        const toId = b.toPort.includes('__') ? b.toPort : `${c.id}__${b.toPort}`;
        link(fromId, toId);
      }
    }

    const wireCounts = new Map();
    for (const wire of this.wires) {
      wireCounts.set(wire.fromTerminalId, (wireCounts.get(wire.fromTerminalId) ?? 0) + 1);
      wireCounts.set(wire.toTerminalId, (wireCounts.get(wire.toTerminalId) ?? 0) + 1);
    }

    const visited = new Set([w.fromTerminalId]);
    const queue = [w.fromTerminalId];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nxt of adj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    const compById = new Map(this.components.map((c) => [c.id, c]));
    const sourceCompId = sourceTermId ? this.terminalsById.get(sourceTermId)?.componentId : null;
    const candidates = [];
    for (const tid of visited) {
      if (tid === sourceTermId) continue;
      const t = this.terminalsById.get(tid);
      if (!t) continue;
      if (sourceCompId && t.componentId === sourceCompId) continue;
      const comp = compById.get(t.componentId);
      const wc = wireCounts.get(tid) ?? 0;
      const isPassive = Boolean(comp && (comp.kind.startsWith('jbox_') || comp.kind === 'busbar_pe'));
      if (wc >= (isPassive ? 2 : 1)) continue;
      candidates.push({
        terminalId: tid,
        componentId: t.componentId,
        componentLabel: comp?.label || comp?.kind || '',
        portKey: t.portKey,
        label: t.label || t.portKey,
        roleHint: t.roleHint,
        isRear: Boolean(t.isRear),
        isSafeJBox: isPassive,
        wireCount: wc
      });
    }

    candidates.sort((a, b) => {
      if (a.isSafeJBox !== b.isSafeJBox) return a.isSafeJBox ? -1 : 1;
      if (a.wireCount !== b.wireCount) return a.wireCount - b.wireCount;
      return a.componentLabel.localeCompare(b.componentLabel, 'ar');
    });
    return candidates;
  }

  step(dtSec) {
    const safeDt = Math.max(1e-4, dtSec);
    let structureChanged = false;

    for (const [compId, rem] of this.momentaryTimers.entries()) {
      const next = rem - safeDt;
      if (next <= 0) {
        this.momentaryTimers.delete(compId);
        const comp = this.components.find((c) => c.id === compId);
        if (comp) {
          comp.isClosed = comp.kind === 'pushbutton_nc';
          structureChanged = true;
        }
      } else {
        this.momentaryTimers.set(compId, next);
      }
    }

    if (structureChanged) {
      this.rebuildSimEngine();
    }

    let snap = this.simEngine.step(safeDt);
    let snapIm = this.simEngineIm ? this.simEngineIm.step(safeDt) : null;

    const brRms = (id) => {
      const iRe = snap.circuit.branches[id]?.current ?? 0;
      const iIm = snapIm ? snapIm.circuit.branches[id]?.current ?? 0 : 0;
      return Math.hypot(iRe, iIm);
    };
    const nodeV = (id) => {
      const vRe = snap.circuit.nodes[id]?.voltage ?? 0;
      const vIm = snapIm ? snapIm.circuit.nodes[id]?.voltage ?? 0 : 0;
      return Math.hypot(vRe, vIm);
    };
    const nodeDiff = (a, b) => {
      const dvRe = (snap.circuit.nodes[a]?.voltage ?? 0) - (snap.circuit.nodes[b]?.voltage ?? 0);
      const dvIm = snapIm ? (snapIm.circuit.nodes[a]?.voltage ?? 0) - (snapIm.circuit.nodes[b]?.voltage ?? 0) : 0;
      return Math.hypot(dvRe, dvIm);
    };

    for (const [id, brk] of Object.entries(snap.circuit.mcbs)) {
      if (brk.state === 'TRIPPED') {
        const mc = this.components.find((x) => x.id === id);
        if (mc && !mc.tripped) {
          mc.tripped = true;
          mc.isClosed = false;
        }
      }
    }
    // Check 3-phase L1/L2/L3 poles on mcb_3p so phase-to-phase faults on L2-L3 also trip immediately
    for (const mc of this.components) {
      if (mc.kind === 'mcb_3p' && !mc.tripped && mc.isClosed) {
        const maxPoleI = Math.max(brRms(`br_${mc.id}_L1`), brRms(`br_${mc.id}_L2`), brRms(`br_${mc.id}_L3`));
        if (maxPoleI > (mc.ratingA || 16) * 5) {
          mc.tripped = true;
          mc.isClosed = false;
          structureChanged = true;
        }
      }
    }
    for (const [id, rcdSnap] of Object.entries(snap.circuit.rcds)) {
      if (rcdSnap?.state === 'TRIPPED') {
        const rc = this.components.find((x) => x.id === id);
        if (rc && !rc.tripped) {
          rc.tripped = true;
          rc.isClosed = false;
        }
      }
    }

    for (const c of this.components) {
      if (c.kind === 'contactor_3p') {
        const vDiff = nodeDiff(`int__${c.id}__A1`, `int__${c.id}__A2`);
        const shouldClose = vDiff > 110 && !c.tripped;
        if (shouldClose !== c.isClosed) {
          c.isClosed = shouldClose;
          structureChanged = true;
        }
      } else if (c.kind === 'telerupteur') {
        const vDiff = nodeDiff(`int__${c.id}__A1`, `int__${c.id}__A2`);
        const coilHigh = vDiff > 110;
        if (coilHigh && !c.prevCoilEnergized) {
          c.isClosed = !c.isClosed;
          structureChanged = true;
        }
        c.prevCoilEnergized = coilHigh;
      } else if (c.kind === 'minuterie') {
        const supplyV = nodeDiff(`int__${c.id}__L`, `int__${c.id}__N`);
        const trigBN = nodeDiff(`int__${c.id}__B`, `int__${c.id}__N`);
        const trigBL = nodeDiff(`int__${c.id}__B`, `int__${c.id}__L`);
        const bHasWire = this.wires.some(
          (w) => w.fromTerminalId === `${c.id}__B` || w.toTerminalId === `${c.id}__B`
        );
        const trigHigh = supplyV > 165 && bHasWire && (trigBN > 180 || trigBL > 180);
        if (supplyV <= 165) {
          if (c.energizedTimerSec > 0) {
            c.energizedTimerSec = 0;
            structureChanged = true;
          }
        } else {
          if (trigHigh) {
            const wasOff = c.energizedTimerSec <= 0;
            c.energizedTimerSec = c.delaySec || 6;
            if (wasOff) structureChanged = true;
          } else if (c.energizedTimerSec > 0) {
            c.energizedTimerSec = Math.max(0, c.energizedTimerSec - safeDt);
            if (c.energizedTimerSec <= 0) structureChanged = true;
          }
        }
        c.prevCoilEnergized = trigHigh;
      } else if (c.kind === 'aux_delay_on') {
        const parent = this.components.find((p) => p.id === c.attachedToId);
        if (parent?.isClosed) {
          const prevDone = c.energizedTimerSec >= c.delaySec;
          c.energizedTimerSec += safeDt;
          const nowDone = c.energizedTimerSec >= c.delaySec;
          if (!prevDone && nowDone) structureChanged = true;
        } else if (c.energizedTimerSec > 0) {
          const prevDone = c.energizedTimerSec >= c.delaySec;
          c.energizedTimerSec = 0;
          if (prevDone) structureChanged = true;
        }
      }
    }

    if (structureChanged) {
      this.simEngine = new ElectricalSimulationEngine(this.compileCircuitModel('re'));
      this.simEngineIm =
        this.supplyMode === 'three_400v'
          ? new ElectricalSimulationEngine(this.compileCircuitModel('im'))
          : null;
      snap = this.simEngine.step(safeDt);
      snapIm = this.simEngineIm ? this.simEngineIm.step(safeDt) : null;
    }

    const rmsCurrents = {};
    for (const id of Object.keys(snap.circuit.branches)) {
      rmsCurrents[id] = brRms(id);
    }
    this.lastBranchCurrents = rmsCurrents;

    const phaseLabels = this.computePhaseLabels();
    const contactorEnergized = {};
    const lampLitRatio = {};
    const bellRinging = {};
    const timerRemaining = {};
    const motorRunning = {};
    const motorDirection = {};

    for (const c of this.components) {
      if (c.kind === 'contactor_3p') {
        contactorEnergized[c.id] = c.isClosed;
      } else if (c.kind === 'minuterie') {
        timerRemaining[c.id] = Number((c.energizedTimerSec || 0).toFixed(1));
      } else if (c.kind === 'lamp_e27') {
        const v = nodeDiff(`int__${c.id}__L`, `int__${c.id}__N`);
        lampLitRatio[c.id] = Math.max(0, Math.min(1, v / 220));
      } else if (c.kind === 'bell_230v') {
        const v = nodeDiff(`int__${c.id}__L`, `int__${c.id}__N`);
        bellRinging[c.id] = v > 155;
      } else if (c.kind === 'pilot_green' || c.kind === 'pilot_red') {
        const v = nodeDiff(`int__${c.id}__X1`, `int__${c.id}__X2`);
        lampLitRatio[c.id] = Math.max(0, Math.min(1, v / 220));
      } else if (c.kind === 'motor_3p') {
        const pU = phaseLabels.get(`${c.id}__U1`) ?? new Set();
        const pV = phaseLabels.get(`${c.id}__V1`) ?? new Set();
        const pW = phaseLabels.get(`${c.id}__W1`) ?? new Set();
        const vu = nodeV(`int__${c.id}__U1`);
        const vv = nodeV(`int__${c.id}__V1`);
        const vw = nodeV(`int__${c.id}__W1`);
        const liveCount = [vu > 110, vv > 110, vw > 110].filter(Boolean).length;

        if (liveCount === 0) {
          motorRunning[c.id] = false;
          motorDirection[c.id] = 'stopped';
        } else if (this.supplyMode === 'three_400v') {
          const u1 = pU.has('L1') ? 'L1' : pU.has('L2') ? 'L2' : pU.has('L3') ? 'L3' : null;
          const v1 = pV.has('L1') ? 'L1' : pV.has('L2') ? 'L2' : pV.has('L3') ? 'L3' : null;
          const w1 = pW.has('L1') ? 'L1' : pW.has('L2') ? 'L2' : pW.has('L3') ? 'L3' : null;
          if (!u1 || !v1 || !w1 || u1 === v1 || v1 === w1 || u1 === w1) {
            motorRunning[c.id] = false;
            motorDirection[c.id] = 'phase_loss';
          } else {
            motorRunning[c.id] = true;
            const seq = `${u1}-${v1}-${w1}`;
            const isFwd = seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2';
            motorDirection[c.id] = isFwd ? 'forward' : 'reverse';
          }
        } else {
          const hasLine = vu > 110 || vv > 110;
          const hasReturn = nodeDiff(`int__${c.id}__U1`, `int__${c.id}__V1`) > 100 || nodeDiff(`int__${c.id}__U1`, `int__${c.id}__W1`) > 100;
          motorRunning[c.id] = hasLine && hasReturn;
          motorDirection[c.id] = motorRunning[c.id] ? 'forward' : 'stopped';
        }
      }
    }

    const rcds = this.components.filter((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
    const anyTripped = Boolean(
      rcds.some((r) => r.tripped) || this.components.some((c) => c.tripped) || snap.activeEvents.some((e) => e.severity === 'TRIP')
    );
    const totalA = anyTripped
      ? 0
      : this.supplyMode === 'three_400v'
        ? Math.max(rmsCurrents['br_mains'] ?? 0, rmsCurrents['br_mains_ph2'] ?? 0, rmsCurrents['br_mains_ph3'] ?? 0)
        : Math.abs(rmsCurrents['br_mains'] ?? 0);
    const energizedNodes = Object.keys(snap.circuit.nodes).filter((id) => nodeV(id) > 40);

    const complianceFindings = this.validateWiring(snap, phaseLabels, motorDirection, rmsCurrents);

    const telemetry = {
      totalVoltageV: anyTripped ? 0 : this.supplyMode === 'three_400v' ? 400 : 230,
      totalCurrentA: Number(totalA.toFixed(2)),
      isPowered: Boolean(rcds.some((r) => r.isClosed && !r.tripped) && !anyTripped),
      isTripped: anyTripped,
      tripReason: anyTripped ? snap.activeEvents.find((e) => e.severity === 'TRIP')?.message ?? 'فصل القاطع' : null,
      componentCount: this.components.length,
      dinDeviceCount: this.getDinDeviceCount(),
      wireCount: this.wires.length,
      supplyMode: this.supplyMode,
      energizedNodes,
      contactorEnergized,
      lampLitRatio,
      bellRinging,
      timerRemaining,
      motorRunning,
      motorDirection,
      complianceFindings,
      violations: complianceFindings.slice(0, 6)
    };
    this.lastTelemetry = telemetry;
    return telemetry;
  }

  getTelemetry() {
    return this.lastTelemetry;
  }

  getBranchCurrents() {
    return this.lastBranchCurrents ?? {};
  }
}
