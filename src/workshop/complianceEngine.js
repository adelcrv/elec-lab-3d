/**
 * Independent Layer 3: NF C 15-100 Compliance & Pedagogical Diagnostic Engine.
 * Never alters wire routing or blocks student wiring during drawing (Layers 1 & 2 remain free).
 * Consumes the same electrical graph used by MNA simulation and emits structured findings
 * for 3D highlighting (`wireIds`, `termIds`) and UI alerts (`error`, `non_conforme`, `suggestion`).
 */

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
    // Structural internal paths (closed or open controls/breakers both belong to physical wiring path)
    if (comp.kind === 'mcb_1pn') {
      addEdge(`${comp.id}__L_IN`, `${comp.id}__L_OUT`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
      addEdge(`${comp.id}__N_IN`, `${comp.id}__N_OUT`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
    } else if (comp.kind === 'mcb_3p') {
      ['L1', 'L2', 'L3'].forEach((ph) => {
        addEdge(`${comp.id}__${ph}_IN`, `${comp.id}__${ph}_OUT`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
      });
    } else if (comp.kind === 'rcd_main') {
      addEdge(`${comp.id}__L_IN`, `${comp.id}__L_OUT`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
      addEdge(`${comp.id}__N_IN`, `${comp.id}__N_OUT`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
    } else if (comp.kind === 'rcd_4p') {
      ['L1', 'L2', 'L3', 'N'].forEach((ph) => {
        addEdge(`${comp.id}__${ph}_IN`, `${comp.id}__${ph}_OUT`, { kind: 'internal', compId: comp.id, compKind: comp.kind });
      });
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

const CONTROL_DEVICE_KINDS = new Set([
  'switch_simple',
  'switch_double',
  'switch_va_et_vient',
  'pushbutton_no',
  'pushbutton_nc',
  'emergency_stop',
  'telerupteur',
  'minuterie',
  'contactor_3p',
  'aux_1no_1nc',
  'aux_2no',
  'aux_delay_on'
]);

const BREAKER_SOURCE_KINDS = new Set(['rcd_main', 'rcd_4p', 'mcb_1pn', 'mcb_3p']);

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
    ampacityForMm2 = () => 16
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
    phaseLabels,
    snap,
    rmsCurrents,
    motorDirection,
    tightnessMap,
    ampacityForMm2,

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
      for (const w of graph.wires) {
        const maxA = graph.ampacityForMm2(w.diameterMm2);
        const bCurrent = Math.abs(graph.rmsCurrents[w.id] ?? graph.snap?.circuit?.branches?.[w.id]?.current ?? 0);
        if (bCurrent > maxA) {
          issues.push({
            id: `amp_${w.id}`,
            ruleId: 'wire_ampacity',
            severity: 'error',
            wireIds: [w.id],
            termIds: [w.fromTerminalId, w.toTerminalId],
            messageAr: `مقطع ${w.diameterMm2}mm² غير كافٍ للتيار (${bCurrent.toFixed(1)}A > ${maxA}A)`,
            fixAr: `استبدل السلك بمقطع أكبر يناسب شدة التيار (مثل 2.5mm² للـ 16A/20A أو 6mm² للـ 32A).`
          });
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
      for (const [nodeId, tags] of graph.phaseLabels.entries()) {
        if ((tags.has('L1') && tags.has('L2')) || (tags.has('L2') && tags.has('L3')) || (tags.has('L1') && tags.has('L3'))) {
          const touchingWires = graph.wiresOnTerm(nodeId).map((w) => w.id);
          issues.push({
            id: `p2p_${nodeId}`,
            ruleId: 'phase_short',
            severity: 'error',
            wireIds: touchingWires,
            termIds: [nodeId],
            messageAr: 'خطر قصر بين الأطوار (400V)! راجع وصلات علب التفرع والقواطع.',
            fixAr: 'تأكد من عزل كل طور (L1/L2/L3) داخل موصلات Wago مستقلة وعدم تلاقي طورين في نفس العقدة.'
          });
          break;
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
          messageAr: 'عطل فقدان طور في المحرك ثلاثي الطور — تأكد من توصيل U1/V1/W1!',
          fixAr: 'افحص استمرارية الأطوار الثلاثة (L1 إلى U1، L2 إلى V1، L3 إلى W1) عبر الكونتاكتور والمرحل الحراري.'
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
      const rcdList = graph.components.filter((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
      if (rcdList.length === 0) return [];
      const maxRcdA = Math.max(...rcdList.map((r) => r.ratingA || 40));
      if (mainsI <= maxRcdA) return [];
      const termIds = rcdList.flatMap((r) =>
        r.kind === 'rcd_4p'
          ? [`${r.id}__L1_OUT`, `${r.id}__L2_OUT`, `${r.id}__L3_OUT`]
          : [`${r.id}__L_OUT`]
      );
      const wireIds = termIds.flatMap((t) => graph.wiresOnTerm(t).map((w) => w.id));
      return [
        {
          id: 'rcd_ovl',
          ruleId: 'rcd_overload',
          severity: 'error',
          wireIds: [...new Set(wireIds)],
          termIds,
          messageAr: `حمل زائد على التفاضلي (${mainsI.toFixed(1)}A)`,
          fixAr: 'وزّع الأحمال على قواطع فرعية مناسبة وتأكد من عدم وجود قصر بالدارة.'
        }
      ];
    }
  },
  {
    id: 'blue_on_phase',
    severity: 'non_conforme',
    check(graph) {
      const issues = [];
      for (const w of graph.wires) {
        const fTerm = graph.terminalsById.get(w.fromTerminalId);
        const tTerm = graph.terminalsById.get(w.toTerminalId);
        const onLivePort =
          fTerm?.portKey?.startsWith('L') ||
          tTerm?.portKey?.startsWith('L') ||
          fTerm?.portKey === 'A1';
        if (w.color === 'BLUE' && onLivePort) {
          issues.push({
            id: `col_${w.id}`,
            ruleId: 'blue_on_phase',
            severity: 'non_conforme',
            wireIds: [w.id],
            termIds: [w.fromTerminalId, w.toTerminalId],
            messageAr: 'تنبيه NF C 15-100: اللون الأزرق مخصص للمحايد N فقط',
            fixAr: 'اسلك الطور باللون الأحمر أو البني أو الأسود، والراجع للإنارة بالبرتقالي أو البنفسجي.'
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
          messageAr: `مربط غير مشدود بالمفك VDE (${fTerm?.label ?? ''} أو ${tTerm?.label ?? ''})`,
          fixAr: 'اختر أداة المفك (Tighten) واضغط على المربط المحدد لتثبيته جيداً.'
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
      for (const lamp of graph.devicesOfType('lamp_e27')) {
        const lampL = `${lamp.id}__L`;
        if (!graph.hasWire(lampL)) continue;
        const upstreamPath = graph.traceUpstream(lampL, { maxHops: 8 });
        if (!upstreamPath.reachedBreakerOrSupply) continue;
        const passedThroughJBox = upstreamPath.some((n) => n.deviceType?.startsWith('jbox_'));
        if (!passedThroughJBox) {
          issues.push({
            id: `missing_jbox_splice_${lamp.id}`,
            ruleId: 'missing_jbox_splice',
            severity: 'non_conforme',
            wireIds: upstreamPath.wireIds,
            termIds: [lampL],
            messageAr: 'التغذية وصلت مباشرة دون المرور بعلبة تفرع — مخالف لـ NF C 15-100 (يُشترط نقطة اتصال معلّمة وقابلة للفحص)',
            fixAr: 'مرّر تغذية المصباح وراجعه عبر علبة تفرع (موصلات Wago) للالتزام بتوصيلات NF C 15-100.'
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
      for (const sock of graph.devicesOfType('socket_2pt')) {
        const lId = `${sock.id}__L`;
        const peId = `${sock.id}__PE`;
        if (graph.hasWire(lId) && !graph.hasWire(peId)) {
          issues.push({
            id: `no_pe_${sock.id}`,
            ruleId: 'missing_earth_pe',
            severity: 'non_conforme',
            wireIds: [],
            termIds: [peId],
            messageAr: `المأخذ (${sock.label || sock.id}) غير موصول بالأرضي PE — مخالف لـ NF C 15-100`,
            fixAr: 'اربط مربط الأرضي للمأخذ بموزع الأرضي (الأخضر/الأصفر) عبر علبة التفرع أو مباشرة.'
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
          messageAr: 'تنبيه: تعاكس طورين في المحرك — المحرك يدور في الاتجاه العكسي ↺',
          fixAr: 'اعكس ترتيب سلكين من أسلاك التغذية (مثلاً V1 و W1) لاستعادة الدوران الأمامي.'
        });
      }
      return issues;
    }
  },
  {
    id: 'missing_local_switch',
    severity: 'suggestion',
    check(graph) {
      const issues = [];
      for (const lamp of graph.devicesOfType('lamp_e27')) {
        const lampL = `${lamp.id}__L`;
        if (!graph.hasWire(lampL)) continue;
        const upstreamPath = graph.traceUpstream(lampL, { maxHops: 8 });
        if (!upstreamPath.reachedBreakerOrSupply) continue;
        const hasControlDevice = upstreamPath.some((n) => CONTROL_DEVICE_KINDS.has(n.deviceType));
        if (!hasControlDevice) {
          issues.push({
            id: `missing_local_switch_${lamp.id}`,
            ruleId: 'missing_local_switch',
            severity: 'suggestion',
            wireIds: upstreamPath.wireIds,
            termIds: [lampL],
            messageAr: 'ممارسة مهنية مقترحة: يفضّل التحكم بالمصباح عبر قاطعة أو تيليريبتور/كونتاكتور بدل التغذية المباشرة.',
            fixAr: 'أدرج قاطعة إنارة أو مرحّل تحكم على خط الطور لتسهيل التشغيل والالتزام بالتحكم المحلي.'
          });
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
