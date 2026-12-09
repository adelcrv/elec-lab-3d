/**
 * Unified Device & Capability Registry (Single Source of Truth)
 *
 * Centralizes catalog metadata, mounting zones, 3D bounding extents, JBox/Wago specs,
 * terminal definitions, electrical MNA behaviors, and NF C 15-100 capabilities
 * across all workshop devices so zero switch/if-else chains duplicate definitions.
 */

import { BOARD_LAYOUT } from './boardLayout.js';

export const BOARD_LAYOUT_CONSTANTS = Object.freeze({
  DIN_RAIL_X: BOARD_LAYOUT.rails.dinRailX,
  DIN_RAIL_Y: BOARD_LAYOUT.rails.dinRailY,
  DIN_SLOT_PITCH_MM: BOARD_LAYOUT.rails.dinSlotPitchMm,
  FIELD_SLOT_PITCH_MM: BOARD_LAYOUT.rails.fieldSlotPitchMm,
  FIELD_RAIL_1_Y: BOARD_LAYOUT.rails.fieldRail1Y,
  FIELD_RAIL_2_Y: BOARD_LAYOUT.rails.fieldRail2Y,
  BOARD_CENTER_Z: BOARD_LAYOUT.rails.fieldCenterZ
});

export function rotY90(lx, ly, lz, scale = 1) {
  return [lz * scale, ly * scale, -lx * scale];
}

export function wagoPortLocal(boxLx, boxLy, boxLz, rotDeg, portPx) {
  const rad = (rotDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const jx = boxLx + portPx * c - -6.6 * s;
  const jy = boxLy + portPx * s + -6.6 * c;
  const jz = boxLz;
  const outJy = -c;
  const outJx = s;
  return {
    localPos: rotY90(jx, jy, jz),
    exitDir: [0, Math.round(outJy), Math.round(-outJx)]
  };
}

function makeWagoBankTerminals(wagos) {
  const out = [];
  for (const w of wagos) {
    const slots = w.slots ?? (w.ports === 3 ? [-6.0, 0.0, 6.0] : [-3.2, 3.2]);
    slots.forEach((px, idx) => {
      const portKey = w.portKeys ? w.portKeys[idx] : `${w.prefix}_${idx + 1}`;
      const label = w.portLabels ? w.portLabels[idx] : `${w.labelPrefix ?? w.prefix}.${idx + 1}`;
      const wp = wagoPortLocal(w.lx, w.ly, w.lz ?? 0, w.rotDeg, px);
      out.push({
        portKey,
        label,
        roleHint: w.role,
        localPos: wp.localPos,
        exitDir: wp.exitDir,
        isRear: false
      });
    });
  }
  return out;
}

function makeJBoxWagoBridges(wagos, compId) {
  const bridges = [];
  for (const w of wagos) {
    const keys = w.portKeys ?? Array.from({ length: w.ports }, (_, idx) => `${w.prefix}_${idx + 1}`);
    for (let i = 0; i < keys.length - 1; i++) {
      bridges.push({
        fromPort: keys[i],
        toPort: keys[i + 1],
        closed: true,
        resistance: 0.002,
        tag: `${compId}_${w.bridgePrefix ?? keys[0]}_${i}`
      });
    }
  }
  return bridges;
}

const t = (portKey, label, roleHint, localPos, exitDir, isRear = false) => ({
  portKey,
  label,
  roleHint,
  localPos,
  exitDir,
  isRear
});

const JBOX_SMALL_WAGOS = [
  { lx: 22.8, ly: 9, lz: 0, ports: 2, colorDotHex: 0xdc2626, rotDeg: 180, role: 'L', portKeys: ['W1A', 'W1B'], portLabels: ['Wago L1 (أحمر)', 'Wago L2 (أحمر)'] },
  { lx: 0, ly: 5, lz: 0, ports: 2, colorDotHex: 0x2563eb, rotDeg: 180, role: 'N', portKeys: ['W2A', 'W2B'], portLabels: ['Wago N1 (أزرق)', 'Wago N2 (أزرق)'] },
  { lx: -22, ly: 9, lz: 0, ports: 2, colorDotHex: 0xf97316, rotDeg: 0, role: 'SWITCHED_RETURN', portKeys: ['W3A', 'W3B'], portLabels: ['Wago R1 (برتقالي)', 'Wago R2 (برتقالي)'] }
];

const JBOX_MEDIUM_WAGOS = [
  { lx: -54, ly: 20, lz: 0, ports: 2, colorDotHex: 0xf97316, rotDeg: 0, role: 'SWITCHED_RETURN', portKeys: ['WR1A', 'WR1B'], portLabels: ['R1A (برتقالي)', 'R1B (برتقالي)'] },
  { lx: -27, ly: 20, lz: 0, ports: 3, colorDotHex: 0x2563eb, rotDeg: 0, role: 'N', portKeys: ['WN1', 'WN2', 'WN3'], portLabels: ['N1 (أزرق)', 'N2 (أزرق)', 'N3 (أزرق)'] },
  { lx: 0, ly: 26, lz: 3, ports: 2, colorDotHex: 0x9333ea, rotDeg: 0, role: 'SWITCHED_RETURN', portKeys: ['WR2A', 'WR2B'], portLabels: ['Nav1/R2A (بنفسجي)', 'Nav1/R2B (بنفسجي)'] },
  { lx: 27, ly: 16, lz: 5, ports: 2, colorDotHex: 0xc084fc, rotDeg: 0, role: 'SWITCHED_RETURN', portKeys: ['WR3A', 'WR3B'], portLabels: ['Nav2/R3A (بنفسجي 2)', 'Nav2/R3B (بنفسجي 2)'] },
  { lx: 54, ly: 18, lz: 0, ports: 2, colorDotHex: 0xdc2626, rotDeg: 180, role: 'L', portKeys: ['WL1', 'WL2'], portLabels: ['L1 (أحمر)', 'L2 (أحمر)'] }
];

const JBOX_LARGE_WAGOS = [
  { prefix: 'WL1', labelPrefix: 'L1', lx: -115, ly: 12, lz: 0, ports: 3, colorDotHex: 0xdc2626, rotDeg: 180, role: 'L' },
  { prefix: 'WL2', labelPrefix: 'L2', lx: -82, ly: 12, lz: 0, ports: 3, colorDotHex: 0x78350f, rotDeg: 180, role: 'L' },
  { prefix: 'WL3', labelPrefix: 'L3', lx: -49, ly: 12, lz: 0, ports: 3, colorDotHex: 0x334155, rotDeg: 180, role: 'L' },
  { prefix: 'WN', labelPrefix: 'N', lx: -16, ly: 12, lz: 0, ports: 3, colorDotHex: 0x2563eb, rotDeg: 0, role: 'N' },
  { prefix: 'WPE', labelPrefix: 'PE', lx: 17, ly: 12, lz: 0, ports: 3, colorDotHex: 0x16a34a, rotDeg: 0, role: 'PE' },
  { prefix: 'WC', labelPrefix: 'Cmd', lx: 50, ly: 12, lz: 0, ports: 3, colorDotHex: 0xf97316, rotDeg: 0, role: 'SWITCHED_RETURN' },
  { prefix: 'WR1', labelPrefix: 'Ret1', lx: 83, ly: 12, lz: 0, ports: 3, colorDotHex: 0x9333ea, rotDeg: 0, role: 'SWITCHED_RETURN' },
  { prefix: 'WR2', labelPrefix: 'Ret2', lx: 116, ly: 12, lz: 0, ports: 3, colorDotHex: 0xeab308, rotDeg: 0, role: 'CONTACT' }
];

export const DEVICE_SPECS = [
  {
    kind: 'mcb_1pn',
    category: 'din',
    nameAr: 'قاطع فرعي صنعة 2 (1P+N)',
    shortAr: 'قاطع صنعة 2',
    descAr: 'قاطع حماية أحادي الطور مع المحايد (10A للإنارة، 16A للمآخذ).',
    mountZone: 'din_rail',
    slotWidth: 1,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34, hy: 41.5, hz: 9, ox: 0 },
    defaultRatingA: 10,
    ratingOptions: [2, 10, 16, 20, 25, 32],
    capabilities: { isBreaker: true, isDinZone: true, supportsRating: true, isBreakerSound: true },
    structuralPaths: [['L_IN', 'L_OUT'], ['N_IN', 'N_OUT']],
    terminals: [
      t('N_IN', 'N دخول (أعلى)', 'N', [11.51, 41.5, 4.5], [0, 1, 0]),
      t('L_IN', 'L دخول (أعلى)', 'L', [4.51, 41.5, -4.5], [0, 1, 0]),
      t('N_OUT', 'N خروج (أسفل)', 'N', [11.51, -41.75, 4.5], [0, -1, 0]),
      t('L_OUT', 'L خروج (أسفل)', 'L', [4.51, -41.75, -4.5], [0, -1, 0])
    ],
    electrical: {
      mcb: { poles: '1P+N', curve: 'C', defaultRatingA: 16, supportedRatings: [2, 10, 16, 20, 25, 32] }
    }
  },
  {
    kind: 'rcd_main',
    category: 'din',
    nameAr: 'قاطع تفاضلي صنعة 2 (1P+N)',
    shortAr: 'تفاضلي صنعة 2',
    descAr: 'قاطع تفاضلي 40A / 30mA لحماية الأشخاص في الشبكة المنزلية 230V~.',
    mountZone: 'din_rail',
    slotWidth: 2,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34, hy: 41.5, hz: 18, ox: 0 },
    defaultRatingA: 40,
    capabilities: { isRcd: true, isBreaker: true, isDinZone: true, isBreakerSound: true, initialClosed: true },
    structuralPaths: [['L_IN', 'L_OUT'], ['N_IN', 'N_OUT']],
    terminals: [
      t('N_IN', 'N دخول (أعلى)', 'N', [8.5, 41.5, 9], [0, 1, 0]),
      t('L_IN', 'L دخول (أعلى)', 'L', [1.5, 41.5, -9], [0, 1, 0]),
      t('N_OUT', 'N خروج (أسفل)', 'N', [8.5, -41.5, 9], [0, -1, 0]),
      t('L_OUT', 'L خروج (أسفل)', 'L', [1.5, -41.5, -9], [0, -1, 0])
    ],
    electrical: {
      rcd: { poles: '1P+N', sensitivityMa: 30, defaultRatingA: 40 }
    }
  },
  {
    kind: 'telerupteur',
    category: 'din',
    nameAr: 'تيليريبتور صنعة 2 (نبضي)',
    shortAr: 'تيليريبتور صنعة 2',
    descAr: 'مرحل نبضي A1/A2 ومدخل/مخرج 1-2 يقلب الإنارة مع كل ضغطة زر.',
    mountZone: 'din_rail',
    slotWidth: 1,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34, hy: 41.5, hz: 9, ox: 0 },
    defaultRatingA: 16,
    capabilities: { isControlDevice: true, isDinZone: true },
    terminals: [
      t('A1', 'A1 الوشيعة', 'COIL', [8.5, 41.5, 4.5], [0, 1, 0]),
      t('1', '1 مدخل القطب', 'L', [1.5, 41.5, -4.5], [0, 1, 0]),
      t('A2', 'A2 محايد', 'N', [8.5, -41.5, 4.5], [0, -1, 0]),
      t('2', '2 مخرج المصباح', 'SWITCHED_RETURN', [1.5, -41.5, -4.5], [0, -1, 0])
    ],
    electrical: {
      loads: [{ idPrefix: 'coil', loadCategory: 'MOTOR', portA: 'A1', portB: 'A2', ratedPowerW: 55, ratedVoltageV: 230, resistance: 960 }],
      getBridges: (comp) => [{ fromPort: '1', toPort: '2', closed: comp.isClosed, resistance: 0.01, tag: comp.id }]
    }
  },
  {
    kind: 'minuterie',
    category: 'din',
    nameAr: 'مؤقتة سلم صنعة 2 (16A)',
    shortAr: 'مؤقتة صنعة 2',
    descAr: 'مؤقتة إنارة سلالم بمرابط (L, N, B, 4) تضبط زمن الإضاءة تلقائياً.',
    mountZone: 'din_rail',
    slotWidth: 1,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34, hy: 41.5, hz: 9, ox: 0 },
    defaultRatingA: 16,
    defaultDelaySec: 6,
    delayOptions: [5, 10, 15],
    capabilities: { isControlDevice: true, isDinZone: true, supportsDelay: true },
    terminals: [
      t('N', 'N محايد', 'N', [8.5, 41.5, 4.5], [0, 1, 0]),
      t('L', 'L طور التغذية', 'L', [1.5, 41.5, -4.5], [0, 1, 0]),
      t('B', 'B رجوع الضاغط', 'COIL', [8.5, -41.5, 4.5], [0, -1, 0]),
      t('4', '4 مخرج المصابيح', 'SWITCHED_RETURN', [1.5, -41.5, -4.5], [0, -1, 0])
    ],
    electrical: {
      loads: [
        { idPrefix: 'min_supply', loadCategory: 'MOTOR', portA: 'L', portB: 'N', ratedPowerW: 4, ratedVoltageV: 230, resistance: 13200 },
        { idPrefix: 'min_trig_sense', loadCategory: 'MOTOR', portA: 'B', portB: 'N', ratedPowerW: 0.01, ratedVoltageV: 230, resistance: 5e6 }
      ],
      getBridges: (comp) => {
        const timedActive = Boolean(comp.secondaryClosed || comp.energizedTimerSec > 0);
        return [{ fromPort: 'L', toPort: '4', closed: timedActive, resistance: 0.01, tag: comp.id }];
      }
    }
  },
  {
    kind: 'busbar_pe',
    category: 'din',
    nameAr: 'مجمع تأريض صنعة 2 PE',
    shortAr: 'مجمع PE صنعة 2',
    descAr: 'مسطرة نحاسية لتوزيع سلك التأريض الأرضي PE أعلى اللوحة.',
    mountZone: 'earth_rail',
    slotWidth: 1,
    mountX: -16,
    halfExtents: { hx: 16, hy: 18, hz: 70, ox: 0 },
    defaultRatingA: 40,
    capabilities: { isDinZone: true, isEarthBar: true, defaultWireMm2: 2.5 },
    terminals: [
      t('PE_1', 'PE 1', 'PE', [1.5, -9.5, 60], [0, -1, 0]),
      t('PE_2', 'PE 2', 'PE', [1.5, -9.5, 36], [0, -1, 0]),
      t('PE_3', 'PE 3', 'PE', [1.5, -9.5, 12], [0, -1, 0]),
      t('PE_4', 'PE 4', 'PE', [1.5, -9.5, -12], [0, -1, 0]),
      t('PE_5', 'PE 5', 'PE', [1.5, -9.5, -36], [0, -1, 0]),
      t('PE_6', 'PE 6', 'PE', [1.5, -9.5, -60], [0, -1, 0])
    ],
    electrical: {
      getBridges: (comp) => [1, 2, 3, 4, 5].map((i) => ({
        fromPort: `PE_${i}`,
        toPort: `PE_${i + 1}`,
        closed: true,
        resistance: 0.002,
        tag: `${comp.id}_pe_bar_${i}`
      }))
    }
  },
  {
    kind: 'jbox_small',
    category: 'junction',
    nameAr: 'علبة تفرع صنعة 2 (صغيرة 3 مخارج)',
    shortAr: 'علبة صنعة 2 ص',
    descAr: 'علبة تفرع 80×80mm تحتوي 3 موصلات Wago 221 (أحمر L، أزرق N، برتقالي R).',
    mountZone: 'field_rail_1',
    slotWidth: 1,
    mountX: -4,
    halfExtents: { hx: 21, hy: 40, hz: 40, ox: 0 },
    capabilities: { isJBox: true, supportsLid: true },
    jboxSpec: {
      w: 80,
      h: 80,
      topGromZ: [19, -19],
      botGromZ: [19, -19],
      sideGromY: [18, -18],
      topBotWidthMm: 26,
      sideWidthMm: 23,
      wagos: JBOX_SMALL_WAGOS
    },
    terminals: makeWagoBankTerminals(JBOX_SMALL_WAGOS),
    electrical: {
      getBridges: (comp) => makeJBoxWagoBridges(JBOX_SMALL_WAGOS, comp.id)
    }
  },
  {
    kind: 'jbox_medium',
    category: 'junction',
    nameAr: 'علبة تفرع صنعة 2 (متوسطة 5 مخارج)',
    shortAr: 'علبة صنعة 2 م',
    descAr: 'علبة تفرع مستطيلة بـ 5 موصلات Wago (L، N، R1، R2/Nav1، R3/Nav2) للإنارة المزدوجة وذهاب وإياب والتيليريبتور.',
    mountZone: 'field_rail_1',
    slotWidth: 2,
    mountX: -4,
    halfExtents: { hx: 21, hy: 56, hz: 78, ox: 0 },
    capabilities: { isJBox: true, supportsLid: true },
    jboxSpec: {
      w: 156,
      h: 112,
      topGromZ: [48, 0, -48],
      botGromZ: [48, 0, -48],
      sideGromY: [24, -24],
      topBotWidthMm: 34,
      sideWidthMm: 28,
      wagos: JBOX_MEDIUM_WAGOS
    },
    terminals: makeWagoBankTerminals(JBOX_MEDIUM_WAGOS),
    electrical: {
      getBridges: (comp) => makeJBoxWagoBridges(JBOX_MEDIUM_WAGOS, comp.id)
    }
  },
  {
    kind: 'switch_simple',
    category: 'control',
    nameAr: 'قاطعة إنارة صنعة 2 (بسيطة)',
    shortAr: 'قاطعة صنعة 2',
    descAr: 'قاطعة إنارة منزلية 10AX بمدخل طور L ومخرج راجع 1.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: 17.8,
    halfExtents: { hx: 16, hy: 36, hz: 36, ox: 0 },
    capabilities: { isControlDevice: true },
    terminals: [
      t('L', 'مدخل L', 'L', rotY90(12, 13, -25.6), [-1, 0, 0], true),
      t('OUT1', 'مخرج 1', 'SWITCHED_RETURN', rotY90(-12, -13, -25.6), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [{ fromPort: 'L', toPort: 'OUT1', closed: comp.isClosed, resistance: 0.01, tag: comp.id }]
    }
  },
  {
    kind: 'switch_double',
    category: 'control',
    nameAr: 'قاطعة مزدوجة صنعة 2',
    shortAr: 'مزدوجة صنعة 2',
    descAr: 'قاطعة بمفتاحين مستقلين: مشترك L ومخرجا مصباحين 1 و 2.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: 17.8,
    halfExtents: { hx: 16, hy: 34, hz: 34, ox: 0 },
    capabilities: { isControlDevice: true },
    terminals: [
      t('L', 'مشترك L', 'L', rotY90(0, 13, -25.6, 0.9), [-1, 0, 0], true),
      t('OUT1', 'مخرج 1', 'SWITCHED_RETURN', rotY90(12, -13, -25.6, 0.9), [-1, 0, 0], true),
      t('OUT2', 'مخرج 2', 'SWITCHED_RETURN', rotY90(-12, -13, -25.6, 0.9), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [
        { fromPort: 'L', toPort: 'OUT1', closed: comp.isClosed, resistance: 0.01, tag: `${comp.id}_1` },
        { fromPort: 'L', toPort: 'OUT2', closed: Boolean(comp.secondaryClosed), resistance: 0.01, tag: `${comp.id}_2` }
      ]
    }
  },
  {
    kind: 'switch_va_et_vient',
    category: 'control',
    nameAr: 'قاطعة ذهاب وإياب صنعة 2',
    shortAr: 'ذهاب وإياب صنعة 2',
    descAr: 'مبدل بمربط مشترك L ومربطي الترحيل (Navettes 1 و 2).',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: 17.8,
    halfExtents: { hx: 16, hy: 35, hz: 35, ox: 0 },
    capabilities: { isControlDevice: true },
    terminals: [
      t('COM', 'مشترك L', 'L', rotY90(0, 13, -25.6, 0.95), [-1, 0, 0], true),
      t('N1', 'ممر 1', 'SWITCHED_RETURN', rotY90(12, -13, -25.6, 0.95), [-1, 0, 0], true),
      t('N2', 'ممر 2', 'SWITCHED_RETURN', rotY90(-12, -13, -25.6, 0.95), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [
        { fromPort: 'COM', toPort: 'N1', closed: comp.isClosed, resistance: 0.01, tag: `${comp.id}_n1` },
        { fromPort: 'COM', toPort: 'N2', closed: !comp.isClosed, resistance: 0.01, tag: `${comp.id}_n2` }
      ]
    }
  },
  {
    kind: 'pushbutton_no',
    category: 'control',
    nameAr: 'زر ضاغط صنعة 2 (NO)',
    shortAr: 'ضاغط صنعة 2',
    descAr: 'زر ضاغط لحظي بعناصر عودة زنبركية للجرس والمؤقتة والتيليريبتور.',
    mountZone: 'field_rail_1',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 34, hz: 34, ox: 0 },
    capabilities: { isControlDevice: true },
    terminals: [
      t('P3', '13 NO دخول', 'L', rotY90(10, 12, -23.5), [-1, 0, 0], true),
      t('P4', '14 NO خروج', 'SWITCHED_RETURN', rotY90(-10, -12, -23.5), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [{ fromPort: 'P3', toPort: 'P4', closed: comp.isClosed, resistance: 0.01, tag: comp.id }]
    }
  },
  {
    kind: 'lamp_e27',
    category: 'load',
    nameAr: 'مصباح صنعة 2 E27 (230V~)',
    shortAr: 'مصباح صنعة 2',
    descAr: 'مصباح غرفة بفتيل متوهج ومربطي تغذية L و N.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: 12,
    halfExtents: { hx: 18, hy: 32, hz: 32, ox: 0 },
    capabilities: { isLightLoad: true, requiresJBoxSplice: true, requiresLocalSwitch: true },
    terminals: [
      t('L', 'طور L', 'SWITCHED_RETURN', rotY90(8.5, 0, -19.5, 0.64), [-1, 0, 0], true),
      t('N', 'محايد N', 'N', rotY90(-8.5, 0, -19.5, 0.64), [-1, 0, 0], true)
    ],
    electrical: {
      loads: [{ idPrefix: 'lamp', loadCategory: 'LAMP', portA: 'L', portB: 'N', ratedPowerW: 100, ratedVoltageV: 230, resistance: 529 }]
    }
  },
  {
    kind: 'bell_230v',
    category: 'load',
    nameAr: 'جرس صنعة 2 المنزلي (230V~)',
    shortAr: 'جرس صنعة 2 🔔',
    descAr: 'جرس باب كهرومغناطيسي 230V~ بمربطي L و N يصدر رنين Ding-Dong.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 32, hz: 32, ox: 0 },
    capabilities: { isBell: true },
    terminals: [
      t('L', 'طور الجرس L', 'SWITCHED_RETURN', rotY90(-9, 9, -22.5), [-1, 0, 0], true),
      t('N', 'محايد الجرس N', 'N', rotY90(9, -9, -22.5), [-1, 0, 0], true)
    ],
    electrical: {
      loads: [{ idPrefix: 'bell', loadCategory: 'LAMP', portA: 'L', portB: 'N', ratedPowerW: 35, ratedVoltageV: 230, resistance: 1510 }]
    }
  },
  {
    kind: 'socket_2pt',
    category: 'load',
    nameAr: 'مأخذ مؤرض صنعة 2 (2P+T 16A)',
    shortAr: 'مأخذ صنعة 2',
    descAr: 'مأخذ منزلي بمرابط L و N وتأريض إلزامي PE مع قابس حمل اختباري.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 35, hz: 35, ox: 0 },
    capabilities: { requiresEarth: true, supportsPlugLoad: true, defaultWireMm2: 2.5 },
    terminals: [
      t('L', 'طور L', 'L', rotY90(-10, -10, -24.0), [-1, 0, 0], true),
      t('N', 'محايد N', 'N', rotY90(10, -10, -24.0), [-1, 0, 0], true),
      t('PE', 'أرضي PE', 'PE', rotY90(0, 13, -24.0), [-1, 0, 0], true)
    ],
    electrical: {
      loads: [{ idPrefix: 'sock_load', loadCategory: 'SOCKET_APPLIANCE', portA: 'L', portB: 'N', ratedPowerW: 575, ratedVoltageV: 230, resistance: 92, requiresPlugLoad: true, chassisPort: 'PE' }]
    }
  },

  // --- ملحق صناعي متقدم (ثلاثي الطور 400V 3~) ---
  {
    kind: 'mcb_3p',
    category: 'din',
    industrial: true,
    nameAr: 'قاطع ثلاثي الأقطاب صنعة 2 (3P)',
    shortAr: 'قاطع 3P صنعة 2',
    descAr: 'قاطع كهرومغناطيسي ثلاثي الأقطاب L1/L2/L3 لدائرة القوة.',
    mountZone: 'din_rail',
    slotWidth: 3,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34, hy: 41.5, hz: 27, ox: 0 },
    defaultRatingA: 16,
    ratingOptions: [10, 16, 20, 25, 32],
    capabilities: { isBreaker: true, isDinZone: true, supportsRating: true, isBreakerSound: true },
    structuralPaths: [['L1_IN', 'L1_OUT'], ['L2_IN', 'L2_OUT'], ['L3_IN', 'L3_OUT']],
    terminals: [
      t('L1_IN', 'L1 دخول', 'L', [4.51, 41.5, 13.5], [0, 1, 0]),
      t('L2_IN', 'L2 دخول', 'L', [4.51, 41.5, -4.5], [0, 1, 0]),
      t('L3_IN', 'L3 دخول', 'L', [4.51, 41.5, -22.5], [0, 1, 0]),
      t('L1_OUT', 'L1 خروج', 'L', [4.51, -41.75, 13.5], [0, -1, 0]),
      t('L2_OUT', 'L2 خروج', 'L', [4.51, -41.75, -4.5], [0, -1, 0]),
      t('L3_OUT', 'L3 خروج', 'L', [4.51, -41.75, -22.5], [0, -1, 0])
    ],
    electrical: {
      mcb: { poles: '3P', polesList: ['L1', 'L2', 'L3'], curve: 'C', defaultRatingA: 16, supportedRatings: [10, 16, 20, 25, 32] }
    }
  },
  {
    kind: 'rcd_4p',
    category: 'din',
    industrial: true,
    nameAr: 'تفاضلي رباعي الأقطاب صنعة 2 (4P)',
    shortAr: 'تفاضلي 4P صنعة 2',
    descAr: 'قاطع تفاضلي 40A / 30mA للدوائر ثلاثية الطور.',
    mountZone: 'din_rail',
    slotWidth: 4,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34, hy: 41.5, hz: 36, ox: 0 },
    defaultRatingA: 40,
    capabilities: { isRcd: true, isBreaker: true, isDinZone: true, isBreakerSound: true, initialClosed: true },
    structuralPaths: [['L1_IN', 'L1_OUT'], ['L2_IN', 'L2_OUT'], ['L3_IN', 'L3_OUT'], ['N_IN', 'N_OUT']],
    terminals: [
      t('N_IN', 'N دخول', 'N', [8.5, 41.5, 27], [0, 1, 0]),
      t('L1_IN', 'L1 دخول', 'L', [1.5, 41.5, 9], [0, 1, 0]),
      t('L2_IN', 'L2 دخول', 'L', [1.5, 41.5, -9], [0, 1, 0]),
      t('L3_IN', 'L3 دخول', 'L', [1.5, 41.5, -27], [0, 1, 0]),
      t('N_OUT', 'N خروج', 'N', [8.5, -41.5, 27], [0, -1, 0]),
      t('L1_OUT', 'L1 خروج', 'L', [1.5, -41.5, 9], [0, -1, 0]),
      t('L2_OUT', 'L2 خروج', 'L', [1.5, -41.5, -9], [0, -1, 0]),
      t('L3_OUT', 'L3 خروج', 'L', [1.5, -41.5, -27], [0, -1, 0])
    ],
    electrical: {
      rcd: { poles: '4P', sensitivityMa: 30, defaultRatingA: 40 }
    }
  },
  {
    kind: 'contactor_3p',
    category: 'contactor',
    industrial: true,
    nameAr: 'كونتاكتور صنعة 2 (3P+1NO)',
    shortAr: 'كونتاكتور صنعة 2',
    descAr: 'كونتاكتور ثلاثي الأقطاب مع وشيعة A1/A2 وملامس استمرارية 13-14.',
    mountZone: 'din_rail',
    slotWidth: 3,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 34.8, hy: 41.5, hz: 27, ox: 0 },
    defaultRatingA: 25,
    capabilities: { isControlDevice: true, isDinZone: true },
    terminals: [
      t('L1', 'L1 قوة', 'L', [10, 41.5, 20], [0, 1, 0]),
      t('L2', 'L2 قوة', 'L', [10, 41.5, 10], [0, 1, 0]),
      t('L3', 'L3 قوة', 'L', [10, 41.5, 0], [0, 1, 0]),
      t('NO13', '13 NO مساعد', 'CONTACT', [10, 41.5, -10], [0, 1, 0]),
      t('A1', 'A1 وشيعة', 'COIL', [10, 41.5, -20], [0, 1, 0]),
      t('T1', 'T1 مخرج', 'SWITCHED_RETURN', [10, -41.5, 20], [0, -1, 0]),
      t('T2', 'T2 مخرج', 'SWITCHED_RETURN', [10, -41.5, 10], [0, -1, 0]),
      t('T3', 'T3 مخرج', 'SWITCHED_RETURN', [10, -41.5, 0], [0, -1, 0]),
      t('NO14', '14 NO استمرار', 'CONTACT', [10, -41.5, -10], [0, -1, 0]),
      t('A2', 'A2 وشيعة', 'N', [10, -41.5, -20], [0, -1, 0])
    ],
    electrical: {
      loads: [{ idPrefix: 'coil', loadCategory: 'MOTOR', portA: 'A1', portB: 'A2', ratedPowerW: 55, ratedVoltageV: 230, resistance: 960 }],
      getBridges: (comp) => {
        const active = Boolean(comp.isClosed && !comp.tripped);
        return [
          { fromPort: 'L1', toPort: 'T1', closed: active, resistance: 0.01, tag: `${comp.id}_p1` },
          { fromPort: 'L2', toPort: 'T2', closed: active, resistance: 0.01, tag: `${comp.id}_p2` },
          { fromPort: 'L3', toPort: 'T3', closed: active, resistance: 0.01, tag: `${comp.id}_p3` },
          { fromPort: 'NO13', toPort: 'NO14', closed: active, resistance: 0.01, tag: `${comp.id}_hold` }
        ];
      }
    }
  },
  {
    kind: 'thermal_relay_lrd',
    category: 'contactor',
    industrial: true,
    nameAr: 'مرحل حراري صنعة 2 (LRD)',
    shortAr: 'مرحل صنعة 2',
    descAr: 'يركب أسفل الكونتاكتور مع ملامسي 95-96 (NC) و97-98 (NO).',
    mountZone: 'contactor_bottom',
    slotWidth: 3,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 22, hy: 18.5, hz: 26, ox: 2 },
    defaultRatingA: 16,
    ratingOptions: [4, 10, 16, 25],
    capabilities: { isDinZone: true, supportsRating: true },
    terminals: [
      t('T1_OUT', 'T1/2 خروج', 'SWITCHED_RETURN', [10, -18.5, 20], [0, -1, 0]),
      t('T2_OUT', 'T2/4 خروج', 'SWITCHED_RETURN', [10, -18.5, 10], [0, -1, 0]),
      t('T3_OUT', 'T3/6 خروج', 'SWITCHED_RETURN', [10, -18.5, 0], [0, -1, 0]),
      t('NC95', '95 NC حماية', 'CONTACT', [16, -18.5, -9], [0, -1, 0]),
      t('NC96', '96 NC للتحكم', 'CONTACT', [16, -18.5, -19], [0, -1, 0]),
      t('NO97', '97 NO إشارة عطل', 'CONTACT', [7, -18.5, -9], [0, -1, 0]),
      t('NO98', '98 NO مصباح عطل', 'CONTACT', [7, -18.5, -19], [0, -1, 0])
    ],
    electrical: {
      getBridges: (comp) => {
        const bridges = [
          { fromPort: 'NC95', toPort: 'NC96', closed: !comp.tripped, resistance: 0.01, tag: `${comp.id}_nc` },
          { fromPort: 'NO97', toPort: 'NO98', closed: comp.tripped, resistance: 0.01, tag: `${comp.id}_no` }
        ];
        if (comp.attachedToId) {
          bridges.push(
            { fromPort: `${comp.attachedToId}__T1`, toPort: 'T1_OUT', closed: true, resistance: 0.005, tag: `${comp.id}_p1` },
            { fromPort: `${comp.attachedToId}__T2`, toPort: 'T2_OUT', closed: true, resistance: 0.005, tag: `${comp.id}_p2` },
            { fromPort: `${comp.attachedToId}__T3`, toPort: 'T3_OUT', closed: true, resistance: 0.005, tag: `${comp.id}_p3` }
          );
        }
        return bridges;
      }
    }
  },
  {
    kind: 'aux_1no_1nc',
    category: 'contactor',
    industrial: true,
    nameAr: 'ملامس مساعد 1NO+1NC',
    shortAr: 'مساعد 1NO+1NC',
    descAr: 'يركب فوق الكونتاكتور (53-54 و61-62).',
    mountZone: 'contactor_top',
    slotWidth: 2,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 10, hy: 17, hz: 18, ox: 0 },
    capabilities: { isControlDevice: true, isDinZone: true },
    terminals: [
      t('NO53', '53 NO', 'CONTACT', [4, 17, 10], [0, 1, 0]),
      t('NO54', '54 NO', 'CONTACT', [4, -17, 10], [0, -1, 0]),
      t('NC61', '61 NC', 'CONTACT', [4, 17, -10], [0, 1, 0]),
      t('NC62', '62 NC', 'CONTACT', [4, -17, -10], [0, -1, 0])
    ],
    electrical: {
      getBridges: (comp, allComponents) => {
        const parent = allComponents.find((c) => c.id === comp.attachedToId);
        const kmActive = Boolean(parent?.isClosed && !parent?.tripped);
        return [
          { fromPort: 'NO53', toPort: 'NO54', closed: kmActive, resistance: 0.01, tag: `${comp.id}_no` },
          { fromPort: 'NC61', toPort: 'NC62', closed: !kmActive, resistance: 0.01, tag: `${comp.id}_nc` }
        ];
      }
    }
  },
  {
    kind: 'aux_2no',
    category: 'contactor',
    industrial: true,
    nameAr: 'ملامس مساعد 2NO',
    shortAr: 'مساعد 2NO',
    descAr: 'وحدة تلامس مزدوجة مفتوحة 53-54 و63-64.',
    mountZone: 'contactor_top',
    slotWidth: 2,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 10, hy: 17, hz: 18, ox: 0 },
    capabilities: { isControlDevice: true, isDinZone: true },
    terminals: [
      t('NO53', '53 NO', 'CONTACT', [4, 17, 10], [0, 1, 0]),
      t('NO54', '54 NO', 'CONTACT', [4, -17, 10], [0, -1, 0]),
      t('NO63', '63 NO', 'CONTACT', [4, 17, -10], [0, 1, 0]),
      t('NO64', '64 NO', 'CONTACT', [4, -17, -10], [0, -1, 0])
    ],
    electrical: {
      getBridges: (comp, allComponents) => {
        const parent = allComponents.find((c) => c.id === comp.attachedToId);
        const kmActive = Boolean(parent?.isClosed && !parent?.tripped);
        return [
          { fromPort: 'NO53', toPort: 'NO54', closed: kmActive, resistance: 0.01, tag: `${comp.id}_no1` },
          { fromPort: 'NO63', toPort: 'NO64', closed: kmActive, resistance: 0.01, tag: `${comp.id}_no2` }
        ];
      }
    }
  },
  {
    kind: 'aux_delay_on',
    category: 'contactor',
    industrial: true,
    nameAr: 'ملامس زمني مؤخر للتشغيل',
    shortAr: 'مؤقت ON-Delay',
    descAr: 'تأخير زمني قابل للضبط (1s – 10s) لملامسي 55-56 و67-68.',
    mountZone: 'contactor_top',
    slotWidth: 2,
    mountX: BOARD_LAYOUT_CONSTANTS.DIN_RAIL_X,
    halfExtents: { hx: 10, hy: 17, hz: 18, ox: 0 },
    defaultDelaySec: 3,
    delayOptions: [1, 3, 5, 10],
    capabilities: { isControlDevice: true, isDinZone: true, supportsDelay: true },
    terminals: [
      t('NC55', '55 NC مؤقت', 'CONTACT', [4, 17, 10], [0, 1, 0]),
      t('NC56', '56 NC مؤقت', 'CONTACT', [4, -17, 10], [0, -1, 0]),
      t('NO67', '67 NO مؤقت', 'CONTACT', [4, 17, -10], [0, 1, 0]),
      t('NO68', '68 NO مؤقت', 'CONTACT', [4, -17, -10], [0, -1, 0])
    ],
    electrical: {
      getBridges: (comp, allComponents) => {
        const parent = allComponents.find((c) => c.id === comp.attachedToId);
        const kmActive = Boolean(parent?.isClosed && !parent?.tripped);
        const delayed = kmActive && comp.energizedTimerSec >= comp.delaySec;
        return [
          { fromPort: 'NC55', toPort: 'NC56', closed: !delayed, resistance: 0.01, tag: `${comp.id}_tnc` },
          { fromPort: 'NO67', toPort: 'NO68', closed: delayed, resistance: 0.01, tag: `${comp.id}_tno` }
        ];
      }
    }
  },
  {
    kind: 'jbox_large',
    category: 'junction',
    industrial: true,
    nameAr: 'علبة تفرع صنعة 2 (كبيرة 8 مخارج)',
    shortAr: 'علبة صنعة 2 ك',
    descAr: 'علبة صناعية تمتد على ثلثي عرض اللوحة وتضم 8 كتل Wago.',
    mountZone: 'field_rail_1',
    slotWidth: 3,
    mountX: -4,
    halfExtents: { hx: 21, hy: 56, hz: 155, ox: 0 },
    capabilities: { isJBox: true, supportsLid: true },
    jboxSpec: {
      w: 310,
      h: 112,
      topGromZ: [112, 38, -38, -112],
      botGromZ: [112, 38, -38, -112],
      sideGromY: [24, -24],
      topBotWidthMm: 36,
      sideWidthMm: 28,
      wagos: JBOX_LARGE_WAGOS
    },
    terminals: makeWagoBankTerminals(JBOX_LARGE_WAGOS),
    electrical: {
      getBridges: (comp) => makeJBoxWagoBridges(JBOX_LARGE_WAGOS, comp.id)
    }
  },
  {
    kind: 'pushbutton_nc',
    category: 'control',
    industrial: true,
    nameAr: 'زر إيقاف NC (أحمر)',
    shortAr: 'زر إيقاف NC',
    descAr: 'زر إيقاف لحظي مغلق 11-12 لقطع دائرة التحكم الصناعية.',
    mountZone: 'field_rail_1',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 34, hz: 34, ox: 0 },
    capabilities: { isControlDevice: true, initialClosed: true },
    terminals: [
      t('P1', '11 NC دخول', 'L', rotY90(10, 12, -23.5), [-1, 0, 0], true),
      t('P2', '12 NC خروج', 'SWITCHED_RETURN', rotY90(-10, -12, -23.5), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [{ fromPort: 'P1', toPort: 'P2', closed: comp.isClosed, resistance: 0.01, tag: comp.id }]
    }
  },
  {
    kind: 'emergency_stop',
    category: 'control',
    industrial: true,
    nameAr: 'زر إيقاف طارئ (فطر NC)',
    shortAr: 'إيقاف طارئ',
    descAr: 'زر توقف اضطراري يثبت عند الضغط لفصل التحكم فوراً.',
    mountZone: 'field_rail_1',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 34, hz: 34, ox: 0 },
    capabilities: { isControlDevice: true, initialClosed: true, isBreakerSound: true },
    terminals: [
      t('P1', '11 NC دخول', 'L', rotY90(10, 12, -23.5), [-1, 0, 0], true),
      t('P2', '12 NC خروج', 'SWITCHED_RETURN', rotY90(-10, -12, -23.5), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [{ fromPort: 'P1', toPort: 'P2', closed: comp.isClosed, resistance: 0.01, tag: comp.id }]
    }
  },
  {
    kind: 'pilot_green',
    category: 'load',
    industrial: true,
    nameAr: 'مصباح إشارة أخضر (تشغيل)',
    shortAr: 'إشارة تشغيل',
    descAr: 'مصباح لوحة 230V أخضر لبيان اشتغال المحرك.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 30, hz: 30, ox: 0 },
    capabilities: { isBell: true },
    terminals: [
      t('X1', 'X1 دخول', 'SWITCHED_RETURN', rotY90(8, 10, -21.5), [-1, 0, 0], true),
      t('X2', 'X2 محايد', 'N', rotY90(-8, -10, -21.5), [-1, 0, 0], true)
    ],
    electrical: {
      loads: [{ idPrefix: 'pilot', loadCategory: 'LAMP', portA: 'X1', portB: 'X2', ratedPowerW: 24, ratedVoltageV: 230, resistance: 2200 }]
    }
  },
  {
    kind: 'pilot_red',
    category: 'load',
    industrial: true,
    nameAr: 'مصباح إشارة أحمر (توقف/عطل)',
    shortAr: 'إشارة حمراء',
    descAr: 'مصباح لوحة صناعي 230V أحمر لبيان التوقف أو الإنذار الحرج.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 30, hz: 30, ox: 0 },
    capabilities: { isBell: true },
    terminals: [
      t('X1', 'X1 دخول', 'SWITCHED_RETURN', rotY90(8, 10, -21.5), [-1, 0, 0], true),
      t('X2', 'X2 محايد', 'N', rotY90(-8, -10, -21.5), [-1, 0, 0], true)
    ],
    electrical: {
      loads: [{ idPrefix: 'pilot', loadCategory: 'LAMP', portA: 'X1', portB: 'X2', ratedPowerW: 24, ratedVoltageV: 230, resistance: 2200 }]
    }
  },
  {
    kind: 'pilot_orange',
    category: 'load',
    industrial: true,
    nameAr: 'مصباح إشارة برتقالي (حراري/انتظار)',
    shortAr: 'إشارة برتقالية',
    descAr: 'مصباح لوحة صناعي 230V برتقالي لإنذار المرحل الحراري 97-98 أو وضع التأخير.',
    mountZone: 'field_rail_2',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 16, hy: 30, hz: 30, ox: 0 },
    capabilities: { isBell: true },
    terminals: [
      t('X1', 'X1 دخول', 'SWITCHED_RETURN', rotY90(8, 10, -21.5), [-1, 0, 0], true),
      t('X2', 'X2 محايد', 'N', rotY90(-8, -10, -21.5), [-1, 0, 0], true)
    ],
    electrical: {
      loads: [{ idPrefix: 'pilot', loadCategory: 'LAMP', portA: 'X1', portB: 'X2', ratedPowerW: 24, ratedVoltageV: 230, resistance: 2200 }]
    }
  },
  {
    kind: 'selector_2pos',
    category: 'control',
    industrial: true,
    nameAr: 'مفتاح اختيار سيليكتور (0-1 / AUTO-MAN)',
    shortAr: 'سيليكتور 0-1',
    descAr: 'مفتاح اختيار بموضعين ثابتين (13-14 NO) للتشغيل المستمر أو وضع AUTO/MAN.',
    mountZone: 'field_rail_1',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 18, hy: 34, hz: 34, ox: 0 },
    capabilities: { isControlDevice: true, isSelector: true, isBreakerSound: true },
    terminals: [
      t('P3', '13 دخول L', 'L', rotY90(10, 12, -23.5), [-1, 0, 0], true),
      t('P4', '14 خروج NO', 'SWITCHED_RETURN', rotY90(-10, -12, -23.5), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => [{ fromPort: 'P3', toPort: 'P4', closed: Boolean(comp.isClosed), resistance: 0.01, tag: comp.id }]
    }
  },
  {
    kind: 'selector_3pos',
    category: 'control',
    industrial: true,
    nameAr: 'سيليكتور 3 مواضع (1-0-2)',
    shortAr: 'سيليكتور 1-0-2',
    descAr: 'مفتاح اختيار ثلاثي المواضع (يمين / توقف 0 / يسار) لدارات عكس الدوران أو Auto-0-Man.',
    mountZone: 'field_rail_1',
    slotWidth: 1,
    mountX: -8,
    halfExtents: { hx: 18, hy: 34, hz: 34, ox: 0 },
    capabilities: { isControlDevice: true, isSelector: true, isSelector3Pos: true, isBreakerSound: true },
    terminals: [
      t('COM', '13 مشترك L', 'L', rotY90(0, 13, -23.5), [-1, 0, 0], true),
      t('OUT1', '14 مخرج (1)', 'SWITCHED_RETURN', rotY90(12, -13, -23.5), [-1, 0, 0], true),
      t('OUT2', '24 مخرج (2)', 'SWITCHED_RETURN', rotY90(-12, -13, -23.5), [-1, 0, 0], true)
    ],
    electrical: {
      getBridges: (comp) => {
        const pos = comp.selectorPos ?? 0;
        return [
          { fromPort: 'COM', toPort: 'OUT1', closed: pos === -1, resistance: 0.01, tag: `${comp.id}_1` },
          { fromPort: 'COM', toPort: 'OUT2', closed: pos === 1, resistance: 0.01, tag: `${comp.id}_2` }
        ];
      }
    }
  },
  {
    kind: 'motor_3p',
    category: 'load',
    industrial: true,
    nameAr: 'محرك ثلاثي الطور صنعة 2 M3~',
    shortAr: 'محرك صنعة 2',
    descAr: 'محرك تحريضي خارجي مثبت أسفل العلبة بمرابط U1/V1/W1 وتأريض PE.',
    mountZone: 'motor_external',
    slotWidth: 1,
    mountX: 14,
    halfExtents: { hx: 36, hy: 34, hz: 42, ox: 0 },
    capabilities: { isMotor: true, isMotorLoad: true, requiresEarth: true, defaultWireMm2: 2.5 },
    terminals: [
      t('U1', 'U1 (L1)', 'SWITCHED_RETURN', [10, 38, 14], [0, 1, 0]),
      t('V1', 'V1 (L2)', 'L', [10, 38, 4], [0, 1, 0]),
      t('W1', 'W1 (L3)', 'SWITCHED_RETURN', [10, 38, -6], [0, 1, 0]),
      t('PE', 'PE تأريض', 'PE', [10, 38, -16], [0, 1, 0])
    ],
    electrical: {
      loads: [
        { idPrefix: 'mot_uv', loadCategory: 'MOTOR', portA: 'U1', portB: 'V1', ratedPowerW: 620, ratedVoltageV: 400, resistance: 258, chassisPort: 'PE' },
        { idPrefix: 'mot_vw', loadCategory: 'MOTOR', portA: 'V1', portB: 'W1', ratedPowerW: 620, ratedVoltageV: 400, resistance: 258, chassisPort: 'PE' },
        { idPrefix: 'mot_wu', loadCategory: 'MOTOR', portA: 'W1', portB: 'U1', ratedPowerW: 620, ratedVoltageV: 400, resistance: 258, chassisPort: 'PE' }
      ]
    }
  }
];

export const DEVICE_REGISTRY = Object.freeze(
  Object.fromEntries(DEVICE_SPECS.map((spec) => [spec.kind, spec]))
);

export const WORKSHOP_CATALOG = DEVICE_SPECS.map(({ kind, category, industrial, nameAr, shortAr, descAr, mountZone, slotWidth, defaultRatingA, ratingOptions, defaultDelaySec, delayOptions }) => {
  const item = { kind, category, nameAr, shortAr, descAr, mountZone, slotWidth };
  if (industrial) item.industrial = true;
  if (defaultRatingA !== undefined) item.defaultRatingA = defaultRatingA;
  if (ratingOptions) item.ratingOptions = ratingOptions;
  if (defaultDelaySec !== undefined) item.defaultDelaySec = defaultDelaySec;
  if (delayOptions) item.delayOptions = delayOptions;
  return item;
});

export function getCatalogItem(kind) {
  return WORKSHOP_CATALOG.find((c) => c.kind === kind);
}

export function getDeviceSpec(kind) {
  return DEVICE_REGISTRY[kind] ?? null;
}

export function getDeviceCapabilities(kind) {
  return DEVICE_REGISTRY[kind]?.capabilities ?? {};
}

export function getDeviceKindsByCapability(capFlag) {
  return DEVICE_SPECS.filter((s) => Boolean(s.capabilities?.[capFlag])).map((s) => s.kind);
}
