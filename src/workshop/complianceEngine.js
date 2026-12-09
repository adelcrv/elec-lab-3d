/**
 * Independent Layer 3: NF C 15-100 Compliance & Pedagogical Diagnostic Engine.
 * Never alters wire routing or blocks student wiring during drawing (Layers 1 & 2 remain free).
 * Consumes the same electrical graph used by MNA simulation and emits structured findings
 * for 3D highlighting (`wireIds`, `termIds`) and UI alerts (`error`, `non_conforme`, `suggestion`).
 */

import { getDeviceCapabilities, getDeviceKindsByCapability, getDeviceSpec } from './deviceRegistry.js';
import { getActiveStandard } from '../standards/electricalStandards.js';
import { t } from '../i18n/translations.js';
import { detectWireObstacleCollisions } from '../core-js/engine/pointTracer.js';
import { stripHopOverArcs } from '../core-js/engine/wireHopOvers.js';
import { buildComponentAABBs } from './workshopRouter.js';

function buildTopologyAdjacency(components, wires, getInternalBridgesForComponent) {
  const adj = new Map();
  const addEdge = (from, to, edgeMeta) => {
    if (!from || !to) return;
    if (!adj.has(from)) adj.set(from, []);
    if (!adj.has(to)) adj.set(to, []);
    adj.get(from).push({ to, ...edgeMeta });
    adj.get(to).push({ to: from, ...edgeMeta });
  };

  for (const w of wires) {
    addEdge(w.fromTerminalId, w.toTerminalId, { kind: 'wire', wireId: w.id });
  }

  for (const comp of components) {
    // Structural internal paths derived from central Device Registry
    const structuralPaths = getDeviceSpec(comp.kind)?.structuralPaths;
    if (Array.isArray(structuralPaths)) {
      for (const [inPort, outPort] of structuralPaths) {
        addEdge(`${comp.id}__${inPort}`, `${comp.id}__${outPort}`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
      }
    }

    const bridges = getInternalBridgesForComponent ? getInternalBridgesForComponent(comp) : [];
    for (const b of bridges) {
      const fromId = b.fromPort.includes('__') ? b.fromPort : `${comp.id}__${b.fromPort}`;
      const toId = b.toPort.includes('__') ? b.toPort : `${comp.id}__${b.toPort}`;
      addEdge(fromId, toId, { kind: 'internal', compId: comp.id, compKind: comp.kind });
    }
  }

  return adj;
}

const CONTROL_DEVICE_KINDS = new Set(getDeviceKindsByCapability('isControlDevice'));
const BREAKER_SOURCE_KINDS = new Set(getDeviceKindsByCapability('isBreaker'));

export function buildComplianceGraph(state) {
  const {
    components = [],
    wires = [],
    terminalsById = new Map(),
    getInternalBridgesForComponent,
    phaseLabels = new Map(),
    snap = null,
    rmsCurrents = {},
    motorDirection = {},
    tightnessMap = {},
    ampacityForMm2 = () => 16,
    enclosureMode = 'domestic'
  } = state;

  const compById = new Map(components.map((c) => [c.id, c]));
  const adj = buildTopologyAdjacency(components, wires, getInternalBridgesForComponent);

  const wireCountByTerm = new Map();
  const wiresByTerm = new Map();
  for (const w of wires) {
    wireCountByTerm.set(w.fromTerminalId, (wireCountByTerm.get(w.fromTerminalId) ?? 0) + 1);
    wireCountByTerm.set(w.toTerminalId, (wireCountByTerm.get(w.toTerminalId) ?? 0) + 1);
    if (!wiresByTerm.has(w.fromTerminalId)) wiresByTerm.set(w.fromTerminalId, []);
    if (!wiresByTerm.has(w.toTerminalId)) wiresByTerm.set(w.toTerminalId, []);
    wiresByTerm.get(w.fromTerminalId).push(w);
    wiresByTerm.get(w.toTerminalId).push(w);
  }

  return {
    components,
    wires,
    terminalsById,
    compById,
    adj,
    phaseLabels,
    snap,
    rmsCurrents,
    motorDirection,
    tightnessMap,
    ampacityForMm2,
    enclosureMode,

    devicesOfType(kindOrPrefix) {
      if (kindOrPrefix.endsWith('*')) {
        const pfx = kindOrPrefix.slice(0, -1);
        return components.filter((c) => c.kind.startsWith(pfx));
      }
      return components.filter((c) => c.kind === kindOrPrefix);
    },

    hasWire(termId) {
      return (wireCountByTerm.get(termId) ?? 0) > 0;
    },

    wiresOnTerm(termId) {
      return wiresByTerm.get(termId) ?? [];
    },

    /**
     * Traces structural electrical paths upstream from `startTermId` up to `maxHops`
     * toward breakers / RCD supply without crossing load-side return loops.
     */
    traceUpstream(startTermId, { maxHops = 8 } = {}) {
      if (!startTermId || !adj.has(startTermId)) {
        return {
          reachedBreakerOrSupply: false,
          nodes: [],
          wireIds: [],
          termIds: startTermId ? [startTermId] : [],
          hasDeviceKind: () => false,
          some: () => false
        };
      }

      const visited = new Set([startTermId]);
      const parent = new Map();
      const queue = [{ termId: startTermId, depth: 0 }];
      let foundBreakerTerm = null;

      while (queue.length > 0) {
        const { termId, depth } = queue.shift();
        const tMeta = terminalsById.get(termId);
        const comp = tMeta ? compById.get(tMeta.componentId) : null;

        if (depth > 0 && comp && BREAKER_SOURCE_KINDS.has(comp.kind)) {
          foundBreakerTerm = termId;
          break;
        }
        if (depth >= maxHops) continue;

        for (const edge of adj.get(termId) ?? []) {
          if (visited.has(edge.to)) continue;
          visited.add(edge.to);
          parent.set(edge.to, { prev: termId, edge });
          queue.push({ termId: edge.to, depth: depth + 1 });
        }
      }

      const pathNodes = [];
      const pathWireIds = [];
      const pathTermIds = [];

      if (foundBreakerTerm) {
        let cur = foundBreakerTerm;
        while (cur) {
          const tMeta = terminalsById.get(cur);
          const comp = tMeta ? compById.get(tMeta.componentId) : null;
          pathNodes.push({
            termId: cur,
            deviceId: comp?.id ?? null,
            deviceType: comp?.kind ?? null
          });
          pathTermIds.push(cur);
          const p = parent.get(cur);
          if (!p) break;
          if (p.edge.wireId) pathWireIds.push(p.edge.wireId);
          cur = p.prev;
        }
      } else {
        for (const [termId, p] of parent.entries()) {
          const tMeta = terminalsById.get(termId);
          const comp = tMeta ? compById.get(tMeta.componentId) : null;
          pathNodes.push({
            termId,
            deviceId: comp?.id ?? null,
            deviceType: comp?.kind ?? null
          });
          if (p.edge.wireId) pathWireIds.push(p.edge.wireId);
        }
      }

      return {
        reachedBreakerOrSupply: Boolean(foundBreakerTerm),
        nodes: pathNodes,
        wireIds: [...new Set(pathWireIds)],
        termIds: [...new Set(pathTermIds)],
        hasDeviceKind: (pred) => pathNodes.some((n) => n.deviceType && pred(n.deviceType, n)),
        some: (pred) => pathNodes.some(pred)
      };
    }
  };
}

export const COMPLIANCE_RULES = [
  {
    id: 'wire_ampacity',
    severity: 'error',
    check(graph) {
      const issues = [];
      const flaggedIds = new Set();
      for (const w of graph.wires) {
        const maxA = graph.ampacityForMm2(w.diameterMm2);
        const bCurrent = Math.abs(graph.rmsCurrents[w.id] ?? graph.snap?.circuit?.branches?.[w.id]?.current ?? 0);
        if (bCurrent > maxA) {
          flaggedIds.add(w.id);
          issues.push({
            id: `amp_${w.id}`,
            ruleId: 'wire_ampacity',
            severity: 'error',
            wireIds: [w.id],
            termIds: [w.fromTerminalId, w.toTerminalId],
            messageAr: t('compliance.ampacity_msg', { mm2: w.diameterMm2, current: bCurrent.toFixed(1), maxA }),
            fixAr: t('compliance.ampacity_fix')
          });
        }
      }
      // Breaker-to-wire cross-section coordination: check wires downstream of each MCB against its In rating
      for (const mcb of graph.components.filter((c) => c.kind === 'mcb_1pn' || c.kind === 'mcb_3p')) {
        const inA = mcb.ratingA || 16;
        const outTerms = (mcb.terminals || []).filter((tm) => tm.portKey.endsWith('_OUT')).map((tm) => tm.id);
        const visited = new Set(outTerms);
        const q = [...outTerms];
        while (q.length > 0) {
          const cur = q.shift();
          for (const edge of graph.adj.get(cur) ?? []) {
            if (edge.kind === 'wire' && edge.wireId && !flaggedIds.has(edge.wireId)) {
              const w = graph.wires.find((x) => x.id === edge.wireId);
              if (w && w.role !== 'PE') {
                const maxA = graph.ampacityForMm2(w.diameterMm2);
                if (inA > maxA) {
                  flaggedIds.add(w.id);
                  issues.push({
                    id: `amp_coord_${w.id}`,
                    ruleId: 'wire_ampacity',
                    severity: 'non_conforme',
                    wireIds: [w.id],
                    termIds: [w.fromTerminalId, w.toTerminalId],
                    messageAr: t('compliance.ampacity_coord_msg', { inA, mm2: w.diameterMm2, maxA }),
                    fixAr: t('compliance.ampacity_coord_fix', { maxA })
                  });
                }
              }
            }
            if (!visited.has(edge.to)) {
              const tMeta = graph.terminalsById.get(edge.to);
              const nComp = tMeta ? graph.compById.get(tMeta.componentId) : null;
              if (nComp && nComp.id !== mcb.id && BREAKER_SOURCE_KINDS.has(nComp.kind)) continue;
              visited.add(edge.to);
              q.push(edge.to);
            }
          }
        }
      }
      return issues;
    }
  },
  {
    id: 'phase_short',
    severity: 'error',
    check(graph) {
      const issues = [];
      const seenWires = new Set();
      for (const [nodeId, tags] of graph.phaseLabels.entries()) {
        const p2p = (tags.has('L1') && tags.has('L2')) || (tags.has('L2') && tags.has('L3')) || (tags.has('L1') && tags.has('L3'));
        const l2n = (tags.has('L1') || tags.has('L2') || tags.has('L3')) && tags.has('N');
        if (p2p || l2n) {
          const touchingWires = graph.wiresOnTerm(nodeId).map((w) => w.id);
          if (touchingWires.length === 0) continue;
          const fresh = touchingWires.some((wid) => !seenWires.has(wid));
          if (!fresh) continue;
          touchingWires.forEach((wid) => seenWires.add(wid));
          issues.push({
            id: `p2p_${nodeId}`,
            ruleId: 'phase_short',
            severity: 'error',
            wireIds: touchingWires,
            termIds: [nodeId],
            messageAr: p2p ? t('compliance.phase_short_msg') : t('compliance.phase_short_ln_msg'),
            fixAr: t('compliance.phase_short_fix')
          });
        }
      }
      return issues;
    }
  },
  {
    id: 'motor_phase_loss',
    severity: 'error',
    check(graph) {
      const issues = [];
      for (const [id, dir] of Object.entries(graph.motorDirection)) {
        if (dir !== 'phase_loss') continue;
        const termIds = [`${id}__U1`, `${id}__V1`, `${id}__W1`];
        const wireIds = termIds.flatMap((t) => graph.wiresOnTerm(t).map((w) => w.id));
        issues.push({
          id: `mploss_${id}`,
          ruleId: 'motor_phase_loss',
          severity: 'error',
          wireIds: [...new Set(wireIds)],
          termIds,
          messageAr: t('compliance.motor_phase_loss_msg'),
          fixAr: t('compliance.motor_phase_loss_fix')
        });
      }
      return issues;
    }
  },
  {
    id: 'rcd_overload',
    severity: 'error',
    check(graph) {
      const mainsI = Math.max(
        Math.abs(graph.rmsCurrents.br_mains ?? graph.snap?.circuit?.branches?.br_mains?.current ?? 0),
        Math.abs(graph.rmsCurrents.br_mains_ph2 ?? 0),
        Math.abs(graph.rmsCurrents.br_mains_ph3 ?? 0)
      );
      const rcdList = graph.components.filter((c) => getDeviceCapabilities(c.kind).isRcd);
      if (rcdList.length === 0) return [];
      const maxRcdA = Math.max(...rcdList.map((r) => r.ratingA || 40));
      if (mainsI <= maxRcdA) return [];
      const termIds = rcdList.flatMap((r) =>
        (getDeviceSpec(r.kind)?.structuralPaths ?? [['L_IN', 'L_OUT']])
          .filter(([inP]) => inP.startsWith('L'))
          .map(([, outP]) => `${r.id}__${outP}`)
      );
      const wireIds = termIds.flatMap((t) => graph.wiresOnTerm(t).map((w) => w.id));
      return [
        {
          id: 'rcd_ovl',
          ruleId: 'rcd_overload',
          severity: 'error',
          wireIds: [...new Set(wireIds)],
          termIds,
          messageAr: t('compliance.rcd_overload_msg', { current: mainsI.toFixed(1) }),
          fixAr: t('compliance.rcd_overload_fix')
        }
      ];
    }
  },
  {
    id: 'blue_on_phase',
    severity: 'non_conforme',
    check(graph) {
      const LIVE_PORT_KEYS = new Set([
        'COM', 'P1', 'P3', '1', 'NO13', 'NO53', 'NC61', 'NC95', 'NO97', 'X1', 'U1', 'V1', 'W1'
      ]);
      const isLivePort = (pk) => Boolean(pk && (pk.startsWith('L') || pk === 'A1' || LIVE_PORT_KEYS.has(pk)));
      const issues = [];
      for (const w of graph.wires) {
        const fTerm = graph.terminalsById.get(w.fromTerminalId);
        const tTerm = graph.terminalsById.get(w.toTerminalId);
        if (w.color === 'BLUE' && (isLivePort(fTerm?.portKey) || isLivePort(tTerm?.portKey))) {
          const activeStd = getActiveStandard();
          const stdLabel = activeStd.displayName || activeStd.code;
          issues.push({
            id: `col_${w.id}`,
            ruleId: 'blue_on_phase',
            severity: 'non_conforme',
            wireIds: [w.id],
            termIds: [w.fromTerminalId, w.toTerminalId],
            messageAr: t('compliance.blue_phase_msg', { std: stdLabel }),
            fixAr: t('compliance.blue_phase_fix')
          });
        }
      }
      return issues;
    }
  },
  {
    id: 'loose_terminal',
    severity: 'non_conforme',
    check(graph) {
      const issues = [];
      for (const w of graph.wires) {
        const looseFrom = (graph.tightnessMap[w.fromTerminalId] ?? 1) < 0.7;
        const looseTo = (graph.tightnessMap[w.toTerminalId] ?? 1) < 0.7;
        if (!looseFrom && !looseTo) continue;
        const fTerm = graph.terminalsById.get(w.fromTerminalId);
        const tTerm = graph.terminalsById.get(w.toTerminalId);
        const badTerms = [];
        if (looseFrom) badTerms.push(w.fromTerminalId);
        if (looseTo) badTerms.push(w.toTerminalId);
        issues.push({
          id: `loose_${w.id}`,
          ruleId: 'loose_terminal',
          severity: 'non_conforme',
          wireIds: [w.id],
          termIds: badTerms,
          messageAr: t('compliance.loose_msg', { termA: fTerm?.label ?? '', termB: tTerm?.label ?? '' }),
          fixAr: t('compliance.loose_fix')
        });
      }
      return issues;
    }
  },
  {
    id: 'missing_jbox_splice',
    severity: 'non_conforme',
    check(graph) {
      const issues = [];
      for (const dev of getDeviceKindsByCapability('requiresJBoxSplice').flatMap((k) => graph.devicesOfType(k))) {
        const lampL = `${dev.id}__L`;
        if (!graph.hasWire(lampL)) continue;
        const upstreamPath = graph.traceUpstream(lampL, { maxHops: 16 });
        if (!upstreamPath.reachedBreakerOrSupply) continue;
        const passedThroughJBox = upstreamPath.some((n) => getDeviceCapabilities(n.deviceType).isJBox);
        if (!passedThroughJBox) {
          const activeStd = getActiveStandard();
          const stdLabel = activeStd.displayName || activeStd.code;
          issues.push({
            id: `missing_jbox_splice_${dev.id}`,
            ruleId: 'missing_jbox_splice',
            severity: 'non_conforme',
            wireIds: upstreamPath.wireIds,
            termIds: [lampL],
            messageAr: t('compliance.missing_jbox_msg', { std: stdLabel }),
            fixAr: t('compliance.missing_jbox_fix', { std: stdLabel })
          });
        }
      }
      return issues;
    }
  },
  {
    id: 'missing_earth_pe',
    severity: 'non_conforme',
    check(graph) {
      const issues = [];
      const isConnectedToEarthBar = (startPeId) => {
        if (!graph.hasWire(startPeId)) return false;
        const visited = new Set([startPeId]);
        const q = [startPeId];
        while (q.length > 0) {
          const cur = q.shift();
          const tm = graph.terminalsById.get(cur);
          const cp = tm ? graph.compById.get(tm.componentId) : null;
          if (cp && (getDeviceCapabilities(cp.kind).isEarthBar || cur === 'mains__PE')) return true;
          for (const edge of graph.adj.get(cur) ?? []) {
            if (!visited.has(edge.to)) {
              visited.add(edge.to);
              q.push(edge.to);
            }
          }
        }
        return false;
      };
      for (const dev of getDeviceKindsByCapability('requiresEarth').flatMap((k) => graph.devicesOfType(k))) {
        const hasLiveFeed =
          graph.hasWire(`${dev.id}__L`) ||
          graph.hasWire(`${dev.id}__U1`) ||
          graph.hasWire(`${dev.id}__V1`) ||
          graph.hasWire(`${dev.id}__W1`);
        const peId = `${dev.id}__PE`;
        if (hasLiveFeed && !isConnectedToEarthBar(peId)) {
          const activeStd = getActiveStandard();
          const stdLabel = activeStd.displayName || activeStd.code;
          issues.push({
            id: `no_pe_${dev.id}`,
            ruleId: 'missing_earth_pe',
            severity: 'non_conforme',
            wireIds: [],
            termIds: [peId],
            messageAr: t('compliance.missing_pe_msg', { label: dev.label || dev.id, std: stdLabel }),
            fixAr: t('compliance.missing_pe_fix')
          });
        }
      }
      return issues;
    }
  },
  {
    id: 'motor_reverse',
    severity: 'non_conforme',
    check(graph) {
      const issues = [];
      // Intentional 2-contactor forward/reverse circuits legitimately reverse motor phase sequence
      if (graph.devicesOfType('contactor_3p').length >= 2) return issues;
      for (const [id, dir] of Object.entries(graph.motorDirection)) {
        if (dir !== 'reverse') continue;
        const termIds = [`${id}__U1`, `${id}__V1`, `${id}__W1`];
        const wireIds = termIds.flatMap((t) => graph.wiresOnTerm(t).map((w) => w.id));
        issues.push({
          id: `mrev_${id}`,
          ruleId: 'motor_reverse',
          severity: 'non_conforme',
          wireIds: [...new Set(wireIds)],
          termIds,
          messageAr: t('compliance.motor_reverse_msg'),
          fixAr: t('compliance.motor_reverse_fix')
        });
      }
      return issues;
    }
  },
  {
    id: 'industrial_lrd_and_interlock',
    severity: 'non_conforme',
    check(graph) {
      const issues = [];
      const lrdList = graph.devicesOfType('thermal_relay_lrd');
      const contactors = graph.devicesOfType('contactor_3p');
      const motors = graph.devicesOfType('motor_3p');
      const motorWired = motors.some((m) => graph.hasWire(`${m.id}__U1`) || graph.hasWire(`${m.id}__V1`) || graph.hasWire(`${m.id}__W1`));

      const hasPathWithoutCoils = (startTerm, targetPredicate) => {
        if (!graph.adj.has(startTerm)) return false;
        const visited = new Set([startTerm]);
        const q = [startTerm];
        while (q.length > 0) {
          const cur = q.shift();
          if (cur !== startTerm && targetPredicate(cur)) return true;
          for (const edge of graph.adj.get(cur) ?? []) {
            if (!visited.has(edge.to)) {
              visited.add(edge.to);
              q.push(edge.to);
            }
          }
        }
        return false;
      };

      if (motorWired && contactors.length > 0 && lrdList.length === 0) {
        issues.push({
          id: 'missing_lrd_device',
          ruleId: 'industrial_lrd_and_interlock',
          severity: 'non_conforme',
          wireIds: [],
          termIds: contactors.map((k) => `${k.id}__A1`),
          messageAr: t('compliance.missing_lrd_msg'),
          fixAr: t('compliance.missing_lrd_fix')
        });
      }

      for (const lrd of lrdList) {
        const lrdInSeries =
          graph.hasWire(`${lrd.id}__NC95`) &&
          graph.hasWire(`${lrd.id}__NC96`) &&
          hasPathWithoutCoils(`${lrd.id}__NC96`, (tid) => contactors.some((k) => tid === `${k.id}__A1` || tid === `${k.id}__A2`));
        if (motorWired && !lrdInSeries) {
          issues.push({
            id: `lrd_nc_${lrd.id}`,
            ruleId: 'industrial_lrd_and_interlock',
            severity: 'non_conforme',
            wireIds: [],
            termIds: [`${lrd.id}__NC95`, `${lrd.id}__NC96`],
            messageAr: t('compliance.lrd_nc_msg', { label: lrd.label }),
            fixAr: t('compliance.lrd_nc_fix')
          });
        }
      }

      if (contactors.length >= 2 && motorWired) {
        const activeBoth = contactors.filter((k) => k.isClosed).length >= 2;
        const auxNcBlocks = graph.devicesOfType('aux_1no_1nc');
        const ncInterlockedCount = auxNcBlocks.filter(
          (ax) =>
            graph.hasWire(`${ax.id}__NC61`) &&
            graph.hasWire(`${ax.id}__NC62`) &&
            hasPathWithoutCoils(`${ax.id}__NC62`, (tid) => contactors.some((k) => k.id !== ax.attachedToId && tid === `${k.id}__A1`))
        ).length;
        if (activeBoth) {
          issues.push({
            id: 'dual_km_short',
            ruleId: 'industrial_lrd_and_interlock',
            severity: 'error',
            wireIds: [],
            termIds: contactors.map((k) => `${k.id}__A1`),
            messageAr: t('compliance.dual_km_msg'),
            fixAr: t('compliance.dual_km_fix')
          });
        } else if (ncInterlockedCount < 2) {
          issues.push({
            id: 'missing_km_interlock',
            ruleId: 'industrial_lrd_and_interlock',
            severity: 'non_conforme',
            wireIds: [],
            termIds: contactors.map((k) => `${k.id}__A1`),
            messageAr: t('compliance.missing_interlock_msg'),
            fixAr: t('compliance.missing_interlock_fix')
          });
        }
      }
      return issues;
    }
  },
  {
    id: 'missing_local_switch',
    severity: 'suggestion',
    check(graph) {
      const issues = [];
      for (const lamp of getDeviceKindsByCapability('requiresLocalSwitch').flatMap((k) => graph.devicesOfType(k))) {
        const lampL = `${lamp.id}__L`;
        if (!graph.hasWire(lampL)) continue;
        const upstreamPath = graph.traceUpstream(lampL, { maxHops: 16 });
        if (!upstreamPath.reachedBreakerOrSupply) continue;
        const hasControlDevice = upstreamPath.some((n) => CONTROL_DEVICE_KINDS.has(n.deviceType));
        if (!hasControlDevice) {
          issues.push({
            id: `missing_local_switch_${lamp.id}`,
            ruleId: 'missing_local_switch',
            severity: 'suggestion',
            wireIds: upstreamPath.wireIds,
            termIds: [lampL],
            messageAr: t('compliance.missing_switch_msg'),
            fixAr: t('compliance.missing_switch_fix')
          });
        }
      }
      return issues;
    }
  },
  {
    id: 'wire_obstacle_penetration',
    severity: 'non_conforme',
    check(graph) {
      const solidObstacles = buildComponentAABBs(graph.components, graph.enclosureMode !== 'industrial', graph.enclosureMode);
      const tracks = (graph.wires || [])
        .map((w) => {
          const pts = stripHopOverArcs(w.manualWaypoints || w.waypoints || w.orthoWaypoints || []);
          const fT = graph.terminalsById.get(w.fromTerminalId);
          const tT = graph.terminalsById.get(w.toTerminalId);
          const ignoreIds = [fT?.componentId, tT?.componentId].filter(Boolean);
          return {
            id: w.id,
            wireTag: w.id,
            ignoreObstacleIds: ignoreIds,
            samples: pts.map((p) => ({ x: p[0], y: p[1], z: p[2] }))
          };
        })
        .filter((tr) => tr.samples.length >= 2);

      const hits = detectWireObstacleCollisions(tracks, solidObstacles, {
        endpointExemptSegments: 2,
        marginMm: -0.25
      });

      const issues = [];
      const seenWireObs = new Set();
      for (const hit of hits) {
        const key = `${hit.trackId}|${hit.obstacleId}`;
        if (seenWireObs.has(key)) continue;
        seenWireObs.add(key);
        issues.push({
          id: `obs_${hit.trackId}_${hit.obstacleId}`,
          ruleId: 'wire_obstacle_penetration',
          severity: 'non_conforme',
          wireIds: [hit.trackId],
          termIds: [],
          messageAr: t('compliance.obstacle_penetration_msg', {
            obstacle: hit.obstacleLabel,
            x: hit.point.x,
            y: hit.point.y,
            z: hit.point.z
          }),
          fixAr: t('compliance.obstacle_penetration_fix')
        });
      }
      return issues;
    }
  },
  {
    id: 'unprotected_direct_mains',
    severity: 'error',
    check(graph) {
      const issues = [];
      const activeStd = getActiveStandard();
      const stdLabel = activeStd.displayName || activeStd.code;
      const startRoots = ['mains__L', 'mains__L1', 'mains__L2', 'mains__L3'];
      for (const rc of graph.components.filter((c) => getDeviceCapabilities(c.kind).isRcd)) {
        if (rc.kind === 'rcd_4p') {
          startRoots.push(`${rc.id}__L1_IN`, `${rc.id}__L2_IN`, `${rc.id}__L3_IN`, `${rc.id}__L1_OUT`, `${rc.id}__L2_OUT`, `${rc.id}__L3_OUT`);
        } else {
          startRoots.push(`${rc.id}__L_IN`, `${rc.id}__L_OUT`);
        }
      }

      for (const mId of startRoots) {
        if (!graph.adj?.has(mId)) continue;
        const isRcdOut = mId.endsWith('_OUT');
        const visited = new Set([mId]);
        const queue = [{ termId: mId }];
        while (queue.length > 0) {
          const { termId } = queue.shift();
          const tMeta = graph.terminalsById.get(termId);
          const comp = tMeta ? graph.compById.get(tMeta.componentId) : null;
          if (comp && BREAKER_SOURCE_KINDS.has(comp.kind)) {
            const isMcb = comp.kind === 'mcb_1pn' || comp.kind === 'mcb_3p';
            if (isMcb || (!isRcdOut && getDeviceCapabilities(comp.kind).isRcd && termId !== mId)) {
              continue; // Protected behind MCB (or downstream RCD when checking mains)
            }
          }
          if (comp) {
            const caps = getDeviceCapabilities(comp.kind);
            if (caps.isLightLoad || caps.requiresEarth || caps.isMotorLoad || caps.isBell) {
              const badWires = (graph.wiresOnTerm(mId) || []).map((w) => w.id);
              issues.push({
                id: `unprot_${mId}_${comp.id}`,
                ruleId: 'unprotected_direct_mains',
                severity: 'error',
                wireIds: badWires,
                termIds: [mId, termId],
                messageAr: t('compliance.unprotected_mains_msg', { term: tMeta.label || mId, std: stdLabel }),
                fixAr: t('compliance.unprotected_mains_fix')
              });
              break;
            }
          }
          for (const edge of graph.adj.get(termId) ?? []) {
            // Do not cross internally backward through RCD poles when testing *_OUT taps
            if (isRcdOut && edge.kind === 'internal' && comp && getDeviceCapabilities(comp.kind).isRcd) continue;
            if (!visited.has(edge.to)) {
              visited.add(edge.to);
              queue.push({ termId: edge.to });
            }
          }
        }
      }
      return issues;
    }
  }
];

const SEVERITY_RANK = {
  error: 0,
  non_conforme: 1,
  warning: 1,
  suggestion: 2
};

export function runComplianceCheck(circuitGraphOrState) {
  const graph =
    typeof circuitGraphOrState?.devicesOfType === 'function'
      ? circuitGraphOrState
      : buildComplianceGraph(circuitGraphOrState);

  const findings = [];
  for (const rule of COMPLIANCE_RULES) {
    findings.push(...rule.check(graph));
  }
  findings.sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9));
  return findings;
}
