/**
 * Interactive SVG Protection & Current Flowchart synced live to the MNA solver
 * and safety analyzer (architecturally modeled on RoverKit's Ii() SVG flow panel).
 */

import { t } from '../i18n/translations.js';

const FLOW_NODES = [
  { id: 'source', x: 24, y: 20, w: 120, h: 36, wireTag: 'br_rcd_L', titleKey: 'flow.src_title', descKey: 'flow.src_desc' },
  { id: 'rcd', x: 174, y: 20, w: 132, h: 36, wireTag: 'br_rcd_to_mcb_L', titleKey: 'flow.rcd_title', descKey: 'flow.rcd_desc' },
  { id: 'mcb', x: 24, y: 84, w: 120, h: 36, wireTag: 'br_mcb_N', titleKey: 'flow.mcb_title', descKey: 'flow.mcb_desc' },
  { id: 'control', x: 174, y: 84, w: 132, h: 36, wireTag: 'br_phase_to_switch', titleKey: 'flow.ctrl_title', descKey: 'flow.ctrl_desc' },
  { id: 'load', x: 99, y: 148, w: 132, h: 38, wireTag: 'br_lamp', titleKey: 'flow.load_title', descKey: 'flow.load_desc' }
];

export function createProtectionFlowchart({ onSelectWireTag }) {
  let card = document.getElementById('flowOverlayCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'flowOverlayCard';
    card.setAttribute('aria-label', 'المخطط الانسيابي الحي للدارة والحماية');
    card.style.display = 'none';
    card.innerHTML = `
      <div class="flow-head">
        <span class="flow-title">${t('flow.title')}</span>
        <button id="flowCloseBtn" type="button" aria-label="${t('drawer.close')}">✕</button>
      </div>
      <svg id="flowSvg" viewBox="0 0 330 202" width="100%" direction="ltr" style="direction:ltr;" aria-hidden="false">
        <defs>
          <marker id="elFlowArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M1 1.5 9 5 1 8.5Z" fill="currentColor" />
          </marker>
        </defs>
        <path class="elf-edge" data-edge="src_rcd" d="M144 38 L174 38" marker-end="url(#elFlowArrow)" />
        <path class="elf-edge" data-edge="rcd_mcb" d="M240 56 L240 70 L84 70 L84 84" marker-end="url(#elFlowArrow)" />
        <path class="elf-edge" data-edge="mcb_ctrl" d="M144 102 L174 102" marker-end="url(#elFlowArrow)" />
        <path class="elf-edge" data-edge="ctrl_load" d="M240 120 L240 167 L231 167" marker-end="url(#elFlowArrow)" />
        <path class="elf-edge" data-edge="load_ret" d="M99 167 L84 167 L84 120" marker-end="url(#elFlowArrow)" />
      </svg>
      <div id="flowLiveStats" class="flow-stats" dir="ltr">230V • 0.00A • ΔI 0.0mA</div>
      <div id="flowNodeDetail" class="flow-detail">${t('flow.hint')}</div>
    `;
    document.body.appendChild(card);
  }

  const svg = card.querySelector('#flowSvg');
  const titleEl = card.querySelector('.flow-title');
  const statsEl = card.querySelector('#flowLiveStats');
  const detailEl = card.querySelector('#flowNodeDetail');
  const closeBtn = card.querySelector('#flowCloseBtn');

  let open = false;
  let selectedId = 'rcd';
  const nodeGroups = new Map();

  for (const n of FLOW_NODES) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'elf-node');
    g.setAttribute('data-node', n.id);
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', '0');
    g.setAttribute('aria-label', t(n.titleKey));
    g.style.cursor = 'pointer';

    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(n.x));
    rect.setAttribute('y', String(n.y));
    rect.setAttribute('rx', '8');
    rect.setAttribute('width', String(n.w));
    rect.setAttribute('height', String(n.h));

    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', String(n.x + n.w / 2));
    txt.setAttribute('y', String(n.y + n.h / 2 + 4));
    txt.setAttribute('text-anchor', 'middle');
    txt.textContent = t(n.titleKey);

    const activateNode = () => {
      selectedId = n.id;
      detailEl.textContent = `${t(n.titleKey)}: ${t(n.descKey)}`;
      for (const [id, ng] of nodeGroups) ng.classList.toggle('is-selected', id === n.id);
      onSelectWireTag?.(n.wireTag);
    };

    g.append(rect, txt);
    g.addEventListener('click', activateNode);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateNode();
      }
    });
    svg.appendChild(g);
    nodeGroups.set(n.id, g);
  }

  function refreshLanguage() {
    if (titleEl) titleEl.textContent = t('flow.title');
    if (closeBtn) closeBtn.setAttribute('aria-label', t('drawer.close'));
    for (const n of FLOW_NODES) {
      const g = nodeGroups.get(n.id);
      const txt = g?.querySelector('text');
      if (txt) txt.textContent = t(n.titleKey);
      if (g) g.setAttribute('aria-label', t(n.titleKey));
    }
    const sel = FLOW_NODES.find((n) => n.id === selectedId);
    if (detailEl) detailEl.textContent = sel ? `${t(sel.titleKey)}: ${t(sel.descKey)}` : t('flow.hint');
  }

  closeBtn?.addEventListener('click', () => setOpen(false));

  function setOpen(val) {
    open = Boolean(val);
    card.style.display = open ? 'flex' : 'none';
    if (!open) onSelectWireTag?.('');
  }

  function updateFromSnapshot(snap, alerts = []) {
    if (!open || !snap?.circuit) return;
    const c = snap.circuit;
    const mainsI = Math.abs(c.branches?.br_mains?.current ?? 0);
    const leakMa = Math.abs(c.residualCurrentMa ?? 0);
    const hasShort = Boolean(c.shortCircuitFault || c.mcbTripped);
    const hasLeak = Boolean(c.rcdTripped || leakMa >= 28);
    const hasLiveOff = alerts.some((a) => a.code === 'HAZARD_LIVE_AT_OFF_LOAD');
    const flowing = Boolean(snap.isConverged) && mainsI > 0.005 && !hasShort && !hasLeak;

    statsEl.textContent = `230V • ${mainsI.toFixed(2)}A • ΔI ${leakMa.toFixed(1)}mA${c.rcdTripped ? ' [TRIP RCD]' : c.mcbTripped ? ' [TRIP MCB]' : ''}`;

    const stateOf = (id) => {
      if (id === 'source') return 'live';
      if (id === 'rcd') return hasLeak ? 'fault' : c.rcdTripped ? 'open' : flowing ? 'live' : 'idle';
      if (id === 'mcb') return hasShort ? 'fault' : c.mcbTripped ? 'open' : flowing ? 'live' : 'idle';
      if (id === 'control') return hasLiveOff ? 'warn' : flowing ? 'live' : 'idle';
      if (id === 'load') return flowing ? 'live' : hasShort || hasLeak ? 'fault' : 'idle';
      return 'idle';
    };

    for (const [id, ng] of nodeGroups) {
      ng.dataset.state = stateOf(id);
      ng.classList.toggle('is-selected', id === selectedId);
    }

    card.querySelectorAll('.elf-edge').forEach((edge) => {
      edge.dataset.active = flowing ? '1' : hasShort || hasLeak ? 'fault' : '0';
    });
  }

  return {
    isOpen: () => open,
    setOpen,
    toggle() {
      setOpen(!open);
      return open;
    },
    refreshLanguage,
    updateFromSnapshot
  };
}
