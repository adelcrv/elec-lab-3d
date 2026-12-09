/**
 * Standardized IEC 60617 / NF C 15-100 Multi-Wire ("Schéma Multifilaire")
 * Vector SVG Schematic Generator for Workshop & Industrial 3D Projects.
 *
 * Pure ES module (zero DOM dependency) so it runs identically in Node tests,
 * desktop/mobile web browsers, and Capacitor Android WebView.
 */

import { getDeviceSpec } from './deviceRegistry.js';
import { getMainsSupplySpec } from './boardLayout.js';

const COLOR_HEX_CAD = Object.freeze({
  RED: '#dc2626',
  BROWN: '#78350f',
  BLACK: '#0f172a',
  GREY: '#334155',
  BLUE: '#2563eb',
  GREEN_YELLOW: '#16a34a',
  ORANGE: '#ea580c',
  VIOLET: '#7c3aed'
});

const COLOR_HEX_BLUEPRINT = Object.freeze({
  RED: '#f87171',
  BROWN: '#d97706',
  BLACK: '#e2e8f0',
  GREY: '#cbd5e1',
  BLUE: '#38bdf8',
  GREEN_YELLOW: '#4ade80',
  ORANGE: '#fb923c',
  VIOLET: '#c084fc'
});

const IEC_META = Object.freeze({
  rcd_main: { code: 'IEC 60617-07-13', nameAr: 'فاصل تفاضلي \u206630mA (1P+N)\u2069', prefix: 'Q' },
  rcd_4p: { code: 'IEC 60617-07-13', nameAr: 'فاصل تفاضلي رباعي \u2066(3P+N)\u2069', prefix: 'Q' },
  mcb_1pn: { code: 'IEC 60617-07-13', nameAr: 'قاطع مغناطوحراري \u2066(1P+N)\u2069', prefix: 'Q' },
  mcb_3p: { code: 'IEC 60617-07-13', nameAr: 'قاطع ثلاثي الطور \u2066(3P)\u2069', prefix: 'Q' },
  contactor_3p: { code: 'IEC 60617-07-13', nameAr: 'كونتاكتور ثلاثي + وشيعة', prefix: 'KM' },
  thermal_relay_lrd: { code: 'IEC 60617-07-12', nameAr: 'مرحل حراري \u2066(95-96 / 97-98)\u2069', prefix: 'F' },
  aux_1no_1nc: { code: 'IEC 60617-07-02', nameAr: 'ملامس مساعد \u20661NO+1NC\u2069', prefix: 'KA' },
  aux_2no: { code: 'IEC 60617-07-02', nameAr: 'ملامس مساعد \u20662NO\u2069', prefix: 'KA' },
  aux_delay_on: { code: 'IEC 60617-07-15', nameAr: 'ملامس تأخير زمني \u2066ON-Delay\u2069', prefix: 'KT' },
  telerupteur: { code: 'IEC 60617-07-15', nameAr: 'مرحل قلاب (\u2066Télérupteur\u2069)', prefix: 'K' },
  minuterie: { code: 'IEC 60617-07-15', nameAr: 'مؤقتة إنارة السلم', prefix: 'KT' },
  busbar_pe: { code: 'IEC 60617-02-15', nameAr: 'موزع التأريض الأرضي \u2066PE\u2069', prefix: 'PE' },
  jbox_small: { code: 'NF C 15-100 / WAGO', nameAr: 'علبة تفرع صغيرة (3 واغو)', prefix: 'X' },
  jbox_medium: { code: 'NF C 15-100 / WAGO', nameAr: 'علبة تفرع متوسطة (5 واغو)', prefix: 'X' },
  jbox_large: { code: 'NF C 15-100 / WAGO', nameAr: 'علبة تفرع صناعية (8 واغو)', prefix: 'X' },
  switch_simple: { code: 'IEC 60617-11-14', nameAr: 'قاطعة بسيطة (\u2066Simple\u2069)', prefix: 'S' },
  switch_double: { code: 'IEC 60617-11-14', nameAr: 'قاطعة مزدوجة (\u2066Double\u2069)', prefix: 'S' },
  switch_va_et_vient: { code: 'IEC 60617-11-14', nameAr: 'قاطعة ذهاب وإياب (\u2066SPDT\u2069)', prefix: 'S' },
  pushbutton_no: { code: 'IEC 60617-07-02', nameAr: 'زر تشغيل لحظي (\u2066NO 13-14\u2069)', prefix: 'S' },
  pushbutton_nc: { code: 'IEC 60617-07-02', nameAr: 'زر إيقاف لحظي (\u2066NC 11-12\u2069)', prefix: 'S' },
  emergency_stop: { code: 'IEC 60617-07-02', nameAr: 'زر إيقاف طارئ (\u2066AU NC\u2069)', prefix: 'AU' },
  selector_2pos: { code: 'IEC 60617-07-02', nameAr: 'مفتاح اختيار \u2066(0-1)\u2069', prefix: 'SA' },
  selector_3pos: { code: 'IEC 60617-07-02', nameAr: 'مفتاح اختيار \u2066(1-0-2)\u2069', prefix: 'SA' },
  lamp_e27: { code: 'IEC 60617-08-10', nameAr: 'مصباح إنارة \u2066(230V~)\u2069', prefix: 'H' },
  bell_230v: { code: 'IEC 60617-08-10', nameAr: 'جرس كهربائي \u2066(230V~)\u2069', prefix: 'HA' },
  socket_2pt: { code: 'IEC 60617-11-13', nameAr: 'مأخذ تيار أرضي \u2066(2P+T)\u2069', prefix: 'XS' },
  pilot_green: { code: 'IEC 60617-08-10', nameAr: 'ضوء إشارة أخضر (تشغيل)', prefix: 'H' },
  pilot_orange: { code: 'IEC 60617-08-10', nameAr: 'ضوء إشارة برتقالي (إنذار)', prefix: 'H' },
  pilot_red: { code: 'IEC 60617-08-10', nameAr: 'ضوء إشارة أحمر (توقف)', prefix: 'H' },
  motor_3p: { code: 'IEC 60617-06-04', nameAr: 'محرك تحريضي ثلاثي الطور \u2066M3~\u2069', prefix: 'M' }
});

function escXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getWireStroke(color, theme) {
  const map = theme === 'blueprint' ? COLOR_HEX_BLUEPRINT : COLOR_HEX_CAD;
  return map[color] || map.RED;
}

function getThemePalette(theme) {
  if (theme === 'blueprint') {
    return {
      bg: '#071327',
      sheetFill: '#0b1b36',
      gridStroke: 'rgba(56, 189, 248, 0.09)',
      frameStroke: '#38bdf8',
      ink: '#f1f5f9',
      muted: '#94a3b8',
      subInk: '#7dd3fc',
      boxFill: '#0f2344',
      boxDash: '#475569',
      accentBlue: '#38bdf8',
      accentAmber: '#fbbf24',
      accentGreen: '#4ade80',
      accentRed: '#f87171',
      pinBg: '#071327'
    };
  }
  return {
    bg: '#f1f5f9',
    sheetFill: '#ffffff',
    gridStroke: 'rgba(15, 23, 42, 0.06)',
    frameStroke: '#0f172a',
    ink: '#0f172a',
    muted: '#475569',
    subInk: '#0369a1',
    boxFill: '#f8fafc',
    boxDash: '#94a3b8',
    accentBlue: '#1d4ed8',
    accentAmber: '#b45309',
    accentGreen: '#15803d',
    accentRed: '#b91c1c',
    pinBg: '#ffffff'
  };
}

/**
 * Assign IEC 81346 schematic reference tags (Q0, Q1, KM1, F1, S1, H1, M1...).
 */
function assignReferenceTags(components) {
  const counters = new Map();
  const tags = new Map();
  const sorted = [...components].sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  for (const c of sorted) {
    const meta = IEC_META[c.kind] || { prefix: 'K' };
    const pfx = meta.prefix;
    if (c.kind === 'busbar_pe') {
      tags.set(c.id, 'PE');
      continue;
    }
    if ((c.kind === 'rcd_main' || c.kind === 'rcd_4p') && !counters.has('RCD')) {
      counters.set('RCD', 1);
      tags.set(c.id, 'Q0');
      continue;
    }
    const n = (counters.get(pfx) ?? 0) + 1;
    counters.set(pfx, n);
    tags.set(c.id, `${pfx}${n}`);
  }
  return tags;
}

/**
 * Draw an IEC 60617 vector device symbol and return exact SVG markup + absolute pin coords.
 */
function renderDeviceSymbolSvg(comp, cx, cy, refTag, P, theme) {
  const k = comp.kind;
  const g = [];
  const pins = {}; // portKey -> { x, y, dir: 'top'|'bot'|'left'|'right', label }
  const stroke = P.ink;
  const muted = P.muted;

  const pinDot = (portKey, x, y, dir, lblText, lblDx = 0, lblDy = 0, lblAnchor = 'middle') => {
    pins[portKey] = { x, y, dir, label: lblText };
    g.push(`<circle cx="${x}" cy="${y}" r="2.7" fill="${P.pinBg}" stroke="${stroke}" stroke-width="1.4" />`);
    if (lblText) {
      g.push(
        `<text x="${x + lblDx}" y="${y + lblDy}" text-anchor="${lblAnchor}" fill="${muted}" font-family="monospace" font-size="9" font-weight="700">${escXml(lblText)}</text>`
      );
    }
  };

  if (k === 'rcd_main' || k === 'mcb_1pn') {
    const isRcd = k === 'rcd_main';
    const xN = cx - 20;
    const xL = cx + 20;
    const yTop = cy - 42;
    const yBot = cy + 42;
    g.push(`<rect x="${cx - 42}" y="${cy - 34}" width="84" height="68" rx="4" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    // Neutral pole vertical with contact gap
    g.push(`<path d="M${xN} ${yTop} V${cy - 14} M${xN} ${yBot} V${cy + 14}" stroke="${getWireStroke('BLUE', theme)}" stroke-width="1.8" />`);
    g.push(`<path d="M${xN} ${cy + 14} L${xN - 10} ${cy - 10}" stroke="${stroke}" stroke-width="2" />`);
    g.push(`<line x1="${xN - 4}" y1="${cy - 18}" x2="${xN + 4}" y2="${cy - 10}" stroke="${stroke}" stroke-width="1.4" />`);
    // Phase pole with thermal-magnetic breaker symbol
    g.push(`<path d="M${xL} ${yTop} V${cy - 14} M${xL} ${yBot} V${cy + 14}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.8" />`);
    g.push(`<path d="M${xL} ${cy + 14} L${xL - 10} ${cy - 10}" stroke="${stroke}" stroke-width="2" />`);
    g.push(`<path d="M${xL - 3} ${cy - 17} L${xL + 3} ${cy - 11} M${xL + 3} ${cy - 17} L${xL - 3} ${cy - 11}" stroke="${stroke}" stroke-width="1.4" />`);
    // Mechanical trip bar linking N & L
    g.push(`<line x1="${xN - 5}" y1="${cy + 2}" x2="${xL - 5}" y2="${cy + 2}" stroke="${muted}" stroke-dasharray="3 2" stroke-width="1.3" />`);
    if (isRcd) {
      g.push(`<ellipse cx="${cx}" cy="${cy + 22}" rx="28" ry="6.5" fill="none" stroke="${P.accentAmber}" stroke-width="1.8" />`);
      g.push(`<text x="${cx}" y="${cy - 22}" text-anchor="middle" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)} • 40A/30mA</text>`);
    } else {
      const rA = comp.ratingA || 16;
      g.push(`<rect x="${xL + 6}" y="${cy - 8}" width="8" height="16" fill="none" stroke="${stroke}" stroke-width="1.2" />`);
      g.push(`<text x="${cx}" y="${cy - 22}" text-anchor="middle" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)} • C${rA}</text>`);
    }
    pinDot('N_IN', xN, yTop, 'top', 'N↑', -7, -6, 'end');
    pinDot('L_IN', xL, yTop, 'top', 'L↑', 7, -6, 'start');
    pinDot('N_OUT', xN, yBot, 'bot', 'N↓', -7, 13, 'end');
    pinDot('L_OUT', xL, yBot, 'bot', 'L↓', 7, 13, 'start');
    return { svg: g.join(''), pins, width: 96, height: 96 };
  }

  if (k === 'rcd_4p' || k === 'mcb_3p') {
    const is4P = k === 'rcd_4p';
    const poles = is4P
      ? [
          { keyIn: 'N_IN', keyOut: 'N_OUT', lbl: 'N', color: 'BLUE', dx: -45 },
          { keyIn: 'L1_IN', keyOut: 'L1_OUT', lbl: 'L1', color: 'RED', dx: -15 },
          { keyIn: 'L2_IN', keyOut: 'L2_OUT', lbl: 'L2', color: 'BROWN', dx: 15 },
          { keyIn: 'L3_IN', keyOut: 'L3_OUT', lbl: 'L3', color: 'BLACK', dx: 45 }
        ]
      : [
          { keyIn: 'L1_IN', keyOut: 'L1_OUT', lbl: 'L1', color: 'RED', dx: -30 },
          { keyIn: 'L2_IN', keyOut: 'L2_OUT', lbl: 'L2', color: 'BROWN', dx: 0 },
          { keyIn: 'L3_IN', keyOut: 'L3_OUT', lbl: 'L3', color: 'BLACK', dx: 30 }
        ];
    const hw = is4P ? 66 : 52;
    const yTop = cy - 44;
    const yBot = cy + 44;
    g.push(`<rect x="${cx - hw}" y="${cy - 36}" width="${hw * 2}" height="72" rx="4" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    for (const p of poles) {
      const px = cx + p.dx;
      const col = getWireStroke(p.color, theme);
      g.push(`<path d="M${px} ${yTop} V${cy - 14} M${px} ${yBot} V${cy + 14}" stroke="${col}" stroke-width="1.8" />`);
      g.push(`<path d="M${px} ${cy + 14} L${px - 9} ${cy - 10}" stroke="${stroke}" stroke-width="2" />`);
      g.push(`<path d="M${px - 3} ${cy - 17} L${px + 3} ${cy - 11} M${px + 3} ${cy - 17} L${px - 3} ${cy - 11}" stroke="${stroke}" stroke-width="1.3" />`);
      pinDot(p.keyIn, px, yTop, 'top', p.lbl, 0, -7);
      pinDot(p.keyOut, px, yBot, 'bot', p.lbl, 0, 14);
    }
    g.push(`<line x1="${cx + poles[0].dx - 5}" y1="${cy + 2}" x2="${cx + poles[poles.length - 1].dx - 5}" y2="${cy + 2}" stroke="${muted}" stroke-dasharray="3 2" stroke-width="1.3" />`);
    if (is4P) {
      g.push(`<ellipse cx="${cx}" cy="${cy + 22}" rx="54" ry="6.5" fill="none" stroke="${P.accentAmber}" stroke-width="1.8" />`);
      g.push(`<text x="${cx}" y="${cy - 23}" text-anchor="middle" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)} • 4P 30mA</text>`);
    } else {
      g.push(`<text x="${cx}" y="${cy - 23}" text-anchor="middle" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)} • 3P C${comp.ratingA || 16}</text>`);
    }
    return { svg: g.join(''), pins, width: hw * 2 + 18, height: 100 };
  }

  if (k === 'contactor_3p') {
    const hw = 78;
    const yTop = cy - 44;
    const yBot = cy + 44;
    g.push(`<rect x="${cx - hw}" y="${cy - 36}" width="${hw * 2}" height="72" rx="4" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    const poles = [
      { top: 'L1', bot: 'T1', tLbl: '1/L1', bLbl: '2/T1', dx: -54, c: 'RED' },
      { top: 'L2', bot: 'T2', tLbl: '3/L2', bLbl: '4/T2', dx: -26, c: 'BROWN' },
      { top: 'L3', bot: 'T3', tLbl: '5/L3', bLbl: '6/T3', dx: 2, c: 'BLACK' }
    ];
    for (const p of poles) {
      const px = cx + p.dx;
      const col = getWireStroke(p.c, theme);
      g.push(`<path d="M${px} ${yTop} V${cy - 12} M${px} ${yBot} V${cy + 12}" stroke="${col}" stroke-width="2" />`);
      g.push(`<path d="M${px} ${cy + 12} L${px - 8} ${cy - 10}" stroke="${stroke}" stroke-width="2" />`);
      g.push(`<circle cx="${px}" cy="${cy - 12}" r="1.8" fill="none" stroke="${stroke}" stroke-width="1.3" />`);
      pinDot(p.top, px, yTop, 'top', p.tLbl, 0, -7);
      pinDot(p.bot, px, yBot, 'bot', p.bLbl, 0, 14);
    }
    // Aux 13-14 NO contact
    const xNo = cx + 30;
    g.push(`<path d="M${xNo} ${yTop} V${cy - 12} M${xNo} ${yBot} V${cy + 12}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" />`);
    g.push(`<path d="M${xNo} ${cy + 12} L${xNo - 7} ${cy - 9}" stroke="${stroke}" stroke-width="1.8" />`);
    pinDot('NO13', xNo, yTop, 'top', '13', 0, -7);
    pinDot('NO14', xNo, yBot, 'bot', '14', 0, 14);
    // Coil A1-A2 IEC rectangle
    const xCoil = cx + 58;
    g.push(`<path d="M${xCoil} ${yTop} V${cy - 14} M${xCoil} ${yBot} V${cy + 14}" stroke="${getWireStroke('VIOLET', theme)}" stroke-width="1.6" />`);
    g.push(`<rect x="${xCoil - 11}" y="${cy - 14}" width="22" height="28" fill="${P.pinBg}" stroke="${P.accentBlue}" stroke-width="1.8" />`);
    g.push(`<text x="${xCoil}" y="${cy + 4}" text-anchor="middle" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)}</text>`);
    pinDot('A1', xCoil, yTop, 'top', 'A1', 0, -7);
    pinDot('A2', xCoil, yBot, 'bot', 'A2', 0, 14);
    // Dashed mechanical drive line linking coil to all contacts
    g.push(`<line x1="${cx - 58}" y1="${cy + 1}" x2="${xCoil - 11}" y2="${cy + 1}" stroke="${muted}" stroke-dasharray="4 2" stroke-width="1.2" />`);
    return { svg: g.join(''), pins, width: hw * 2 + 18, height: 100 };
  }

  if (k === 'thermal_relay_lrd') {
    const hw = 74;
    const yTop = cy - 34;
    const yBot = cy + 36;
    g.push(`<rect x="${cx - hw}" y="${cy - 28}" width="${hw * 2}" height="56" rx="4" fill="${P.boxFill}" stroke="${P.accentAmber}" stroke-dasharray="3 2" stroke-width="1.3" />`);
    const poles = [
      { key: 'T1_OUT', lbl: 'T1', dx: -54, c: 'RED' },
      { key: 'T2_OUT', lbl: 'T2', dx: -26, c: 'BROWN' },
      { key: 'T3_OUT', lbl: 'T3', dx: 2, c: 'BLACK' }
    ];
    for (const p of poles) {
      const px = cx + p.dx;
      const col = getWireStroke(p.c, theme);
      // IEC bimetallic thermal element (square-step hook)
      g.push(`<path d="M${px} ${yTop} V${cy - 10} H${px + 7} V${cy + 10} H${px} V${yBot}" fill="none" stroke="${col}" stroke-width="2" />`);
      pinDot(p.key, px, yBot, 'bot', p.lbl, 0, 14);
    }
    // Aux 95-96 NC (continuous closed contact path)
    const xNcIn = cx + 24;
    const xNcOut = cx + 40;
    g.push(`<path d="M${xNcIn} ${yBot} V${cy - 6} L${xNcOut - 2} ${cy - 14} M${xNcOut} ${cy - 12} V${yBot}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.5" fill="none" />`);
    g.push(`<path d="M${xNcIn} ${cy - 12} H${xNcOut} M${xNcOut} ${cy - 12} V${cy - 6}" stroke="${stroke}" stroke-width="1.7" fill="none" />`);
    pinDot('NC95', xNcIn, yBot, 'bot', '95', -2, 14);
    pinDot('NC96', xNcOut, yBot, 'bot', '96', 2, 14);
    // Aux 97-98 NO
    const xNoIn = cx + 54;
    const xNoOut = cx + 68;
    g.push(`<path d="M${xNoIn} ${yBot} V${cy - 2} M${xNoOut} ${yBot} V${cy - 2}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.5" />`);
    g.push(`<path d="M${xNoIn} ${cy - 2} L${xNoOut - 4} ${cy - 15}" stroke="${stroke}" stroke-width="1.8" />`);
    pinDot('NO97', xNoIn, yBot, 'bot', '97', -2, 14);
    pinDot('NO98', xNoOut, yBot, 'bot', '98', 2, 14);
    g.push(`<text x="${cx}" y="${cy - 16}" text-anchor="middle" fill="${P.accentAmber}" font-size="9" font-weight="800">${escXml(refTag)} • LRD ${comp.ratingA || 16}A</text>`);
    return { svg: g.join(''), pins, width: hw * 2 + 16, height: 84 };
  }

  if (k === 'aux_1no_1nc' || k === 'aux_2no' || k === 'aux_delay_on') {
    const yTop = cy - 36;
    const yBot = cy + 36;
    g.push(`<rect x="${cx - 34}" y="${cy - 28}" width="68" height="56" rx="4" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    const leftX = cx - 15;
    const rightX = cx + 15;
    const isDelay = k === 'aux_delay_on';
    const isTwoNo = k === 'aux_2no';
    // Left pole
    if (isDelay) {
      // 55-56 NC delayed
      g.push(`<path d="M${leftX} ${yTop} V${cy - 10} H${leftX + 6} M${leftX} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" fill="none" />`);
      g.push(`<path d="M${leftX} ${cy + 10} L${leftX + 5} ${cy - 12}" stroke="${stroke}" stroke-width="1.8" />`);
      g.push(`<path d="M${leftX - 8} ${cy - 4} Q${leftX - 13} ${cy} ${leftX - 8} ${cy + 4}" fill="none" stroke="${P.accentAmber}" stroke-width="1.4" />`);
      pinDot('NC55', leftX, yTop, 'top', '55', 0, -7);
      pinDot('NC56', leftX, yBot, 'bot', '56', 0, 14);
    } else {
      g.push(`<path d="M${leftX} ${yTop} V${cy - 10} M${leftX} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" />`);
      g.push(`<path d="M${leftX} ${cy + 10} L${leftX - 7} ${cy - 9}" stroke="${stroke}" stroke-width="1.8" />`);
      pinDot('NO53', leftX, yTop, 'top', '53', 0, -7);
      pinDot('NO54', leftX, yBot, 'bot', '54', 0, 14);
    }
    // Right pole
    if (isTwoNo || isDelay) {
      const k1 = isDelay ? 'NO67' : 'NO63';
      const k2 = isDelay ? 'NO68' : 'NO64';
      const l1 = isDelay ? '67' : '63';
      const l2 = isDelay ? '68' : '64';
      g.push(`<path d="M${rightX} ${yTop} V${cy - 10} M${rightX} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" />`);
      g.push(`<path d="M${rightX} ${cy + 10} L${rightX - 7} ${cy - 9}" stroke="${stroke}" stroke-width="1.8" />`);
      if (isDelay) {
        g.push(`<path d="M${rightX - 8} ${cy - 4} Q${rightX - 13} ${cy} ${rightX - 8} ${cy + 4}" fill="none" stroke="${P.accentAmber}" stroke-width="1.4" />`);
      }
      pinDot(k1, rightX, yTop, 'top', l1, 0, -7);
      pinDot(k2, rightX, yBot, 'bot', l2, 0, 14);
    } else {
      g.push(`<path d="M${rightX} ${yTop} V${cy - 10} H${rightX + 6} M${rightX} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" fill="none" />`);
      g.push(`<path d="M${rightX} ${cy + 10} L${rightX + 5} ${cy - 12}" stroke="${stroke}" stroke-width="1.8" />`);
      pinDot('NC61', rightX, yTop, 'top', '61', 0, -7);
      pinDot('NC62', rightX, yBot, 'bot', '62', 0, 14);
    }
    g.push(`<text x="${cx}" y="${cy - 18}" text-anchor="middle" fill="${P.accentBlue}" font-size="8.5" font-weight="800">${escXml(refTag)}${isDelay ? ` (${comp.delaySec || 3}s)` : ''}</text>`);
    return { svg: g.join(''), pins, width: 82, height: 86 };
  }

  if (k === 'telerupteur' || k === 'minuterie') {
    const yTop = cy - 40;
    const yBot = cy + 40;
    const xCoil = cx - 18;
    const xSw = cx + 18;
    g.push(`<rect x="${cx - 42}" y="${cy - 32}" width="84" height="64" rx="4" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    g.push(`<path d="M${xCoil} ${yTop} V${cy - 13} M${xCoil} ${yBot} V${cy + 13}" stroke="${getWireStroke('VIOLET', theme)}" stroke-width="1.6" />`);
    g.push(`<rect x="${xCoil - 11}" y="${cy - 13}" width="22" height="26" fill="${P.pinBg}" stroke="${P.accentBlue}" stroke-width="1.8" />`);
    g.push(`<path d="M${xCoil - 11} ${cy - 4} H${xCoil + 11}" stroke="${P.accentBlue}" stroke-width="1" />`);
    g.push(`<text x="${xCoil}" y="${cy + 8}" text-anchor="middle" fill="${P.accentBlue}" font-size="8.5" font-weight="800">${escXml(refTag)}</text>`);
    g.push(`<text x="${cx}" y="${cy - 38}" text-anchor="middle" fill="${P.accentAmber}" font-size="8.5" font-weight="800">${k === 'minuterie' ? `⏱ ${comp.delaySec || 6}s` : '⚡ TL'}</text>`);
    g.push(`<path d="M${xSw} ${yTop} V${cy - 12} M${xSw} ${yBot} V${cy + 12}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.7" />`);
    g.push(`<path d="M${xSw} ${cy + 12} L${xSw - 8} ${cy - 10}" stroke="${stroke}" stroke-width="2" />`);
    g.push(`<line x1="${xCoil + 11}" y1="${cy}" x2="${xSw - 4}" y2="${cy}" stroke="${muted}" stroke-dasharray="3 2" stroke-width="1.2" />`);
    if (k === 'telerupteur') {
      pinDot('A1', xCoil, yTop, 'top', 'A1', -6, -6, 'end');
      pinDot('A2', xCoil, yBot, 'bot', 'A2', -6, 13, 'end');
      pinDot('1', xSw, yTop, 'top', '1', 6, -6, 'start');
      pinDot('2', xSw, yBot, 'bot', '2', 6, 13, 'start');
    } else {
      pinDot('N', xCoil, yTop, 'top', 'N', -6, -6, 'end');
      pinDot('B', xCoil, yBot, 'bot', 'B', -6, 13, 'end');
      pinDot('L', xSw, yTop, 'top', 'L', 6, -6, 'start');
      pinDot('4', xSw, yBot, 'bot', '4', 6, 13, 'start');
    }
    return { svg: g.join(''), pins, width: 96, height: 94 };
  }

  if (k === 'busbar_pe') {
    const hw = 64;
    const peCol = getWireStroke('GREEN_YELLOW', theme);
    g.push(`<rect x="${cx - hw}" y="${cy - 16}" width="${hw * 2}" height="32" rx="4" fill="${P.boxFill}" stroke="${peCol}" stroke-width="1.8" />`);
    g.push(`<line x1="${cx - hw + 10}" y1="${cy}" x2="${cx + hw - 10}" y2="${cy}" stroke="${peCol}" stroke-width="3" />`);
    // Earth ground symbol attached bottom
    g.push(`<path d="M${cx} ${cy} V${cy + 26} M${cx - 10} ${cy + 26} H${cx + 10} M${cx - 6} ${cy + 30} H${cx + 6} M${cx - 2.5} ${cy + 34} H${cx + 2.5}" stroke="${peCol}" stroke-width="2" />`);
    g.push(`<text x="${cx}" y="${cy - 22}" text-anchor="middle" fill="${peCol}" font-size="9.5" font-weight="800">PE Terre</text>`);
    for (let i = 1; i <= 6; i++) {
      const px = cx - 50 + (i - 1) * 20;
      pinDot(`PE_${i}`, px, cy + 16, 'bot', `${i}`, 0, 12);
    }
    return { svg: g.join(''), pins, width: hw * 2 + 12, height: 58 };
  }

  if (k.startsWith('jbox_')) {
    const spec = getDeviceSpec(k);
    const terms = spec?.terminals || [];
    const perRow = Math.max(4, Math.ceil(terms.length / 2));
    const pinPitch = terms.length > 14 ? 26 : 24;
    const hw = Math.max(70, Math.ceil((perRow * pinPitch) / 2) + 16);
    const hh = terms.length > 14 ? 38 : 30;
    g.push(`<rect x="${cx - hw}" y="${cy - hh}" width="${hw * 2}" height="${hh * 2}" rx="6" fill="${P.boxFill}" stroke="${P.accentAmber}" stroke-dasharray="5 3" stroke-width="1.5" />`);
    g.push(`<text x="${cx}" y="${cy - hh - 6}" text-anchor="middle" fill="${P.accentAmber}" font-size="9.5" font-weight="800">${escXml(refTag)} • ${escXml(comp.label || 'علبة تفرع')}</text>`);
    // Group pins cleanly top & bottom edges inside WAGO junction block without overlapping short labels
    const topTerms = terms.filter((_, idx) => idx < Math.ceil(terms.length / 2));
    const botTerms = terms.filter((_, idx) => idx >= Math.ceil(terms.length / 2));
    const placeRow = (arr, y, dir, dyLbl) => {
      const span = Math.max(pinPitch, (arr.length - 1) * pinPitch);
      arr.forEach((td, i) => {
        const px = cx - span * 0.5 + i * pinPitch;
        pinDot(td.portKey, px, y, dir, td.portKey.replace('W', ''), 0, dyLbl);
      });
    };
    placeRow(topTerms, cy - hh, 'top', -6);
    placeRow(botTerms, cy + hh, 'bot', 12);
    // Internal horizontal bus links per Wago block (pairs/triples sharing same base prefix)
    g.push(`<line x1="${cx - hw + 10}" y1="${cy}" x2="${cx + hw - 10}" y2="${cy}" stroke="${muted}" stroke-dasharray="2 3" stroke-width="1" />`);
    return { svg: g.join(''), pins, width: hw * 2 + 16, height: hh * 2 + 24 };
  }

  if (k === 'switch_simple' || k === 'switch_double' || k === 'switch_va_et_vient') {
    const yTop = cy - 32;
    const yBot = cy + 32;
    g.push(`<rect x="${cx - 34}" y="${cy - 24}" width="68" height="48" rx="4" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    if (k === 'switch_simple') {
      g.push(`<path d="M${cx} ${yTop} V${cy - 10} M${cx} ${yBot} V${cy + 10}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.8" />`);
      g.push(`<path d="M${cx} ${cy + 10} L${cx - 10} ${cy - 9}" stroke="${stroke}" stroke-width="2" />`);
      pinDot('L', cx, yTop, 'top', 'L', 7, -5, 'start');
      pinDot('OUT1', cx, yBot, 'bot', '1', 7, 12, 'start');
    } else if (k === 'switch_double') {
      const x1 = cx - 12;
      const x2 = cx + 12;
      g.push(`<path d="M${cx} ${yTop} V${cy - 16} H${x1} V${cy - 10} M${cx} ${cy - 16} H${x2} V${cy - 10}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.6" fill="none" />`);
      g.push(`<path d="M${x1} ${cy + 10} V${yBot} M${x2} ${cy + 10} V${yBot}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" />`);
      g.push(`<path d="M${x1} ${cy + 10} L${x1 - 7} ${cy - 9} M${x2} ${cy + 10} L${x2 - 7} ${cy - 9}" stroke="${stroke}" stroke-width="1.8" />`);
      pinDot('L', cx, yTop, 'top', 'L', 7, -5, 'start');
      pinDot('OUT1', x1, yBot, 'bot', '1', -4, 13);
      pinDot('OUT2', x2, yBot, 'bot', '2', 4, 13);
    } else {
      const x1 = cx - 14;
      const x2 = cx + 14;
      g.push(`<path d="M${cx} ${yTop} V${cy - 12} M${x1} ${yBot} V${cy + 10} M${x2} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" />`);
      g.push(`<path d="M${cx} ${cy - 12} L${x1} ${cy + 10}" stroke="${stroke}" stroke-width="2" />`);
      pinDot('COM', cx, yTop, 'top', 'COM', 7, -5, 'start');
      pinDot('N1', x1, yBot, 'bot', '1', -4, 13);
      pinDot('N2', x2, yBot, 'bot', '2', 4, 13);
    }
    g.push(`<text x="${cx - 28}" y="${cy - 12}" fill="${P.accentBlue}" font-size="9" font-weight="800">${escXml(refTag)}</text>`);
    return { svg: g.join(''), pins, width: 78, height: 76 };
  }

  if (k === 'pushbutton_no' || k === 'pushbutton_nc' || k === 'emergency_stop' || k === 'selector_2pos' || k === 'selector_3pos') {
    const yTop = cy - 32;
    const yBot = cy + 32;
    const isNc = k === 'pushbutton_nc' || k === 'emergency_stop';
    const isSel3 = k === 'selector_3pos';
    g.push(`<rect x="${cx - 34}" y="${cy - 24}" width="68" height="48" rx="4" fill="${P.boxFill}" stroke="${k === 'emergency_stop' ? P.accentRed : P.boxDash}" stroke-dasharray="3 2" stroke-width="1.2" />`);
    if (isSel3) {
      const x1 = cx - 14;
      const x2 = cx + 14;
      g.push(`<path d="M${cx} ${yTop} V${cy - 12} M${x1} ${yBot} V${cy + 10} M${x2} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.6" />`);
      g.push(`<path d="M${cx} ${cy - 12} L${x1} ${cy + 10}" stroke="${stroke}" stroke-width="2" />`);
      pinDot('COM', cx, yTop, 'top', '13', 7, -5, 'start');
      pinDot('OUT1', x1, yBot, 'bot', '14', -4, 13);
      pinDot('OUT2', x2, yBot, 'bot', '24', 4, 13);
    } else if (isNc) {
      g.push(`<path d="M${cx} ${yTop} V${cy - 10} H${cx + 8} M${cx} ${yBot} V${cy + 10}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.7" fill="none" />`);
      g.push(`<path d="M${cx} ${cy + 10} L${cx + 7} ${cy - 12}" stroke="${stroke}" stroke-width="2" />`);
      // Actuator stem (+ mushroom cap for AU)
      g.push(`<line x1="${cx - 18}" y1="${cy}" x2="${cx + 3}" y2="${cy}" stroke="${muted}" stroke-dasharray="2 2" stroke-width="1.4" />`);
      if (k === 'emergency_stop') {
        g.push(`<path d="M${cx - 18} ${cy - 9} A9 9 0 0 0 ${cx - 18} ${cy + 9} Z" fill="${P.accentRed}" stroke="${P.accentRed}" />`);
      } else {
        g.push(`<path d="M${cx - 21} ${cy - 6} H${cx - 16} V${cy + 6} H${cx - 21}" fill="none" stroke="${P.accentRed}" stroke-width="1.8" />`);
      }
      pinDot('P1', cx, yTop, 'top', '11', 7, -5, 'start');
      pinDot('P2', cx, yBot, 'bot', '12', 7, 12, 'start');
    } else {
      g.push(`<path d="M${cx} ${yTop} V${cy - 10} M${cx} ${yBot} V${cy + 10}" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="1.7" />`);
      g.push(`<path d="M${cx} ${cy + 10} L${cx - 9} ${cy - 9}" stroke="${stroke}" stroke-width="2" />`);
      g.push(`<line x1="${cx - 18}" y1="${cy}" x2="${cx - 5}" y2="${cy}" stroke="${muted}" stroke-dasharray="2 2" stroke-width="1.4" />`);
      g.push(`<path d="M${cx - 21} ${cy - 6} H${cx - 16} V${cy + 6} H${cx - 21}" fill="none" stroke="${k === 'pushbutton_no' ? P.accentGreen : P.accentBlue}" stroke-width="1.8" />`);
      pinDot('P3', cx, yTop, 'top', '13', 7, -5, 'start');
      pinDot('P4', cx, yBot, 'bot', '14', 7, 12, 'start');
    }
    g.push(`<text x="${cx + 28}" y="${cy - 12}" text-anchor="end" fill="${P.accentBlue}" font-size="9" font-weight="800">${escXml(refTag)}</text>`);
    return { svg: g.join(''), pins, width: 78, height: 76 };
  }

  if (k === 'lamp_e27' || k === 'pilot_green' || k === 'pilot_orange' || k === 'pilot_red') {
    const yTop = cy - 30;
    const yBot = cy + 30;
    const r = 15;
    const tint = k === 'pilot_green' ? '#22c55e' : k === 'pilot_orange' ? '#f97316' : k === 'pilot_red' ? '#ef4444' : '#fde047';
    g.push(`<path d="M${cx} ${yTop} V${cy - r} M${cx} ${yBot} V${cy + r}" stroke="${stroke}" stroke-width="1.6" />`);
    g.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${tint}" fill-opacity="0.22" stroke="${k === 'lamp_e27' ? stroke : tint}" stroke-width="2" />`);
    g.push(`<path d="M${cx - 10} ${cy - 10} L${cx + 10} ${cy + 10} M${cx + 10} ${cy - 10} L${cx - 10} ${cy + 10}" stroke="${stroke}" stroke-width="1.6" />`);
    g.push(`<text x="${cx + 22}" y="${cy + 3}" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)}</text>`);
    if (k === 'lamp_e27') {
      pinDot('L', cx, yTop, 'top', 'L', 7, -5, 'start');
      pinDot('N', cx, yBot, 'bot', 'N', 7, 12, 'start');
    } else {
      pinDot('X1', cx, yTop, 'top', 'X1', 7, -5, 'start');
      pinDot('X2', cx, yBot, 'bot', 'X2', 7, 12, 'start');
    }
    return { svg: g.join(''), pins, width: 72, height: 74 };
  }

  if (k === 'bell_230v') {
    const yTop = cy - 30;
    const yBot = cy + 30;
    g.push(`<path d="M${cx} ${yTop} V${cy - 8} M${cx} ${yBot} V${cy + 10}" stroke="${stroke}" stroke-width="1.6" />`);
    g.push(`<path d="M${cx - 16} ${cy + 6} A16 16 0 0 1 ${cx + 16} ${cy + 6} Z" fill="${P.accentAmber}" fill-opacity="0.22" stroke="${P.accentAmber}" stroke-width="2" />`);
    g.push(`<rect x="${cx - 12}" y="${cy + 6}" width="24" height="5" fill="${P.pinBg}" stroke="${stroke}" stroke-width="1.4" />`);
    g.push(`<text x="${cx + 22}" y="${cy + 3}" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)}</text>`);
    pinDot('L', cx, yTop, 'top', 'L', 7, -5, 'start');
    pinDot('N', cx, yBot, 'bot', 'N', 7, 12, 'start');
    return { svg: g.join(''), pins, width: 72, height: 74 };
  }

  if (k === 'socket_2pt') {
    const yTop = cy - 32;
    const xL = cx - 18;
    const xPE = cx;
    const xN = cx + 18;
    g.push(`<rect x="${cx - 32}" y="${cy - 22}" width="64" height="46" rx="6" fill="${P.boxFill}" stroke="${P.boxDash}" stroke-dasharray="3 2" stroke-width="1" />`);
    g.push(`<path d="M${cx - 14} ${cy + 12} A14 14 0 0 1 ${cx + 14} ${cy + 12}" fill="none" stroke="${stroke}" stroke-width="2" />`);
    g.push(`<line x1="${xPE}" y1="${cy - 2}" x2="${xPE}" y2="${cy - 14}" stroke="${getWireStroke('GREEN_YELLOW', theme)}" stroke-width="2" />`);
    g.push(`<line x1="${xL}" y1="${yTop}" x2="${xL}" y2="${cy + 8}" stroke="${getWireStroke('RED', theme)}" stroke-width="1.6" />`);
    g.push(`<line x1="${xPE}" y1="${yTop}" x2="${xPE}" y2="${cy - 12}" stroke="${getWireStroke('GREEN_YELLOW', theme)}" stroke-width="1.6" />`);
    g.push(`<line x1="${xN}" y1="${yTop}" x2="${xN}" y2="${cy + 8}" stroke="${getWireStroke('BLUE', theme)}" stroke-width="1.6" />`);
    g.push(`<text x="${cx}" y="${cy + 32}" text-anchor="middle" fill="${P.accentBlue}" font-size="9.5" font-weight="800">${escXml(refTag)} • 2P+T</text>`);
    pinDot('L', xL, yTop, 'top', 'L', -4, -6);
    pinDot('PE', xPE, yTop, 'top', 'PE', 0, -6);
    pinDot('N', xN, yTop, 'top', 'N', 4, -6);
    return { svg: g.join(''), pins, width: 76, height: 80 };
  }

  if (k === 'motor_3p') {
    const yTop = cy - 42;
    const xU = cx - 22;
    const xV = cx;
    const xW = cx + 22;
    const xPE = cx + 44;
    const r = 24;
    g.push(`<path d="M${xU} ${yTop} V${cy - r + 5} M${xV} ${yTop} V${cy - r} M${xW} ${yTop} V${cy - r + 5}" stroke="${stroke}" stroke-width="1.8" />`);
    g.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.accentBlue}" fill-opacity="0.14" stroke="${P.accentBlue}" stroke-width="2.2" />`);
    g.push(`<text x="${cx}" y="${cy - 1}" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="900">M</text>`);
    g.push(`<text x="${cx}" y="${cy + 13}" text-anchor="middle" fill="${P.accentBlue}" font-size="10" font-weight="800">3~</text>`);
    g.push(`<path d="M${cx + r} ${cy} H${xPE} V${yTop}" fill="none" stroke="${getWireStroke('GREEN_YELLOW', theme)}" stroke-dasharray="4 2" stroke-width="1.7" />`);
    g.push(`<text x="${cx}" y="${cy + 36}" text-anchor="middle" fill="${P.accentBlue}" font-size="10" font-weight="800">${escXml(refTag)} • M3~ 400V</text>`);
    pinDot('U1', xU, yTop, 'top', 'U1', -3, -7);
    pinDot('V1', xV, yTop, 'top', 'V1', 0, -7);
    pinDot('W1', xW, yTop, 'top', 'W1', 3, -7);
    pinDot('PE', xPE, yTop, 'top', 'PE', 5, -7);
    return { svg: g.join(''), pins, width: 112, height: 96 };
  }

  // Fallback box
  g.push(`<rect x="${cx - 32}" y="${cy - 24}" width="64" height="48" rx="6" fill="${P.boxFill}" stroke="${stroke}" />`);
  g.push(`<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${stroke}" font-size="10">${escXml(refTag)}</text>`);
  return { svg: g.join(''), pins, width: 72, height: 60 };
}

/**
 * Render a complete IEC 60617 / NF C 15-100 Multi-Wire Schematic SVG for any workshop state.
 */
export function renderMultifilarSchematicSvg({
  components = [],
  wires = [],
  supplyMode = 'single_230v',
  enclosureMode = 'domestic',
  telemetry = null,
  activeTpPreset = null,
  standardName = 'NF C 15-100 / IEC 60617',
  projectTitle = '',
  theme = 'cad',
  showLegend = true
} = {}) {
  const P = getThemePalette(theme);
  const comps = Array.isArray(components) ? components : [];
  const rawWires = Array.isArray(wires) ? wires : [];
  const refTags = assignReferenceTags(comps);
  const isThree = supplyMode === 'three_400v';

  // Tier classification
  const dinComps = comps
    .filter((c) => c.mountZone === 'din_rail' || c.mountZone === 'earth_rail')
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  const topAuxComps = comps.filter((c) => c.mountZone === 'contactor_top');
  const botThermalComps = comps.filter((c) => c.mountZone === 'contactor_bottom');
  const jboxComps = comps
    .filter((c) => c.kind?.startsWith('jbox_'))
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  const controlKinds = new Set([
    'switch_simple', 'switch_double', 'switch_va_et_vient',
    'pushbutton_no', 'pushbutton_nc', 'emergency_stop',
    'selector_2pos', 'selector_3pos'
  ]);
  const controlComps = comps
    .filter((c) => controlKinds.has(c.kind))
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  const loadComps = comps
    .filter(
      (c) =>
        !c.mountZone?.startsWith('din') &&
        c.mountZone !== 'earth_rail' &&
        c.mountZone !== 'contactor_top' &&
        c.mountZone !== 'contactor_bottom' &&
        !c.kind?.startsWith('jbox_') &&
        !controlKinds.has(c.kind)
    )
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));

  const estWidth = (c) => {
    if (c.kind === 'rcd_4p' || c.kind === 'thermal_relay_lrd') return 165;
    if (c.kind === 'contactor_3p') return 175;
    if (c.kind === 'busbar_pe') return 145;
    if (c.kind === 'mcb_3p' || c.kind === 'motor_3p') return 128;
    if (c.kind?.startsWith('jbox_')) {
      const n = getDeviceSpec(c.kind)?.terminals?.length ?? 6;
      const perRow = Math.max(4, Math.ceil(n / 2));
      const pinPitch = n > 14 ? 26 : 24;
      return Math.max(156, Math.ceil(perRow * pinPitch) + 44);
    }
    return 104;
  };

  // Place each tier horizontally with consistent breathing room
  const leftMargin = 92;
  const placeRow = (arr, yCenter, extraGap = 24) => {
    const pos = new Map();
    let xCursor = leftMargin;
    for (const c of arr) {
      const w = estWidth(c);
      pos.set(c.id, { x: xCursor + w * 0.5, y: yCenter, w });
      xCursor += w + extraGap;
      if (c.kind === 'contactor_3p') {
        for (const aux of topAuxComps.filter((a) => a.attachedToId === c.id)) {
          const aw = 96;
          pos.set(aux.id, { x: xCursor + aw * 0.5, y: yCenter, w: aw });
          xCursor += aw + extraGap;
        }
      }
    }
    return { pos, maxX: xCursor };
  };

  const supplyTopY = 58;
  const supplyGapY = 17;
  const buses = isThree
    ? [
        { id: 'mains__L1', key: 'L1', color: 'RED', y: supplyTopY },
        { id: 'mains__L2', key: 'L2', color: 'BROWN', y: supplyTopY + supplyGapY },
        { id: 'mains__L3', key: 'L3', color: 'BLACK', y: supplyTopY + supplyGapY * 2 },
        { id: 'mains__N', key: 'N', color: 'BLUE', y: supplyTopY + supplyGapY * 3 },
        { id: 'mains__PE', key: 'PE', color: 'GREEN_YELLOW', y: supplyTopY + supplyGapY * 4 }
      ]
    : [
        { id: 'mains__L', key: 'L', color: 'RED', y: supplyTopY },
        { id: 'mains__N', key: 'N', color: 'BLUE', y: supplyTopY + supplyGapY },
        { id: 'mains__PE', key: 'PE', color: 'GREEN_YELLOW', y: supplyTopY + supplyGapY * 2 }
      ];

  const busBottomY = buses[buses.length - 1].y;
  const tier1Y = busBottomY + 115;
  const r1 = placeRow(dinComps, tier1Y, 26);

  // Place attached LRDs directly below parent KM & any unattached topAux cleanly at end of DIN row
  const positions = new Map(r1.pos);
  let maxRowX = r1.maxX;
  for (const aux of topAuxComps) {
    if (!positions.has(aux.id)) {
      const aw = 96;
      positions.set(aux.id, { x: maxRowX + aw * 0.5, y: tier1Y, w: aw });
      maxRowX += aw + 26;
    }
  }
  const hasThermal = botThermalComps.length > 0;
  const tier1bY = tier1Y + 148;
  for (const lrd of botThermalComps) {
    const pPos = positions.get(lrd.attachedToId);
    const lx = pPos ? pPos.x : leftMargin + 90;
    positions.set(lrd.id, { x: lx, y: tier1bY, w: 165 });
    maxRowX = Math.max(maxRowX, lx + 95);
  }

  let nextY = hasThermal ? tier1bY + 150 : tier1Y + 155;
  if (jboxComps.length > 0) {
    const rJ = placeRow(jboxComps, nextY, 44);
    for (const [id, p] of rJ.pos) positions.set(id, p);
    maxRowX = Math.max(maxRowX, rJ.maxX);
    nextY += 155;
  }
  if (controlComps.length > 0) {
    const rC = placeRow(controlComps, nextY, 42);
    for (const [id, p] of rC.pos) positions.set(id, p);
    maxRowX = Math.max(maxRowX, rC.maxX);
    nextY += 155;
  }
  if (loadComps.length > 0) {
    const rL = placeRow(loadComps, nextY, 44);
    for (const [id, p] of rL.pos) positions.set(id, p);
    maxRowX = Math.max(maxRowX, rL.maxX);
    nextY += 120;
  }

  const uniqueKinds = [...new Set(comps.map((c) => c.kind))];
  const mainW = Math.max(900, Math.round(maxRowX + 40));
  const legendW = showLegend ? 336 : 0;
  const totalW = mainW + legendW + 32;
  const cartoucheH = 128;
  const legendNeededBottom = showLegend ? 88 + uniqueKinds.length * 40 + 76 : 0;
  const totalH = Math.max(760, Math.round(Math.max(nextY, legendNeededBottom) + cartoucheH + 46));
  const mainRightX = mainW - 14;

  const pinCoords = new Map();
  for (const b of buses) pinCoords.set(b.id, { x: leftMargin, y: b.y, dir: 'bus', busY: b.y });

  // Render all symbols + collect terminal pin coordinates
  const symbolsMarkup = [];
  const mechLinksMarkup = [];
  for (const c of comps) {
    const p = positions.get(c.id);
    if (!p) continue;
    const res = renderDeviceSymbolSvg(c, p.x, p.y, refTags.get(c.id) || c.id, P, theme);
    symbolsMarkup.push(res.svg);
    for (const [portKey, pt] of Object.entries(res.pins)) {
      pinCoords.set(`${c.id}__${portKey}`, pt);
    }

    if (c.mountZone === 'contactor_top' && c.attachedToId && positions.has(c.attachedToId)) {
      const parentP = positions.get(c.attachedToId);
      mechLinksMarkup.push(
        `<line x1="${parentP.x + 68}" y1="${parentP.y + 1}" x2="${p.x - 34}" y2="${p.y}" stroke="${P.muted}" stroke-dasharray="4 3" stroke-width="1.3" />`
      );
    }
    if (c.mountZone === 'contactor_bottom' && c.attachedToId) {
      for (const idx of [1, 2, 3]) {
        const kmPt = pinCoords.get(`${c.attachedToId}__T${idx}`);
        const lrdPt = pinCoords.get(`${c.id}__T${idx}_OUT`);
        if (kmPt && lrdPt) {
          const col = getWireStroke(idx === 1 ? 'RED' : idx === 2 ? 'BROWN' : 'BLACK', theme);
          mechLinksMarkup.push(
            `<line x1="${kmPt.x}" y1="${kmPt.y}" x2="${kmPt.x}" y2="${lrdPt.y - 70}" stroke="${col}" stroke-width="2" />`
          );
        }
      }
    }
  }

  // Synthesize effective conductors (user wires + default incoming mains feeds when connected directly to RCD/PE)
  const effectiveWires = rawWires.map((w, idx) => ({
    id: w.id || `w_${idx}`,
    from: w.fromTerminalId,
    to: w.toTerminalId,
    color: w.color || 'RED',
    mm2: w.diameterMm2 ?? 1.5,
    role: w.role || 'L'
  }));
  const mainsSpec = getMainsSupplySpec(supplyMode);
  const mainRcd = comps.find((c) => c.kind === 'rcd_main' || c.kind === 'rcd_4p');
  const mainPe = comps.find((c) => c.kind === 'busbar_pe');
  for (const feed of mainsSpec.feeds) {
    const manualFrom = rawWires.some((w) => w.fromTerminalId === feed.sourceTermId || w.toTerminalId === feed.sourceTermId);
    if (manualFrom) continue;
    const tc = feed.isEarth ? mainPe : mainRcd;
    if (!tc) continue;
    const targetTermId = `${tc.id}__${feed.portKey}`;
    const manualTo = rawWires.some((w) => w.fromTerminalId === targetTermId || w.toTerminalId === targetTermId);
    if (manualTo || !pinCoords.has(targetTermId)) continue;
    effectiveWires.unshift({
      id: `mains_auto_${feed.key}`,
      from: feed.sourceTermId,
      to: targetTermId,
      color: feed.color,
      mm2: feed.isEarth ? 2.5 : 6,
      role: feed.role
    });
  }

  // Build bounding boxes of placed component symbols so wires detour cleanly through gutters instead of crossing symbols
  const symBoxes = comps
    .map((c) => {
      const p = positions.get(c.id);
      if (!p) return null;
      const halfH = c.kind?.startsWith('jbox_') ? 40 : 36;
      const halfW = c.kind?.startsWith('jbox_') ? p.w * 0.48 : p.w * 0.44;
      return { id: c.id, minX: p.x - halfW, maxX: p.x + halfW, minY: p.y - halfH, maxY: p.y + halfH };
    })
    .filter(Boolean);

  // Global interval-packed horizontal & vertical lane allocators so parallel conductors never overlap across bucket borders
  const hIntervals = [];
  const vIntervals = [];
  const allocNonOverlappingH = (prefY, x1, x2, pitch = 7.5) => {
    const xLo = Math.min(x1, x2) - 2;
    const xHi = Math.max(x1, x2) + 2;
    let idx = 0;
    while (idx < 48) {
      const candIdx = idx === 0 ? 0 : idx % 2 === 1 ? Math.ceil(idx / 2) : -Math.ceil(idx / 2);
      const candY = prefY + candIdx * pitch;
      const clash = hIntervals.some((o) => Math.abs(o.y - candY) < pitch - 0.5 && o.xLo <= xHi && o.xHi >= xLo);
      if (!clash) {
        hIntervals.push({ y: candY, xLo, xHi });
        return candY;
      }
      idx++;
    }
    const fbY = prefY + hIntervals.length * pitch;
    hIntervals.push({ y: fbY, xLo, xHi });
    return fbY;
  };
  const allocNonOverlappingV = (prefX, y1, y2, pitch = 7.5, dirSign = 1) => {
    const yLo = Math.min(y1, y2) - 2;
    const yHi = Math.max(y1, y2) + 2;
    for (let k = 0; k < 44; k++) {
      const candX = prefX + dirSign * k * pitch;
      const clash = vIntervals.some((o) => Math.abs(o.x - candX) < pitch - 0.5 && o.yLo <= yHi && o.yHi >= yLo);
      if (!clash) {
        vIntervals.push({ x: candX, yLo, yHi });
        return candX;
      }
    }
    const fbX = prefX + dirSign * vIntervals.length * pitch;
    vIntervals.push({ x: fbX, yLo, yHi });
    return fbX;
  };

  const findClearVerticalX = (targetX, y1, y2, ignoreCompA, ignoreCompB) => {
    const yLo = Math.min(y1, y2) + 6;
    const yHi = Math.max(y1, y2) - 6;
    if (yHi <= yLo) return allocNonOverlappingV(targetX, y1, y2, 7.0, 1);
    const sameCompBox = ignoreCompA && ignoreCompA === ignoreCompB ? symBoxes.find((b) => b.id === ignoreCompA) : null;
    if (sameCompBox) {
      return allocNonOverlappingV(sameCompBox.maxX + 10, y1, y2, 7.0, 1);
    }
    const activeBoxes = symBoxes.filter((b) => b.id !== ignoreCompA && b.id !== ignoreCompB && yHi >= b.minY && yLo <= b.maxY);
    const blockers = activeBoxes.filter((b) => targetX >= b.minX - 6 && targetX <= b.maxX + 6);
    if (blockers.length === 0) return allocNonOverlappingV(targetX, y1, y2, 7.0, 1);
    const minLeft = Math.min(...blockers.map((b) => b.minX)) - 10;
    const maxRight = Math.max(...blockers.map((b) => b.maxX)) + 10;
    const goLeft = Math.abs(targetX - minLeft) <= Math.abs(maxRight - targetX);
    let gutterX = goLeft ? minLeft : maxRight;
    const stepSign = goLeft ? -1 : 1;
    // Re-check neighboring boxes after jumping past the primary blocker
    for (let guard = 0; guard < 8; guard++) {
      const nextBlk = activeBoxes.find((b) => gutterX >= b.minX - 6 && gutterX <= b.maxX + 6);
      if (!nextBlk) break;
      gutterX = goLeft ? nextBlk.minX - 10 : nextBlk.maxX + 10;
    }
    return allocNonOverlappingV(gutterX, y1, y2, 7.0, stepSign);
  };

  const pinUseOrder = new Map();
  const getPinExitY = (pt, termId) => {
    const idx = pinUseOrder.get(termId) ?? 0;
    pinUseOrder.set(termId, idx + 1);
    const step = 12 + idx * 6.5;
    return pt.y + (pt.dir === 'bot' ? step : -step);
  };

  const dedupePts2D = (arr) => {
    const out = [];
    for (const p of arr) {
      const prev = out[out.length - 1];
      if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.5) out.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    }
    if (out.length === 0) return [];
    const clean = [out[0]];
    for (let i = 1; i < out.length - 1; i++) {
      const a = clean[clean.length - 1];
      const b = out[i];
      const c = out[i + 1];
      if ((Math.abs(a[0] - b[0]) < 0.2 && Math.abs(b[0] - c[0]) < 0.2) || (Math.abs(a[1] - b[1]) < 0.2 && Math.abs(b[1] - c[1]) < 0.2)) {
        continue;
      }
      clean.push(b);
    }
    if (out.length > 1) clean.push(out[out.length - 1]);
    return clean;
  };

  const junctions = new Map();
  const notePin = (pt, col) => {
    const k = `${Math.round(pt.x)},${Math.round(pt.y)}`;
    if (!junctions.has(k)) junctions.set(k, { x: pt.x, y: pt.y, count: 0, col });
    junctions.get(k).count += 1;
  };

  const routedWires = [];
  for (let i = 0; i < effectiveWires.length; i++) {
    const w = effectiveWires[i];
    const pA = pinCoords.get(w.from);
    const pB = pinCoords.get(w.to);
    if (!pA || !pB) continue;

    const compA = w.from?.split('__')?.[0];
    const compB = w.to?.split('__')?.[0];
    const strokeCol = getWireStroke(w.color, theme);
    const dashAttr = w.color === 'GREEN_YELLOW' ? ' stroke-dasharray="7 4"' : '';
    const sw = (w.mm2 ?? 1.5) >= 2.5 ? 2.2 : 1.7;

    let pts = [];
    if (pA.dir === 'bus' || pB.dir === 'bus') {
      const busPt = pA.dir === 'bus' ? pA : pB;
      const termPt = pA.dir === 'bus' ? pB : pA;
      const termCompId = pA.dir === 'bus' ? compB : compA;
      const stubY = termPt.dir === 'bot' ? termPt.y + 16 : termPt.y - 16;
      const busNodeX = termPt.dir === 'bot'
        ? findClearVerticalX(termPt.x + 18, busPt.y, stubY, null, null)
        : findClearVerticalX(termPt.x, busPt.y, stubY, termCompId, null);
      const busTapX = allocNonOverlappingV(busNodeX, busPt.y, stubY, 7.5, 1);
      pts = dedupePts2D([
        [busTapX, busPt.y],
        [busTapX, stubY],
        [termPt.x, stubY],
        [termPt.x, termPt.y]
      ]);
      notePin({ x: busTapX, y: busPt.y }, strokeCol);
      notePin(termPt, strokeCol);
    } else {
      const exitY = getPinExitY(pA, w.from);
      const enterY = getPinExitY(pB, w.to);
      if (Math.abs(pA.y - pB.y) < 34 && pA.dir === pB.dir) {
        const channelY = allocNonOverlappingH((exitY + enterY) * 0.5, pA.x, pB.x, 7.5);
        pts = dedupePts2D([
          [pA.x, pA.y],
          [pA.x, channelY],
          [pB.x, channelY],
          [pB.x, pB.y]
        ]);
      } else {
        const gutterX = findClearVerticalX((pA.x + pB.x) * 0.5, exitY, enterY, compA, compB);
        const topRunY = allocNonOverlappingH(exitY, pA.x, gutterX, 7.0);
        const botRunY = allocNonOverlappingH(enterY, gutterX, pB.x, 7.0);
        pts = dedupePts2D([
          [pA.x, pA.y],
          [pA.x, topRunY],
          [gutterX, topRunY],
          [gutterX, botRunY],
          [pB.x, botRunY],
          [pB.x, pB.y]
        ]);
      }
      notePin(pA, strokeCol);
      notePin(pB, strokeCol);
    }

    routedWires.push({ w, pts, strokeCol, dashAttr, sw });
  }

  // Build SVG path with crisp 4px semicircular hop-over arcs where horizontal segments cross vertical segments of other wires
  const verticalSegments = [];
  for (let wi = 0; wi < routedWires.length; wi++) {
    const pts = routedWires[wi].pts;
    for (let s = 0; s < pts.length - 1; s++) {
      if (Math.abs(pts[s][0] - pts[s + 1][0]) < 0.25 && Math.abs(pts[s][1] - pts[s + 1][1]) > 8) {
        verticalSegments.push({ wi, x: pts[s][0], yMin: Math.min(pts[s][1], pts[s + 1][1]) + 3, yMax: Math.max(pts[s][1], pts[s + 1][1]) - 3 });
      }
    }
  }

  const wiresMarkup = [];
  const HOP_R = 4.2;
  for (let wi = 0; wi < routedWires.length; wi++) {
    const { w, pts, strokeCol, dashAttr, sw } = routedWires[wi];
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s];
      const b = pts[s + 1];
      if (Math.abs(a[1] - b[1]) < 0.25 && Math.abs(b[0] - a[0]) > 14) {
        const y = a[1];
        const dir = Math.sign(b[0] - a[0]);
        const xLo = Math.min(a[0], b[0]) + 6;
        const xHi = Math.max(a[0], b[0]) - 6;
        const crossings = verticalSegments
          .filter((vs) => vs.wi !== wi && vs.x > xLo && vs.x < xHi && y > vs.yMin && y < vs.yMax)
          .map((vs) => vs.x)
          .sort((u, v) => (dir > 0 ? u - v : v - u));
        // Filter closely spaced duplicates so arcs never overlap each other
        const cleanX = [];
        for (const cx of crossings) {
          if (cleanX.length === 0 || Math.abs(cx - cleanX[cleanX.length - 1]) > HOP_R * 2.6) cleanX.push(cx);
        }
        for (const hx of cleanX) {
          d += ` L${(hx - dir * HOP_R).toFixed(1)} ${y} A${HOP_R} ${HOP_R} 0 0 ${dir > 0 ? 1 : 0} ${(hx + dir * HOP_R).toFixed(1)} ${y}`;
        }
      }
      d += ` L${b[0]} ${b[1]}`;
    }
    wiresMarkup.push(
      `<path d="${d}" fill="none" stroke="${strokeCol}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dashAttr} data-wire-id="${escXml(w.id)}"><title>${escXml(w.from)} → ${escXml(w.to)} (${w.mm2}mm² ${w.color})</title></path>`
    );
  }

  const junctionDotsMarkup = [];
  for (const j of junctions.values()) {
    if (j.count >= 2) {
      junctionDotsMarkup.push(`<circle cx="${j.x}" cy="${j.y}" r="3.4" fill="${j.col}" />`);
    }
  }

  // Supply busbars across top
  const busMarkup = buses
    .map((b) => {
      const col = getWireStroke(b.color, theme);
      const dash = b.color === 'GREEN_YELLOW' ? ' stroke-dasharray="9 4"' : '';
      return `
        <line x1="68" y1="${b.y}" x2="${mainRightX}" y2="${b.y}" stroke="${col}" stroke-width="2.4"${dash} />
        <rect x="22" y="${b.y - 8}" width="40" height="16" rx="4" fill="${P.boxFill}" stroke="${col}" stroke-width="1.2" />
        <text x="42" y="${b.y + 3}" text-anchor="middle" fill="${col}" font-family="monospace" font-size="10" font-weight="800">${escXml(b.key)}</text>
      `;
    })
    .join('');

  // Grid + Drafting border (A3/A4 engineering coordinates)
  const gridLines = [];
  for (let gx = 40; gx < mainRightX; gx += 60) {
    gridLines.push(`<line x1="${gx}" y1="24" x2="${gx}" y2="${totalH - 24}" stroke="${P.gridStroke}" stroke-width="1" />`);
  }
  for (let gy = 40; gy < totalH - 24; gy += 60) {
    gridLines.push(`<line x1="20" y1="${gy}" x2="${mainRightX}" y2="${gy}" stroke="${P.gridStroke}" stroke-width="1" />`);
  }

  // Distinct IEC 60617 Legend + BOM panel on right side
  let legendSvg = '';
  if (showLegend) {
    const lx = mainRightX + 14;
    const lw = legendW - 10;
    const rows = uniqueKinds.map((kind, idx) => {
      const meta = IEC_META[kind] || { code: 'IEC 60617', nameAr: kind };
      const ry = 68 + idx * 40;
      const sampleComp = comps.find((c) => c.kind === kind) || { id: kind, kind };
      const mini = renderDeviceSymbolSvg(sampleComp, lx + 36, ry + 16, meta.prefix || '', P, theme);
      return `
        <clipPath id="mfLgClip_${idx}"><rect x="${lx + 8}" y="${ry + 3}" width="52" height="28" rx="4" /></clipPath>
        <line x1="${lx + 8}" y1="${ry + 35}" x2="${lx + lw - 8}" y2="${ry + 35}" stroke="${P.gridStroke}" stroke-width="1" />
        <rect x="${lx + 8}" y="${ry + 3}" width="52" height="28" rx="4" fill="${P.sheetFill}" stroke="${P.boxDash}" stroke-width="0.8" />
        <g clip-path="url(#mfLgClip_${idx})"><g transform="translate(${lx + 34}, ${ry + 17}) scale(0.24) translate(${-(lx + 36)}, ${-(ry + 16)})">${mini.svg}</g></g>
        <text x="${lx + lw - 10}" y="${ry + 14}" text-anchor="start" direction="rtl" unicode-bidi="plaintext" fill="${P.ink}" font-size="10" font-weight="700">${escXml(meta.nameAr)}</text>
        <text x="${lx + lw - 10}" y="${ry + 28}" text-anchor="end" direction="ltr" fill="${P.muted}" font-family="monospace" font-size="8.5">${escXml(meta.code)}</text>
      `;
    });

    const wireKeyY = 76 + uniqueKinds.length * 40;
    legendSvg = `
      <rect x="${lx}" y="24" width="${lw}" height="${totalH - cartoucheH - 48}" rx="6" fill="${P.boxFill}" stroke="${P.frameStroke}" stroke-width="1.3" />
      <rect x="${lx}" y="24" width="${lw}" height="32" rx="6" fill="${P.accentBlue}" fill-opacity="0.14" />
      <text x="${lx + lw * 0.5}" y="44" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" fill="${P.subInk}" font-size="11.5" font-weight="800">الرموز المعتمدة — IEC 60617</text>
      ${rows.join('')}
      <g transform="translate(${lx + 10}, ${wireKeyY})">
        <text x="${lw - 20}" y="12" text-anchor="start" direction="rtl" unicode-bidi="plaintext" fill="${P.subInk}" font-size="10" font-weight="800">دليل ألوان النواقل:</text>
        <line x1="4" y1="28" x2="32" y2="28" stroke="${getWireStroke('RED', theme)}" stroke-width="2.5" /><text x="37" y="31" text-anchor="start" direction="ltr" fill="${P.ink}" font-size="8.5">L1 طور</text>
        <line x1="106" y1="28" x2="134" y2="28" stroke="${getWireStroke('BLUE', theme)}" stroke-width="2.5" /><text x="139" y="31" text-anchor="start" direction="ltr" fill="${P.ink}" font-size="8.5">N محايد</text>
        <line x1="208" y1="28" x2="236" y2="28" stroke="${getWireStroke('GREEN_YELLOW', theme)}" stroke-dasharray="5 3" stroke-width="2.5" /><text x="241" y="31" text-anchor="start" direction="ltr" fill="${P.ink}" font-size="8.5">PE تأريض</text>
        <line x1="4" y1="46" x2="32" y2="46" stroke="${getWireStroke('ORANGE', theme)}" stroke-width="2.2" /><text x="37" y="49" text-anchor="start" direction="ltr" fill="${P.ink}" font-size="8.5">راجع/تحكم</text>
        <line x1="106" y1="46" x2="134" y2="46" stroke="${getWireStroke('VIOLET', theme)}" stroke-width="2.2" /><text x="139" y="49" text-anchor="start" direction="ltr" fill="${P.ink}" font-size="8.5">وشيعة</text>
        <line x1="208" y1="46" x2="236" y2="46" stroke="${getWireStroke('BROWN', theme)}" stroke-width="2.2" /><text x="241" y="49" text-anchor="start" direction="ltr" fill="${P.ink}" font-size="8.5">L2/L3</text>
      </g>
    `;
  }

  // Engineering Title Block (Cartouche) at bottom — generous right title column (46%) so CFPA Tébessa text never clips
  const findingsCount = (telemetry?.complianceFindings || []).filter((f) => f.severity === 'error' || f.severity === 'non_conforme' || f.severity === 'warning').length;
  const resolvedTitle =
    projectTitle ||
    (activeTpPreset ? `${activeTpPreset.code} — ${activeTpPreset.titleAr}` : enclosureMode === 'industrial' ? 'مشروع صناعي ثلاثي الطور — خزانة IP65' : 'مشروع تركيب منزلي حر 230V~');
  const statusStr = findingsCount === 0 && rawWires.length > 0
    ? '✓ مطابق للمعايير'
    : rawWires.length === 0
      ? 'مسودة بدون أسلاك'
      : `⚠ ${findingsCount} ملاحظات`;
  const statusCol = findingsCount === 0 && rawWires.length > 0 ? P.accentGreen : P.accentAmber;
  const cyCart = totalH - cartoucheH - 14;
  const cartW = totalW - 32;
  const dateStr = new Date().toISOString().slice(0, 10);

  const cartoucheSvg = `
    <g>
      <rect x="16" y="${cyCart}" width="${cartW}" height="${cartoucheH}" rx="4" fill="${P.boxFill}" stroke="${P.frameStroke}" stroke-width="1.6" />
      <line x1="16" y1="${cyCart + 42}" x2="${16 + cartW}" y2="${cyCart + 42}" stroke="${P.frameStroke}" stroke-width="1" />
      <line x1="16" y1="${cyCart + 84}" x2="${16 + cartW}" y2="${cyCart + 84}" stroke="${P.frameStroke}" stroke-width="1" />
      <line x1="${16 + cartW * 0.30}" y1="${cyCart}" x2="${16 + cartW * 0.30}" y2="${cyCart + cartoucheH}" stroke="${P.frameStroke}" stroke-width="1" />
      <line x1="${16 + cartW * 0.54}" y1="${cyCart}" x2="${16 + cartW * 0.54}" y2="${cyCart + cartoucheH}" stroke="${P.frameStroke}" stroke-width="1" />

      <text x="${16 + cartW - 14}" y="${cyCart + 25}" text-anchor="start" direction="rtl" unicode-bidi="plaintext" fill="${P.ink}" font-size="13.5" font-weight="800">${escXml(resolvedTitle)}</text>
      <text x="${16 + cartW - 14}" y="${cyCart + 67}" text-anchor="start" direction="rtl" unicode-bidi="plaintext" fill="${P.subInk}" font-size="11.5" font-weight="700">مخطط متعدد الأسلاك (\u2066Schéma Multifilaire\u2069) — علامة صنعة 2</text>
      <text x="${16 + cartW - 14}" y="${cyCart + 109}" text-anchor="start" direction="rtl" unicode-bidi="plaintext" fill="${P.muted}" font-size="10.5" font-weight="700">مديرية التكوين والتعليم المهنيين لولاية تبسة — \u2066CFPA\u2069 الشهيد براح محمد الحمامات</text>

      <text x="${16 + cartW * 0.42}" y="${cyCart + 25}" text-anchor="middle" fill="${P.ink}" font-size="11" font-weight="800" direction="ltr">${isThree ? '400V~ 3P+N+PE' : '230V~ 1P+N+PE'}</text>
      <text x="${16 + cartW * 0.42}" y="${cyCart + 67}" text-anchor="middle" direction="rtl" fill="${P.muted}" font-size="10.5" font-weight="700">القطع: ${comps.length} • الأسلاك: ${effectiveWires.length}</text>
      <text x="${16 + cartW * 0.42}" y="${cyCart + 109}" text-anchor="middle" direction="rtl" fill="${statusCol}" font-size="11" font-weight="800">${escXml(statusStr)}</text>

      <text x="${16 + cartW * 0.15}" y="${cyCart + 25}" text-anchor="middle" direction="ltr" fill="${P.subInk}" font-size="11" font-weight="800">${escXml(standardName)}</text>
      <text x="${16 + cartW * 0.15}" y="${cyCart + 67}" text-anchor="middle" direction="ltr" fill="${P.muted}" font-family="monospace" font-size="10.5">Scale 1:1 • Sanaa 2 3D</text>
      <text x="${16 + cartW * 0.15}" y="${cyCart + 109}" text-anchor="middle" direction="ltr" fill="${P.muted}" font-family="monospace" font-size="10.5">${dateStr}</text>
    </g>
  `;

  const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" style="direction:ltr;background:${P.bg};font-family:'Cairo',system-ui,-apple-system,Segoe UI,Tahoma,sans-serif;">
  <rect x="6" y="6" width="${totalW - 12}" height="${totalH - 12}" rx="8" fill="${P.sheetFill}" stroke="${P.frameStroke}" stroke-width="2" />
  <rect x="14" y="14" width="${totalW - 28}" height="${totalH - 28}" rx="4" fill="none" stroke="${P.frameStroke}" stroke-width="1" stroke-opacity="0.6" />
  ${gridLines.join('')}
  <text x="${mainRightX - 10}" y="38" text-anchor="start" direction="rtl" unicode-bidi="plaintext" fill="${P.subInk}" font-size="13" font-weight="800">المخطط النظري متعدد الأسلاك • \u2066SCHÉMA MULTIFILAIRE (${isThree ? '400V 3~' : '230V~'})\u2069</text>
  ${busMarkup}
  ${mechLinksMarkup.join('')}
  ${wiresMarkup.join('')}
  ${symbolsMarkup.join('')}
  ${junctionDotsMarkup.join('')}
  ${legendSvg}
  ${cartoucheSvg}
</svg>`;

  return {
    svgString,
    width: totalW,
    height: totalH,
    stats: {
      componentCount: comps.length,
      wireCount: effectiveWires.length,
      symbolKinds: uniqueKinds,
      compliant: findingsCount === 0 && rawWires.length > 0
    }
  };
}
