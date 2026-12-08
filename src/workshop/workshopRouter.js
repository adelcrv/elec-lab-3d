import { DIN_TOTAL_SLOTS, FIELD_RAIL_SLOTS } from './workshopTypes.js';
import { injectSemicircularHopOvers, stripHopOverArcs } from '../core-js/engine/wireHopOvers.js';

export const BOARD_CENTER_Z = -8;
export const DIN_SLOT_PITCH_MM = 18;
export const DIN_RAIL_X = 43;
export const DIN_RAIL_Y = 198;

export const FIELD_SLOT_PITCH_MM = 88;
export const FIELD_RAIL_1_Y = -8;
export const FIELD_RAIL_2_Y = -174;

export function getMountXForKind(kind) {
  switch (kind) {
    case 'jbox_small':
    case 'jbox_medium':
    case 'jbox_large':
      return -4;
    case 'switch_simple':
    case 'switch_double':
    case 'switch_va_et_vient':
      return 17.8;
    case 'lamp_e27':
      return 12;
    case 'motor_3p':
      return 2;
    case 'pushbutton_no':
    case 'pushbutton_nc':
    case 'emergency_stop':
    case 'pilot_green':
    case 'pilot_red':
    case 'socket_2pt':
    case 'bell_230v':
      return -8;
    default:
      return DIN_RAIL_X;
  }
}

export function getDinSlotWorldPos(slotIndex, slotWidth) {
  const startZ = BOARD_CENTER_Z + (DIN_TOTAL_SLOTS * DIN_SLOT_PITCH_MM) / 2;
  const centerZ = startZ - (slotIndex + slotWidth * 0.5) * DIN_SLOT_PITCH_MM;
  return [DIN_RAIL_X, DIN_RAIL_Y, centerZ];
}

export function getFieldSlotWorldPos(railIndex, slotIndex, slotWidth = 1, mountX = -4) {
  const startZ = BOARD_CENTER_Z + ((FIELD_RAIL_SLOTS - 1) * FIELD_SLOT_PITCH_MM) / 2;
  const centerZ = startZ - (slotIndex + (slotWidth - 1) * 0.5) * FIELD_SLOT_PITCH_MM;
  const y = railIndex === 1 ? FIELD_RAIL_1_Y : FIELD_RAIL_2_Y;
  return [mountX, y, centerZ];
}

export function getEarthSlotWorldPos(slotIndex = 1) {
  const zPositions = [50, BOARD_CENTER_Z, -66];
  const idx = Math.max(0, Math.min(zPositions.length - 1, slotIndex));
  return [-16, 285, zPositions[idx]];
}

export function getComponentWorldPos(comp, allComponents = []) {
  if (comp.kind === 'busbar_pe') {
    return getEarthSlotWorldPos(comp.slotIndex ?? 1);
  }
  if (comp.mountZone === 'din_rail') {
    return getDinSlotWorldPos(comp.slotIndex, comp.slotWidth);
  }
  if (comp.mountZone === 'field_rail_1') {
    return getFieldSlotWorldPos(1, comp.slotIndex, comp.slotWidth, getMountXForKind(comp.kind));
  }
  if (comp.mountZone === 'field_rail_2') {
    return getFieldSlotWorldPos(2, comp.slotIndex, comp.slotWidth, getMountXForKind(comp.kind));
  }
  if (comp.mountZone === 'contactor_bottom' || comp.mountZone === 'contactor_top') {
    const parent = allComponents.find((c) => c.id === comp.attachedToId);
    const parentPos = parent ? getDinSlotWorldPos(parent.slotIndex, parent.slotWidth) : [DIN_RAIL_X, DIN_RAIL_Y, 0];
    if (comp.mountZone === 'contactor_bottom') {
      // Sits flush directly below contactor_3p bottom (-41.5): -41.5 - 22.5 = -64
      return [parentPos[0], parentPos[1] - 64, parentPos[2]];
    }
    // Snaps cleanly onto front auxiliary clip of contactor_3p
    return [parentPos[0] + 38, parentPos[1] + 4, parentPos[2]];
  }
  return [0, 0, 0];
}

function rotY90(lx, ly, lz, scale = 1) {
  return [lz * scale, ly * scale, -lx * scale];
}

function wagoPortLocal(boxLx, boxLy, boxLz, rotDeg, portPx) {
  const rad = (rotDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  // Matches buildLabJunctionBox portRing position (px, -6.6, 0)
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

export function buildTerminalsForComponent(comp) {
  const mk = (portKey, label, roleHint, localPos, exitDir, isRear = false) => ({
    id: `${comp.id}__${portKey}`,
    componentId: comp.id,
    portKey,
    label: `${comp.label} ${label}`,
    roleHint,
    localPos,
    exitDir,
    isRear
  });

  switch (comp.kind) {
    case 'rcd_main':
      // Exact Lab CAD ports (hardwareBuilders.js:813-816)
      return [
        mk('N_IN', 'N دخول (أعلى)', 'N', [8.5, 41.5, 9], [0, 1, 0]),
        mk('L_IN', 'L دخول (أعلى)', 'L', [1.5, 41.5, -9], [0, 1, 0]),
        mk('N_OUT', 'N خروج (أسفل)', 'N', [8.5, -41.5, 9], [0, -1, 0]),
        mk('L_OUT', 'L خروج (أسفل)', 'L', [1.5, -41.5, -9], [0, -1, 0])
      ];

    case 'rcd_4p':
      // 4P 72mm width (poles at 18mm module spacing: N=+27, L1=+9, L2=-9, L3=-27)
      return [
        mk('N_IN', 'N دخول', 'N', [8.5, 41.5, 27], [0, 1, 0]),
        mk('L1_IN', 'L1 دخول', 'L', [1.5, 41.5, 9], [0, 1, 0]),
        mk('L2_IN', 'L2 دخول', 'L', [1.5, 41.5, -9], [0, 1, 0]),
        mk('L3_IN', 'L3 دخول', 'L', [1.5, 41.5, -27], [0, 1, 0]),
        mk('N_OUT', 'N خروج', 'N', [8.5, -41.5, 27], [0, -1, 0]),
        mk('L1_OUT', 'L1 خروج', 'L', [1.5, -41.5, 9], [0, -1, 0]),
        mk('L2_OUT', 'L2 خروج', 'L', [1.5, -41.5, -9], [0, -1, 0]),
        mk('L3_OUT', 'L3 خروج', 'L', [1.5, -41.5, -27], [0, -1, 0])
      ];

    case 'mcb_1pn':
      // Exact disjoncteur_406771 CAD ports relative to mcbCenter [34.83, 41.75, 9]
      return [
        mk('N_IN', 'N دخول (أعلى)', 'N', [11.51, 41.5, 4.5], [0, 1, 0]),
        mk('L_IN', 'L دخول (أعلى)', 'L', [4.51, 41.5, -4.5], [0, 1, 0]),
        mk('N_OUT', 'N خروج (أسفل)', 'N', [11.51, -41.75, 4.5], [0, -1, 0]),
        mk('L_OUT', 'L خروج (أسفل)', 'L', [4.51, -41.75, -4.5], [0, -1, 0])
      ];

    case 'mcb_3p':
      // 3 single-pole bodies centered at pz = +18, 0, -18; phase pockets at pz - 4.5
      return [
        mk('L1_IN', 'L1 دخول', 'L', [4.51, 41.5, 13.5], [0, 1, 0]),
        mk('L2_IN', 'L2 دخول', 'L', [4.51, 41.5, -4.5], [0, 1, 0]),
        mk('L3_IN', 'L3 دخول', 'L', [4.51, 41.5, -22.5], [0, 1, 0]),
        mk('L1_OUT', 'L1 خروج', 'L', [4.51, -41.75, 13.5], [0, -1, 0]),
        mk('L2_OUT', 'L2 خروج', 'L', [4.51, -41.75, -4.5], [0, -1, 0]),
        mk('L3_OUT', 'L3 خروج', 'L', [4.51, -41.75, -22.5], [0, -1, 0])
      ];

    case 'busbar_pe':
      // Matches brass PE terminal collars built directly onto busbar_pe
      return [
        mk('PE_1', 'PE 1', 'PE', [1.5, -9.5, 60], [0, -1, 0]),
        mk('PE_2', 'PE 2', 'PE', [1.5, -9.5, 36], [0, -1, 0]),
        mk('PE_3', 'PE 3', 'PE', [1.5, -9.5, 12], [0, -1, 0]),
        mk('PE_4', 'PE 4', 'PE', [1.5, -9.5, -12], [0, -1, 0]),
        mk('PE_5', 'PE 5', 'PE', [1.5, -9.5, -36], [0, -1, 0]),
        mk('PE_6', 'PE 6', 'PE', [1.5, -9.5, -60], [0, -1, 0])
      ];

    case 'telerupteur':
      // Stepped DIN body (same RCD profile depth 18mm): top A1/1, bottom A2/2
      return [
        mk('A1', 'A1 الوشيعة', 'COIL', [8.5, 41.5, 4.5], [0, 1, 0]),
        mk('1', '1 مدخل القطب', 'L', [1.5, 41.5, -4.5], [0, 1, 0]),
        mk('A2', 'A2 محايد', 'N', [8.5, -41.5, 4.5], [0, -1, 0]),
        mk('2', '2 مخرج المصباح', 'SWITCHED_RETURN', [1.5, -41.5, -4.5], [0, -1, 0])
      ];

    case 'minuterie':
      // 18mm DIN Staircase Timer (Minuterie 16A): top N/L, bottom B (pushbutton) / 4 (lamp output)
      return [
        mk('N', 'N محايد', 'N', [8.5, 41.5, 4.5], [0, 1, 0]),
        mk('L', 'L طور التغذية', 'L', [1.5, 41.5, -4.5], [0, 1, 0]),
        mk('B', 'B رجوع الضاغط', 'COIL', [8.5, -41.5, 4.5], [0, -1, 0]),
        mk('4', '4 مخرج المصابيح', 'SWITCHED_RETURN', [1.5, -41.5, -4.5], [0, -1, 0])
      ];

    case 'contactor_3p':
      // Stepped upper/lower decks at x=+10, y=+-41.5 with clean 10mm column spacing
      return [
        mk('L1', 'L1 قوة', 'L', [10, 41.5, 20], [0, 1, 0]),
        mk('L2', 'L2 قوة', 'L', [10, 41.5, 10], [0, 1, 0]),
        mk('L3', 'L3 قوة', 'L', [10, 41.5, 0], [0, 1, 0]),
        mk('NO13', '13 NO مساعد', 'CONTACT', [10, 41.5, -10], [0, 1, 0]),
        mk('A1', 'A1 وشيعة', 'COIL', [10, 41.5, -20], [0, 1, 0]),
        mk('T1', 'T1 مخرج', 'SWITCHED_RETURN', [10, -41.5, 20], [0, -1, 0]),
        mk('T2', 'T2 مخرج', 'SWITCHED_RETURN', [10, -41.5, 10], [0, -1, 0]),
        mk('T3', 'T3 مخرج', 'SWITCHED_RETURN', [10, -41.5, 0], [0, -1, 0]),
        mk('NO14', '14 NO استمرار', 'CONTACT', [10, -41.5, -10], [0, -1, 0]),
        mk('A2', 'A2 وشيعة', 'N', [10, -41.5, -20], [0, -1, 0])
      ];

    case 'thermal_relay_lrd':
      // Stepped lower power outputs matching L1/L2/L3 (+20,+10,0) + front stepped 95/96/97/98
      return [
        mk('T1_OUT', 'T1/2 خروج', 'SWITCHED_RETURN', [10, -22.5, 20], [0, -1, 0]),
        mk('T2_OUT', 'T2/4 خروج', 'SWITCHED_RETURN', [10, -22.5, 10], [0, -1, 0]),
        mk('T3_OUT', 'T3/6 خروج', 'SWITCHED_RETURN', [10, -22.5, 0], [0, -1, 0]),
        mk('NC95', '95 NC حماية', 'CONTACT', [16, -22.5, -9], [0, -1, 0]),
        mk('NC96', '96 NC للتحكم', 'CONTACT', [16, -22.5, -19], [0, -1, 0]),
        mk('NO97', '97 NO إشارة عطل', 'CONTACT', [7, -22.5, -9], [0, -1, 0]),
        mk('NO98', '98 NO مصباح عطل', 'CONTACT', [7, -22.5, -19], [0, -1, 0])
      ];

    case 'aux_1no_1nc':
      return [
        mk('NO53', '53 NO', 'CONTACT', [4, 17, 10], [0, 1, 0]),
        mk('NO54', '54 NO', 'CONTACT', [4, -17, 10], [0, -1, 0]),
        mk('NC61', '61 NC', 'CONTACT', [4, 17, -10], [0, 1, 0]),
        mk('NC62', '62 NC', 'CONTACT', [4, -17, -10], [0, -1, 0])
      ];

    case 'aux_2no':
      return [
        mk('NO53', '53 NO', 'CONTACT', [4, 17, 10], [0, 1, 0]),
        mk('NO54', '54 NO', 'CONTACT', [4, -17, 10], [0, -1, 0]),
        mk('NO63', '63 NO', 'CONTACT', [4, 17, -10], [0, 1, 0]),
        mk('NO64', '64 NO', 'CONTACT', [4, -17, -10], [0, -1, 0])
      ];

    case 'aux_delay_on':
      return [
        mk('NC55', '55 NC مؤقت', 'CONTACT', [4, 17, 10], [0, 1, 0]),
        mk('NC56', '56 NC مؤقت', 'CONTACT', [4, -17, 10], [0, -1, 0]),
        mk('NO67', '67 NO مؤقت', 'CONTACT', [4, 17, -10], [0, 1, 0]),
        mk('NO68', '68 NO مؤقت', 'CONTACT', [4, -17, -10], [0, -1, 0])
      ];

    case 'jbox_small': {
      const wL1 = wagoPortLocal(22.8, 9, 0, 180, -3.2);
      const wL2 = wagoPortLocal(22.8, 9, 0, 180, 3.2);
      const wN1 = wagoPortLocal(0, 5, 0, 180, -3.2);
      const wN2 = wagoPortLocal(0, 5, 0, 180, 3.2);
      const wR1 = wagoPortLocal(-22, 9, 0, 0, -3.2);
      const wR2 = wagoPortLocal(-22, 9, 0, 0, 3.2);
      return [
        mk('W1A', 'Wago L1 (أحمر)', 'L', wL1.localPos, wL1.exitDir),
        mk('W1B', 'Wago L2 (أحمر)', 'L', wL2.localPos, wL2.exitDir),
        mk('W2A', 'Wago N1 (أزرق)', 'N', wN1.localPos, wN1.exitDir),
        mk('W2B', 'Wago N2 (أزرق)', 'N', wN2.localPos, wN2.exitDir),
        mk('W3A', 'Wago R1 (برتقالي)', 'SWITCHED_RETURN', wR1.localPos, wR1.exitDir),
        mk('W3B', 'Wago R2 (برتقالي)', 'SWITCHED_RETURN', wR2.localPos, wR2.exitDir)
      ];
    }

    case 'jbox_medium': {
      const defs = [
        { k: 'WR1A', l: 'R1A (برتقالي)', r: 'SWITCHED_RETURN', p: wagoPortLocal(-54, 20, 0, 0, -3.2) },
        { k: 'WR1B', l: 'R1B (برتقالي)', r: 'SWITCHED_RETURN', p: wagoPortLocal(-54, 20, 0, 0, 3.2) },
        { k: 'WN1', l: 'N1 (أزرق)', r: 'N', p: wagoPortLocal(-27, 20, 0, 0, -6.0) },
        { k: 'WN2', l: 'N2 (أزرق)', r: 'N', p: wagoPortLocal(-27, 20, 0, 0, 0.0) },
        { k: 'WN3', l: 'N3 (أزرق)', r: 'N', p: wagoPortLocal(-27, 20, 0, 0, 6.0) },
        { k: 'WR2A', l: 'Nav1/R2A (بنفسجي)', r: 'SWITCHED_RETURN', p: wagoPortLocal(0, 26, 3, 0, -3.2) },
        { k: 'WR2B', l: 'Nav1/R2B (بنفسجي)', r: 'SWITCHED_RETURN', p: wagoPortLocal(0, 26, 3, 0, 3.2) },
        { k: 'WR3A', l: 'Nav2/R3A (بنفسجي 2)', r: 'SWITCHED_RETURN', p: wagoPortLocal(27, 16, 5, 0, -3.2) },
        { k: 'WR3B', l: 'Nav2/R3B (بنفسجي 2)', r: 'SWITCHED_RETURN', p: wagoPortLocal(27, 16, 5, 0, 3.2) },
        { k: 'WL1', l: 'L1 (أحمر)', r: 'L', p: wagoPortLocal(54, 18, 0, 180, -3.2) },
        { k: 'WL2', l: 'L2 (أحمر)', r: 'L', p: wagoPortLocal(54, 18, 0, 180, 3.2) }
      ];
      return defs.map((d) => mk(d.k, d.l, d.r, d.p.localPos, d.p.exitDir));
    }

    case 'jbox_large': {
      const banks = [
        { prefix: 'WL1', label: 'L1', lx: -115, rot: 180, role: 'L' },
        { prefix: 'WL2', label: 'L2', lx: -82, rot: 180, role: 'L' },
        { prefix: 'WL3', label: 'L3', lx: -49, rot: 180, role: 'L' },
        { prefix: 'WN', label: 'N', lx: -16, rot: 0, role: 'N' },
        { prefix: 'WPE', label: 'PE', lx: 17, rot: 0, role: 'PE' },
        { prefix: 'WC', label: 'Cmd', lx: 50, rot: 0, role: 'SWITCHED_RETURN' },
        { prefix: 'WR1', label: 'Ret1', lx: 83, rot: 0, role: 'SWITCHED_RETURN' },
        { prefix: 'WR2', label: 'Ret2', lx: 116, rot: 0, role: 'CONTACT' }
      ];
      const out = [];
      for (const b of banks) {
        const slots = [-6.0, 0.0, 6.0];
        slots.forEach((px, idx) => {
          const w = wagoPortLocal(b.lx, 12, 0, b.rot, px);
          out.push(mk(`${b.prefix}_${idx + 1}`, `${b.label}.${idx + 1}`, b.role, w.localPos, w.exitDir));
        });
      }
      return out;
    }

    case 'switch_simple':
      return [
        mk('L', 'مدخل L', 'L', rotY90(12, 13, -25.6), [-1, 0, 0], true),
        mk('OUT1', 'مخرج 1', 'SWITCHED_RETURN', rotY90(-12, -13, -25.6), [-1, 0, 0], true)
      ];

    case 'switch_double':
      return [
        mk('L', 'مشترك L', 'L', rotY90(0, 13, -25.6, 0.9), [-1, 0, 0], true),
        mk('OUT1', 'مخرج 1', 'SWITCHED_RETURN', rotY90(12, -13, -25.6, 0.9), [-1, 0, 0], true),
        mk('OUT2', 'مخرج 2', 'SWITCHED_RETURN', rotY90(-12, -13, -25.6, 0.9), [-1, 0, 0], true)
      ];

    case 'switch_va_et_vient':
      return [
        mk('COM', 'مشترك L', 'L', rotY90(0, 13, -25.6, 0.95), [-1, 0, 0], true),
        mk('N1', 'ممر 1', 'SWITCHED_RETURN', rotY90(12, -13, -25.6, 0.95), [-1, 0, 0], true),
        mk('N2', 'ممر 2', 'SWITCHED_RETURN', rotY90(-12, -13, -25.6, 0.95), [-1, 0, 0], true)
      ];

    case 'pushbutton_no':
      return [
        mk('P3', '13 NO دخول', 'L', rotY90(10, 12, -23.5), [-1, 0, 0], true),
        mk('P4', '14 NO خروج', 'SWITCHED_RETURN', rotY90(-10, -12, -23.5), [-1, 0, 0], true)
      ];

    case 'pushbutton_nc':
    case 'emergency_stop':
      return [
        mk('P1', '11 NC دخول', 'L', rotY90(10, 12, -23.5), [-1, 0, 0], true),
        mk('P2', '12 NC خروج', 'SWITCHED_RETURN', rotY90(-10, -12, -23.5), [-1, 0, 0], true)
      ];

    case 'socket_2pt':
      return [
        mk('L', 'طور L', 'L', rotY90(-10, -10, -24.0), [-1, 0, 0], true),
        mk('N', 'محايد N', 'N', rotY90(10, -10, -24.0), [-1, 0, 0], true),
        mk('PE', 'أرضي PE', 'PE', rotY90(0, 13, -24.0), [-1, 0, 0], true)
      ];

    case 'lamp_e27':
      return [
        mk('L', 'طور L', 'SWITCHED_RETURN', rotY90(8.5, 0, -19.5, 0.64), [-1, 0, 0], true),
        mk('N', 'محايد N', 'N', rotY90(-8.5, 0, -19.5, 0.64), [-1, 0, 0], true)
      ];

    case 'bell_230v':
      return [
        mk('L', 'طور الجرس L', 'SWITCHED_RETURN', rotY90(-9, 9, -22.5), [-1, 0, 0], true),
        mk('N', 'محايد الجرس N', 'N', rotY90(9, -9, -22.5), [-1, 0, 0], true)
      ];

    case 'pilot_green':
    case 'pilot_red':
      return [
        mk('X1', 'X1 دخول', 'SWITCHED_RETURN', rotY90(8, 10, -21.5), [-1, 0, 0], true),
        mk('X2', 'X2 محايد', 'N', rotY90(-8, -10, -21.5), [-1, 0, 0], true)
      ];

    case 'motor_3p':
      // Open terminal box studs centered on [10, 32, 0] + PE earth bolt on side flange
      return [
        mk('U1', 'U1 (L1)', 'SWITCHED_RETURN', [10, 38, 12], [0, 1, 0]),
        mk('V1', 'V1 (L2)', 'L', [10, 38, 0], [0, 1, 0]),
        mk('W1', 'W1 (L3)', 'SWITCHED_RETURN', [10, 38, -12], [0, 1, 0]),
        mk('PE', 'PE تأريض', 'PE', [20, -18, 28], [0, -1, 0])
      ];

    default:
      return [];
  }
}

export function getShortTermBadge(term) {
  const pk = term?.portKey ?? '';
  switch (pk) {
    case 'COM': return 'L';
    case 'OUT1':
    case 'N1': return '1';
    case 'OUT2':
    case 'N2': return '2';
    case 'P3': return '13';
    case 'P4': return '14';
    case 'P1': return '11';
    case 'P2': return '12';
    default: return pk;
  }
}

export function getFrontPopOutWorldPos(term, comp, allComponents = [], siblingRearTerms = null) {
  if (!comp) return [28, 0, 0];
  const cp = getComponentWorldPos(comp, allComponents);
  const rTerms = siblingRearTerms || buildTerminalsForComponent(comp).filter((t) => t.isRear);
  const count = Math.max(1, rTerms.length);
  const idx = Math.max(0, rTerms.findIndex((t) => t.portKey === term.portKey));
  const pitchZ = count >= 3 ? 22 : 24;
  const spanZ = (count - 1) * pitchZ;
  const bz = cp[2] + spanZ * 0.5 - idx * pitchZ;
  const dirY = cp[1] >= -90 ? 1 : -1;
  const badgeY = cp[1] + dirY * 45;
  const frontX = 28;
  return [frontX, badgeY, bz];
}

export function getJBoxSpec(kind) {
  if (kind === 'jbox_small') {
    return {
      w: 80,
      h: 80,
      topGromZ: [19, -19],
      botGromZ: [19, -19],
      sideGromY: [18, -18],
      topBotWidthMm: 26,
      sideWidthMm: 23
    };
  }
  if (kind === 'jbox_medium') {
    return {
      w: 156,
      h: 112,
      topGromZ: [48, 0, -48],
      botGromZ: [48, 0, -48],
      sideGromY: [24, -24],
      topBotWidthMm: 34,
      sideWidthMm: 28
    };
  }
  if (kind === 'jbox_large') {
    return {
      w: 310,
      h: 112,
      topGromZ: [112, 38, -38, -112],
      botGromZ: [112, 38, -38, -112],
      sideGromY: [24, -24],
      topBotWidthMm: 36,
      sideWidthMm: 28
    };
  }
  return null;
}

export function getJBoxEdgePoints(comp, allComponents = []) {
  const spec = getJBoxSpec(comp?.kind);
  if (!spec) return [];
  const [jbX, jbY, jbZ] = getComponentWorldPos(comp, allComponents);
  const halfW = spec.w * 0.5;
  const halfH = spec.h * 0.5;
  const pts = [];

  const mk = (side, idx, offY, offZ, dir, labelAr, widthMm) => ({
    id: `${comp.id}__G_${side}_${idx}`,
    compId: comp.id,
    grommetKey: `${side}_${idx}`,
    side,
    labelAr,
    dir,
    widthMm,
    localPos: [-offZ, offY, 0],
    rimPos: [jbX, jbY + offY, jbZ + offZ],
    innerMouth: [jbX, jbY + offY - dir[1] * 12, jbZ + offZ - dir[2] * 12],
    sleeveTip: [jbX, jbY + offY + dir[1] * 15, jbZ + offZ + dir[2] * 15]
  });

  spec.topGromZ.forEach((gz, idx) => pts.push(mk('top', idx, halfH, gz, [0, 1, 0], `أعلى ${idx + 1}`, spec.topBotWidthMm)));
  spec.botGromZ.forEach((gz, idx) => pts.push(mk('bot', idx, -halfH, gz, [0, -1, 0], `أسفل ${idx + 1}`, spec.topBotWidthMm)));
  spec.sideGromY.forEach((gy, idx) => pts.push(mk('left', idx, gy, halfW, [0, 0, 1], `يسار ${idx + 1}`, spec.sideWidthMm)));
  spec.sideGromY.forEach((gy, idx) => pts.push(mk('right', idx, gy, -halfW, [0, 0, -1], `يمين ${idx + 1}`, spec.sideWidthMm)));
  return pts;
}

export function selectJBoxGrommet(comp, allComponents, targetPos, preferredGrommetKey = null) {
  const edgePts = getJBoxEdgePoints(comp, allComponents);
  if (edgePts.length === 0) return null;
  if (preferredGrommetKey) {
    const exact = edgePts.find((p) => p.grommetKey === preferredGrommetKey || p.id === preferredGrommetKey);
    if (exact) return exact;
  }

  const activated = Array.isArray(comp?.activatedGrommets) ? comp.activatedGrommets : [];
  const spec = getJBoxSpec(comp.kind);
  const [, jbY, jbZ] = getComponentWorldPos(comp, allComponents);
  const dy = (targetPos?.[1] ?? jbY) - jbY;
  const dz = (targetPos?.[2] ?? jbZ) - jbZ;
  const preferTop = dy > spec.h * 0.35;
  const preferBot = dy < -spec.h * 0.35;
  const preferLeft = !preferTop && !preferBot && dz >= 0;
  const preferRight = !preferTop && !preferBot && dz < 0;
  const preferredSide = preferTop ? 'top' : preferBot ? 'bot' : preferLeft ? 'left' : 'right';

  const activatedOnFacingSide = activated.length > 0
    ? edgePts.filter((p) => activated.includes(p.grommetKey) && p.side === preferredSide)
    : [];
  const pool = activatedOnFacingSide.length > 0 ? activatedOnFacingSide : edgePts;

  let best = pool[0];
  let bestScore = Infinity;
  for (const gp of pool) {
    const dist = Math.hypot(
      gp.sleeveTip[1] - (targetPos?.[1] ?? jbY),
      gp.sleeveTip[2] - (targetPos?.[2] ?? jbZ)
    );
    let penalty = 0;
    if (preferTop && gp.side !== 'top') penalty += gp.side === 'bot' ? 120 : 28;
    if (preferBot && gp.side !== 'bot') penalty += gp.side === 'top' ? 120 : 28;
    if (preferLeft && gp.side !== 'left') penalty += gp.side === 'right' ? 120 : 24;
    if (preferRight && gp.side !== 'right') penalty += gp.side === 'left' ? 120 : 24;
    const score = dist + penalty;
    if (score < bestScore) {
      bestScore = score;
      best = gp;
    }
  }
  return best;
}

export function getWallPlaneX(_role, _laneOffsetMm = 0) {
  return -11.5;
}

export function getRearChannelX(allDinBoxes = []) {
  const dinBoxes = (allDinBoxes || []).filter((b) => b.minY >= 105 && b.minX > -5 && b.minX < 30);
  if (dinBoxes.length === 0) return 3;
  const minXAcrossRow = Math.min(...dinBoxes.map((b) => b.minX));
  const SAFE_MARGIN = 5;
  return Math.max(-4, Math.min(7, minXAcrossRow - SAFE_MARGIN));
}

export function getBothDinDuctX(role, allDinBoxes = []) {
  if (role === 'COIL' || role === 'CONTACT' || role === 'SWITCHED_RETURN') {
    return getRearChannelX(allDinBoxes);
  }
  return null;
}

export function resolveChannel(term, comp, pos, role = 'L', laneOffsetMm = 0, dinBoxes = []) {
  const isDin =
    comp?.mountZone === 'din_rail' ||
    comp?.mountZone === 'earth_rail' ||
    comp?.mountZone === 'contactor_bottom' ||
    comp?.mountZone === 'contactor_top' ||
    (pos && pos[1] > 95);
  if (isDin) {
    return { kind: 'din_rear', x: getRearChannelX(dinBoxes) };
  }
  if (term?.isRear) {
    return { kind: 'rear', x: getWallPlaneX(role, laneOffsetMm) };
  }
  return { kind: 'wall', x: getWallPlaneX(role, laneOffsetMm) };
}

function computeWideGrommetSlots(count, widthMm = 28) {
  if (count <= 1) return [0];
  const maxUsableSpan = Math.max(10, widthMm - 8.5);
  const idealPitch = count === 2 ? 8.8 : count === 3 ? 7.4 : count === 4 ? 6.6 : 5.6;
  const pitch = Math.min(idealPitch, maxUsableSpan / Math.max(1, count - 1));
  const halfSpan = ((count - 1) * pitch) * 0.5;
  const slots = [];
  for (let i = 0; i < count; i++) {
    slots.push(halfSpan - i * pitch);
  }
  return slots;
}

function stepThroughJBoxGrommet(pts, termPos, exitDir, comp, allComponents, targetPos, isStart, role, laneOffsetMm, alloc = null, preferredGrommetKey = null, preassignedSlot = null) {
  const gp = selectJBoxGrommet(comp, allComponents, targetPos, preferredGrommetKey);
  if (!gp) return null;
  const [jbX] = getComponentWorldPos(comp, allComponents);

  const pullDist = 7.0;
  const mouth = [
    termPos[0],
    termPos[1] + (exitDir?.[1] ?? 0) * pullDist,
    termPos[2] + (exitDir?.[2] ?? 0) * pullDist
  ];

  // Wide multi-wire grommet slot: clear 6.6mm–8.8mm parallel separation through the grommet throat
  const maxHalfSlot = Math.max(5.5, ((gp.widthMm ?? 26) - 8.0) * 0.5);
  const rawSub = preassignedSlot !== null && preassignedSlot !== undefined
    ? preassignedSlot.offsetMm
    : alloc?.allocGrommetLane
      ? alloc.allocGrommetLane(`${comp.id}_${gp.grommetKey}`)
      : 0;
  const throatSub = Math.max(-maxHalfSlot, Math.min(maxHalfSlot, rawSub));
  const perpY = gp.dir[2] !== 0 ? throatSub : 0;
  const perpZ = gp.dir[1] !== 0 ? throatSub : 0;
  const shelfRank = preassignedSlot?.shelfRank ?? 0;

  // Use rear internal cavity bay behind Wago plastics whenever crossing past the Wago body height
  const crossesOpposite =
    ((exitDir?.[1] ?? 0) > 0.5 && gp.rimPos[1] < termPos[1] - 4) ||
    ((exitDir?.[1] ?? 0) < -0.5 && gp.rimPos[1] > termPos[1] + 4);
  const bayX = crossesOpposite
    ? jbX - 10
    : jbX;

  // Clear inside the JBox cavity well above the 3.5mm plastic rim wall, spaced cleanly across side-level shelves
  const throatDepthMm = comp?.kind === 'jbox_small' ? 11.0 : 12.5;
  const shelfDepthMm = preassignedSlot?.shelfDepthMm ?? throatDepthMm;
  const rimInner = [
    jbX,
    gp.rimPos[1] - gp.dir[1] * throatDepthMm + perpY,
    gp.rimPos[2] - gp.dir[2] * throatDepthMm + perpZ
  ];
  const shelfPt = [
    jbX,
    gp.rimPos[1] - gp.dir[1] * shelfDepthMm + perpY,
    gp.rimPos[2] - gp.dir[2] * shelfDepthMm + perpZ
  ];
  const rimExit = [jbX, gp.rimPos[1] + perpY, gp.rimPos[2] + perpZ];
  const sleeveOut = [jbX, gp.sleeveTip[1] + perpY, gp.sleeveTip[2] + perpZ];
  const clearPost = [
    jbX,
    gp.sleeveTip[1] + gp.dir[1] * 5 + perpY,
    gp.sleeveTip[2] + gp.dir[2] * 5 + perpZ
  ];
  const wallX = getWallPlaneX(role, laneOffsetMm);
  const postPt = [wallX, clearPost[1], clearPost[2]];

  // Strictly orthogonal path from Wago port -> dedicated non-overlapping internal shelf -> wide grommet slot -> wall plane
  const forward = [termPos, mouth];
  appendOrthoLeg(forward, [bayX, mouth[1], mouth[2]]);
  if (crossesOpposite) {
    if (gp.dir[1] !== 0) {
      appendOrthoLeg(forward, [bayX, shelfPt[1], mouth[2]]);
      appendOrthoLeg(forward, [bayX, shelfPt[1], rimExit[2]]);
      appendOrthoLeg(forward, [jbX, shelfPt[1], rimExit[2]]);
    } else {
      appendOrthoLeg(forward, [bayX, rimExit[1], shelfPt[2]]);
      appendOrthoLeg(forward, [jbX, rimExit[1], shelfPt[2]]);
    }
  } else if (gp.dir[1] !== 0) {
    const useShelfY = Math.abs(mouth[2] - rimExit[2]) > 3.5 ? shelfPt[1] : rimInner[1];
    appendOrthoLeg(forward, [bayX, useShelfY, mouth[2]], true);
    appendOrthoLeg(forward, [bayX, useShelfY, rimExit[2]]);
  } else {
    const useShelfZ = Math.abs(mouth[1] - rimExit[1]) > 3.5 ? shelfPt[2] : rimInner[2];
    appendOrthoLeg(forward, [bayX, mouth[1], useShelfZ]);
    appendOrthoLeg(forward, [bayX, rimExit[1], useShelfZ]);
  }
  appendOrthoLeg(forward, rimInner);
  appendOrthoLeg(forward, rimExit);
  appendOrthoLeg(forward, sleeveOut);
  appendOrthoLeg(forward, clearPost);
  appendOrthoLeg(forward, postPt);

  const cleanSeq = collapseCollinearWaypoints(dedupeWaypoints(forward));
  const seq = isStart ? cleanSeq : [...cleanSeq].reverse();
  return { seq, outerAnchor: postPt, grommetKey: gp.grommetKey };
}

const ROLE_PRIORITY = { PE: 0, N: 1, L1: 2, L2: 3, L3: 4, L: 2, COIL: 5, CONTACT: 5, SWITCHED_RETURN: 6 };
const GROMMET_LANES = [-9.6, -3.2, 3.2, 9.6];
const TRACK_PITCH = 7.5;
const LANE_PITCH = 9.0;
const BOARD_FRONT_X = -24.0;
const EXIT_STUB_MM = 9;
const APPROACH_STUB_MM = 9;

function getHalfExtentsForKind(kind) {
  switch (kind) {
    case 'rcd_main':
      return { hx: 34, hy: 41.5, hz: 18, ox: 0 };
    case 'rcd_4p':
      return { hx: 34, hy: 41.5, hz: 36, ox: 0 };
    case 'mcb_1pn':
    case 'telerupteur':
    case 'minuterie':
      return { hx: 34, hy: 41.5, hz: 9, ox: 0 };
    case 'mcb_3p':
      return { hx: 34, hy: 41.5, hz: 27, ox: 0 };
    case 'contactor_3p':
      return { hx: 34.8, hy: 41.5, hz: 27, ox: 0 };
    case 'thermal_relay_lrd':
      return { hx: 22, hy: 22.5, hz: 26, ox: 2 };
    case 'aux_1no_1nc':
    case 'aux_2no':
    case 'aux_delay_on':
      return { hx: 10, hy: 17, hz: 18, ox: 0 };
    case 'jbox_small':
      return { hx: 21, hy: 40, hz: 40, ox: 0 };
    case 'jbox_medium':
      return { hx: 21, hy: 56, hz: 78, ox: 0 };
    case 'jbox_large':
      return { hx: 21, hy: 56, hz: 155, ox: 0 };
    case 'motor_3p':
      return { hx: 28, hy: 30, hz: 35, ox: 0 };
    default:
      return { hx: 16, hy: 36, hz: 36, ox: 0 };
  }
}

export function buildComponentAABBs(allComponents) {
  return allComponents.map((comp) => {
    const [cx, cy, cz] = getComponentWorldPos(comp, allComponents);
    const dims = getHalfExtentsForKind(comp.kind);
    return {
      compId: comp.id,
      kind: comp.kind,
      minX: cx + dims.ox - dims.hx, maxX: cx + dims.ox + dims.hx,
      minY: cy - dims.hy, maxY: cy + dims.hy,
      minZ: cz - dims.hz, maxZ: cz + dims.hz
    };
  });
}

export function allocateChannelLane(rangeStart, rangeEnd, role, channelOccupancy, lanePitch = LANE_PITCH, nestScore = null) {
  const yLo = Math.min(rangeStart, rangeEnd);
  const yHi = Math.max(rangeStart, rangeEnd);
  const overlapPad = 2.0;
  const overlapping = channelOccupancy.filter((w) => w.yLo <= yHi + overlapPad && w.yHi >= yLo - overlapPad);
  const used = new Set(overlapping.map((w) => w.laneIndex));

  let laneIndex = 0;
  if (overlapping.length > 0 && Number.isFinite(nestScore)) {
    const scored = overlapping.filter((w) => Number.isFinite(w.nestScore));
    if (scored.length > 0) {
      const maxScore = Math.max(...scored.map((w) => w.nestScore));
      const minScore = Math.min(...scored.map((w) => w.nestScore));
      const maxLane = Math.max(...overlapping.map((w) => w.laneIndex));
      const minLane = Math.min(...overlapping.map((w) => w.laneIndex));
      if (nestScore >= maxScore) {
        laneIndex = maxLane + 1;
      } else if (nestScore <= minScore) {
        laneIndex = minLane - 1;
      } else {
        const avgScore = scored.reduce((s, w) => s + w.nestScore, 0) / scored.length;
        let dir = nestScore >= avgScore ? 1 : -1;
        while (used.has(laneIndex)) {
          laneIndex = dir > 0 ? Math.abs(laneIndex) + 1 : -Math.abs(laneIndex) - (laneIndex === 0 ? 1 : 0);
          dir *= -1;
        }
      }
    }
  }
  let dir = 1;
  while (used.has(laneIndex)) {
    laneIndex = dir > 0 ? Math.abs(laneIndex) + 1 : -Math.abs(laneIndex);
    dir *= -1;
  }
  channelOccupancy.push({ yLo, yHi, laneIndex, role, nestScore });
  return laneIndex * lanePitch;
}

export function createRoutingAllocator() {
  const channelCounts = new Map();
  const grommetCounts = new Map();
  const laneOccupancies = new Map();
  return {
    allocTrack(key, step = TRACK_PITCH) {
      const idx = channelCounts.get(key) ?? 0;
      channelCounts.set(key, idx + 1);
      return { idx, offset: idx * step };
    },
    allocChannelLane(channelKey, rangeStart, rangeEnd, role = 'L', lanePitch = LANE_PITCH, nestScore = null) {
      let occ = laneOccupancies.get(channelKey);
      if (!occ) {
        occ = [];
        laneOccupancies.set(channelKey, occ);
      }
      return allocateChannelLane(rangeStart, rangeEnd, role, occ, lanePitch, nestScore);
    },
    getChannelOccupancy(channelKey) {
      let occ = laneOccupancies.get(channelKey);
      if (!occ) {
        occ = [];
        laneOccupancies.set(channelKey, occ);
      }
      return occ;
    },
    allocGrommetLane(grommetKey) {
      const idx = grommetCounts.get(grommetKey) ?? 0;
      grommetCounts.set(grommetKey, idx + 1);
      return GROMMET_LANES[idx % GROMMET_LANES.length];
    }
  };
}

export function createChannelTrackAllocator() {
  const alloc = createRoutingAllocator();
  return {
    allocate(channelKey) {
      return alloc.allocTrack(channelKey).idx;
    }
  };
}

function segmentIntersectsAABB(pA, pB, box, pad) {
  const minX = Math.min(pA[0], pB[0]), maxX = Math.max(pA[0], pB[0]);
  const minY = Math.min(pA[1], pB[1]), maxY = Math.max(pA[1], pB[1]);
  const minZ = Math.min(pA[2], pB[2]), maxZ = Math.max(pA[2], pB[2]);
  return (
    maxX >= box.minX - pad && minX <= box.maxX + pad &&
    maxY >= box.minY - pad && minY <= box.maxY + pad &&
    maxZ >= box.minZ - pad && minZ <= box.maxZ + pad
  );
}

function singlePassAvoid(pts, obstacles, ignoreIds, pad, alloc = null, role = 'L') {
  const result = [pts[0]];
  let hadCollision = false;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = result[result.length - 1];
    const b = pts[i + 1];
    if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 0.25) continue;
    const hit = obstacles.find(
      (box) => !ignoreIds.has(box.compId) && segmentIntersectsAABB(a, b, box, pad)
    );
    if (!hit) {
      result.push(b);
      continue;
    }
    hadCollision = true;
    const dx = Math.abs(b[0] - a[0]);
    const dy = Math.abs(b[1] - a[1]);
    const dz = Math.abs(b[2] - a[2]);

    if (dz >= dy && dz >= dx) {
      const upBase = hit.maxY + pad + 3;
      const dnBase = hit.minY - pad - 3;
      const goUp = Math.abs(a[1] - upBase) <= Math.abs(a[1] - dnBase);
      const stepIdx = alloc?.allocTrack ? alloc.allocTrack(`obs_${hit.compId}_${goUp ? 'top' : 'bot'}`).idx : 0;
      const detourY = goUp ? upBase + stepIdx * LANE_PITCH : dnBase - stepIdx * LANE_PITCH;
      result.push([a[0], detourY, a[2]], [b[0], detourY, b[2]], b);
    } else if (dy >= dz && dy >= dx) {
      const leftBase = hit.maxZ + pad + 3;
      const rightBase = hit.minZ - pad - 3;
      const goLeft = Math.abs(a[2] - leftBase) <= Math.abs(a[2] - rightBase);
      const stepIdx = alloc?.allocTrack ? alloc.allocTrack(`obs_${hit.compId}_${goLeft ? 'left' : 'right'}`).idx : 0;
      const detourZ = goLeft ? leftBase + stepIdx * LANE_PITCH : rightBase - stepIdx * LANE_PITCH;
      result.push([a[0], a[1], detourZ], [b[0], b[1], detourZ], b);
    } else {
      const upBase = hit.maxY + pad + 3;
      const dnBase = hit.minY - pad - 3;
      const goUp = a[1] >= (hit.minY + hit.maxY) * 0.5;
      const stepIdx = alloc?.allocTrack ? alloc.allocTrack(`obs_${hit.compId}_${goUp ? 'top' : 'bot'}`).idx : 0;
      const detourY = goUp ? upBase + stepIdx * LANE_PITCH : dnBase - stepIdx * LANE_PITCH;
      result.push([a[0], detourY, a[2]], [b[0], detourY, b[2]], b);
    }
  }
  return { result: dedupeWaypoints(result), hadCollision };
}

export function avoidObstaclesOrtho(pts, obstacles, ignoreIds, pad, maxPasses = 3, alloc = null, role = 'L') {
  if (!obstacles || obstacles.length === 0 || pts.length < 2) return pts;
  let current = dedupeWaypoints(pts);
  for (let pass = 0; pass < maxPasses; pass++) {
    const { result, hadCollision } = singlePassAvoid(current, obstacles, ignoreIds, pad, alloc, role);
    current = result;
    if (!hadCollision) break;
  }
  return dedupeWaypoints(current);
}

function addAlong(pos, dir, dist) {
  return [
    pos[0] + (dir?.[0] ?? 0) * dist,
    pos[1] + (dir?.[1] ?? 0) * dist,
    pos[2] + (dir?.[2] ?? 0) * dist
  ];
}

export function buildOrthoPath(fromTerm, toTerm, fromCh, toCh, role, channelOccupancy, options = {}) {
  const fromPos = fromTerm.worldPos;
  const toPos = toTerm.worldPos;
  const corridorX = options.corridorX ?? fromCh?.x ?? getWallPlaneX(role, options.laneOffsetMm ?? 0);
  const exitStub = options.exitStub ?? EXIT_STUB_MM;
  const approachStub = options.approachStub ?? APPROACH_STUB_MM;

  const exitPt = fromTerm.isRear
    ? [corridorX, fromPos[1], fromPos[2]]
    : addAlong(fromPos, fromTerm.exitDir, exitStub);
  const approachPt = toTerm.isRear
    ? [corridorX, toPos[1], toPos[2]]
    : addAlong(toPos, toTerm.exitDir, approachStub);

  const lane = allocateChannelLane(exitPt[1], approachPt[1], role, channelOccupancy);
  const bendFlip = Boolean(options.bendFlip);
  const out = [fromPos, exitPt];

  const rearStartY = options.crossY !== undefined ? options.crossY + lane : exitPt[1];
  if (Math.abs(fromPos[1] - approachPt[1]) < 12 || options.crossY !== undefined) {
    const crossY = options.crossY !== undefined
      ? options.crossY + lane
      : exitPt[1] + (role === 'SWITCHED_RETURN' ? -18 : role === 'N' ? 14 : 8) + lane;
    appendOrthoLeg(out, [corridorX, exitPt[1], exitPt[2]]);
    appendOrthoLeg(out, [corridorX, crossY, exitPt[2]]);
    appendOrthoLeg(out, [corridorX, crossY, approachPt[2]]);
    appendOrthoLeg(out, [corridorX, approachPt[1], approachPt[2]]);
  } else {
    const channelZ = exitPt[2] + lane;
    appendOrthoLeg(out, [corridorX, exitPt[1], exitPt[2]]);
    if (bendFlip) {
      appendOrthoLeg(out, [corridorX, exitPt[1], approachPt[2]]);
    } else {
      appendOrthoLeg(out, [corridorX, rearStartY, channelZ]);
      appendOrthoLeg(out, [corridorX, approachPt[1], channelZ]);
    }
    appendOrthoLeg(out, [corridorX, approachPt[1], approachPt[2]]);
  }

  appendOrthoLeg(out, approachPt);
  out.push(toPos);
  return collapseCollinearWaypoints(dedupeWaypoints(out));
}

export function routeAnyTerminalPair(fromTerm, toTerm, role, channelOccupancy, options = {}) {
  const obstacles = options.obstacles ?? [];
  const laneOffsetMm = options.laneOffsetMm ?? 0;
  const fromChannel = resolveChannel(fromTerm, options.fromComp ?? null, fromTerm.worldPos, role, laneOffsetMm, obstacles);
  const toChannel = resolveChannel(toTerm, options.toComp ?? null, toTerm.worldPos, role, laneOffsetMm, obstacles);
  return buildOrthoPath(fromTerm, toTerm, fromChannel, toChannel, role, channelOccupancy, options);
}

export function computeAutoWireWaypoints(fromPos, fromDir, toPos, toDir, laneOffsetMm = 0, bendFlip = false, ctx = null) {
  const role = ctx?.role ?? 'L';
  const fromComp = ctx?.fromComp ?? null;
  const toComp = ctx?.toComp ?? null;
  const allComponents = ctx?.allComponents ?? [];
  const alloc = ctx?.trackAllocator ?? null;
  const nextTrack = (key) => (alloc ? (alloc.allocTrack ? alloc.allocTrack(key).idx : alloc.allocate(key)) : 0);
  const wirePad = (ctx?.wireRadius ?? 1.25) + 2.5;
  const obstacles = ctx?.obstacles ?? null;
  const ignoreIds = new Set([fromComp?.id, toComp?.id].filter(Boolean));

  if (fromComp?.kind?.startsWith('jbox_') && fromComp.id === toComp?.id) {
    const interiorX = fromPos[0] + (role === 'N' ? -5 : 3);
    const p1 = [fromPos[0], fromPos[1] + fromDir[1] * 7.5, fromPos[2]];
    const p2 = [toPos[0], toPos[1] + toDir[1] * 7.5, toPos[2]];
    const midY = (p1[1] + p2[1]) * 0.5 + laneOffsetMm * 0.2;
    return dedupeWaypoints([fromPos, p1, [interiorX, midY, p1[2]], [interiorX, midY, p2[2]], p2, toPos]);
  }

  const fromJBox = fromComp?.kind?.startsWith('jbox_')
    ? stepThroughJBoxGrommet([], fromPos, fromDir, fromComp, allComponents, toPos, true, role, laneOffsetMm, alloc, ctx?.fromGrommetKey ?? null, ctx?.fromGrommetSlot ?? null)
    : null;
  const toJBox = toComp?.kind?.startsWith('jbox_')
    ? stepThroughJBoxGrommet([], toPos, toDir, toComp, allComponents, fromPos, false, role, laneOffsetMm, alloc, ctx?.toGrommetKey ?? null, ctx?.toGrommetSlot ?? null)
    : null;
  if (ctx) {
    ctx.resolvedFromGrommetKey = fromJBox?.grommetKey ?? null;
    ctx.resolvedToGrommetKey = toJBox?.grommetKey ?? null;
  }

  const isDinZone = (c, p) =>
    c?.mountZone === 'din_rail' ||
    c?.mountZone === 'earth_rail' ||
    c?.mountZone === 'contactor_bottom' ||
    c?.mountZone === 'contactor_top' ||
    p[1] > 95;

  const bothDin = isDinZone(fromComp, fromPos) && isDinZone(toComp, toPos);

  // Case 1: Both endpoints inside DIN / Contactor / Earth rail cabinet
  if (bothDin) {
    const isAuxFrom = fromComp?.mountZone === 'contactor_top';
    const isAuxTo = toComp?.mountZone === 'contactor_top';
    const leadFrom = isAuxFrom ? 28 : 12 + (role === 'N' ? 4 : 0);
    const leadTo = isAuxTo ? 28 : 12 + (role === 'N' ? 4 : 0);
    const p1 = isAuxFrom
      ? [fromPos[0], fromDir[1] >= 0 ? 248 : 148, fromPos[2]]
      : [fromPos[0] + fromDir[0] * leadFrom, fromPos[1] + fromDir[1] * leadFrom, fromPos[2] + fromDir[2] * leadFrom];
    const pN1 = isAuxTo
      ? [toPos[0], toDir[1] >= 0 ? 248 : 148, toPos[2]]
      : [toPos[0] + fromDir[0] * 0 + toDir[0] * leadTo, toPos[1] + toDir[1] * leadTo, toPos[2] + toDir[2] * leadTo];
    const pts = [fromPos, p1];

    const dinRearBaseX = getRearChannelX(obstacles ?? []);
    const ductRoleX = getBothDinDuctX(role, obstacles ?? []);
    const topToTop = fromPos[1] >= 188 && toPos[1] >= 188;
    const botToBot = fromPos[1] < 188 && toPos[1] < 188;
    const canUseFrontComb = ductRoleX === null && (topToTop || botToBot) && fromComp?.kind !== 'busbar_pe' && toComp?.kind !== 'busbar_pe' && !isAuxFrom && !isAuxTo;

    const rearLaneX = Math.max(-4, Math.min(7, (ductRoleX ?? dinRearBaseX) + laneOffsetMm * 0.15));
    const frontLaneX = Math.max(43, Math.min(58, 47.5 + laneOffsetMm * 0.15));
    const laneX = canUseFrontComb ? frontLaneX : rearLaneX;

    const baseDinHorizY = topToTop ? 256 : 136;
    const dinDirAB = Math.sign(pN1[2] - p1[2]) || 1;
    const dinNestSign = topToTop ? -1 : 1; // topToTop grows +Y upward; botToBot subtracts downward
    const dinRawScore =
      (Math.sign(p1[1] - baseDinHorizY) || 1) * dinDirAB * p1[2] +
      (Math.sign(pN1[1] - baseDinHorizY) || 1) * (-dinDirAB) * pN1[2];
    const yLaneOffset = alloc?.allocChannelLane
      ? alloc.allocChannelLane(
          canUseFrontComb ? (topToTop ? 'din_front_top' : 'din_front_bot') : (topToTop ? 'din_rear_top' : 'din_rear_bot'),
          p1[2],
          pN1[2],
          role,
          LANE_PITCH,
          dinRawScore * dinNestSign
        )
      : nextTrack(topToTop ? 'din_top' : 'din_bot') * TRACK_PITCH;

    const dinBotClearY = (() => {
      const lowerDinBoxes = (obstacles ?? []).filter((b) => b.minY >= 90 && b.minX < 30);
      const minY = lowerDinBoxes.length ? Math.min(...lowerDinBoxes.map((b) => b.minY)) : 156.5;
      return Math.min(138, minY - 12);
    })();

    const trunk = [p1];
    if (topToTop) {
      const occ = alloc?.getChannelOccupancy ? alloc.getChannelOccupancy(canUseFrontComb ? 'din_front_top' : 'din_rear_top') : [];
      const minIdx = occ.length ? Math.min(...occ.map((o) => o.laneIndex)) : 0;
      const stepUp = yLaneOffset - minIdx * LANE_PITCH;
      const yRun = Math.max(254, p1[1], pN1[1]) + stepUp + Math.abs(laneOffsetMm) * 0.15;
      appendOrthoLeg(trunk, [laneX, p1[1], p1[2]]);
      appendOrthoLeg(trunk, [laneX, yRun, p1[2]]);
      appendOrthoLeg(trunk, [laneX, yRun, pN1[2]]);
      appendOrthoLeg(trunk, [laneX, pN1[1], pN1[2]]);
    } else if (botToBot) {
      const occ = alloc?.getChannelOccupancy ? alloc.getChannelOccupancy(canUseFrontComb ? 'din_front_bot' : 'din_rear_bot') : [];
      const minIdx = occ.length ? Math.min(...occ.map((o) => o.laneIndex)) : 0;
      const stepDown = yLaneOffset - minIdx * LANE_PITCH;
      const yRun = Math.min(dinBotClearY, p1[1], pN1[1]) - stepDown - Math.abs(laneOffsetMm) * 0.15;
      appendOrthoLeg(trunk, [laneX, p1[1], p1[2]]);
      appendOrthoLeg(trunk, [laneX, yRun, p1[2]]);
      appendOrthoLeg(trunk, [laneX, yRun, pN1[2]]);
      appendOrthoLeg(trunk, [laneX, pN1[1], pN1[2]]);
    } else {
      const topLane = alloc?.allocChannelLane
        ? alloc.allocChannelLane('din_rear_top', p1[2], pN1[2], role, LANE_PITCH)
        : 0;
      const yCarry = Math.max(252, p1[1], pN1[1]) + Math.abs(topLane);
      appendOrthoLeg(trunk, [laneX, p1[1], p1[2]]);
      if (bendFlip) {
        const botLane = alloc?.allocChannelLane
          ? alloc.allocChannelLane('din_rear_bot', p1[2], pN1[2], role, LANE_PITCH)
          : 0;
        const yBotCarry = Math.min(dinBotClearY, p1[1], pN1[1]) - Math.abs(botLane);
        appendOrthoLeg(trunk, [laneX, yBotCarry, p1[2]]);
        appendOrthoLeg(trunk, [laneX, yBotCarry, pN1[2]]);
      } else {
        appendOrthoLeg(trunk, [laneX, yCarry, p1[2]]);
        appendOrthoLeg(trunk, [laneX, yCarry, pN1[2]]);
      }
      appendOrthoLeg(trunk, [laneX, pN1[1], pN1[2]]);
    }
    appendOrthoLeg(trunk, pN1);
    const cleanTrunk = obstacles ? avoidObstaclesOrtho(trunk, obstacles, ignoreIds, wirePad, 3, alloc, role) : trunk;
    pts.push(...cleanTrunk, toPos);
    return collapseCollinearWaypoints(dedupeWaypoints(pts));
  }

  // Case 2: Wall / Field / Cross-tier unified multi-wire schematic plane (coplanar with nested 90-degree bends)
  const wallX = getWallPlaneX(role, laneOffsetMm);
  const startIsDin = isDinZone(fromComp, fromPos);
  const endIsDin = isDinZone(toComp, toPos);

  const startAnchor = fromJBox
    ? fromJBox.outerAnchor
    : fromComp?.kind === 'busbar_pe'
      ? [wallX, 262, fromPos[2]]
      : startIsDin
        ? [wallX, fromDir[1] > 0 ? Math.max(fromPos[1] + 16, 254) : Math.min(fromPos[1] - 14, 134), fromPos[2]]
        : [wallX, fromPos[1], fromPos[2]];

  const endAnchor = toJBox
    ? toJBox.outerAnchor
    : toComp?.kind === 'busbar_pe'
      ? [wallX, 262, toPos[2]]
      : endIsDin
        ? [wallX, toDir[1] > 0 ? Math.max(toPos[1] + 16, 254) : Math.min(toPos[1] - 14, 134), toPos[2]]
        : [wallX, toPos[1], toPos[2]];

  const headPts = [];
  if (fromJBox) {
    headPts.push(...fromJBox.seq);
  } else if (fromComp?.kind === 'busbar_pe') {
    headPts.push(fromPos, [fromPos[0], 262, fromPos[2]], startAnchor);
  } else if (startIsDin) {
    const exitY = fromDir[1] > 0 ? Math.max(fromPos[1] + 16, 254) : Math.min(fromPos[1] - 14, 134);
    headPts.push(fromPos, [fromPos[0], exitY, fromPos[2]], startAnchor);
  } else {
    const wallTargetX = getWallPlaneX(role, laneOffsetMm);
    const pull = fromPos[1] < -140 && fromComp?.kind === 'motor_3p' ? 14 : EXIT_STUB_MM;
    const p1 = ctx?.fromTerm?.isRear
      ? [Math.max(BOARD_FRONT_X, wallTargetX), fromPos[1], fromPos[2]]
      : addAlong(fromPos, fromDir, pull);
    headPts.push(fromPos, p1);
    appendOrthoLeg(headPts, startAnchor);
  }

  const tailPts = [];
  if (toJBox) {
    tailPts.push(...toJBox.seq);
  } else if (toComp?.kind === 'busbar_pe') {
    tailPts.push(endAnchor, [toPos[0], 262, toPos[2]], toPos);
  } else if (endIsDin) {
    const enterY = toDir[1] > 0 ? Math.max(toPos[1] + 16, 254) : Math.min(toPos[1] - 14, 134);
    tailPts.push(endAnchor, [toPos[0], enterY, toPos[2]], toPos);
  } else {
    const wallTargetX = getWallPlaneX(role, laneOffsetMm);
    const pull = toPos[1] < -140 && toComp?.kind === 'motor_3p' ? 14 : APPROACH_STUB_MM;
    const pN1 = ctx?.toTerm?.isRear
      ? [Math.max(BOARD_FRONT_X, wallTargetX), toPos[1], toPos[2]]
      : addAlong(toPos, toDir, pull);
    tailPts.push(endAnchor);
    appendOrthoLeg(tailPts, pN1);
    tailPts.push(toPos);
  }

  // Orthogonal wall trunk between startAnchor and endAnchor at wallX with nested 90-degree corner ordering
  const trunk = [startAnchor];
  const minAncY = Math.min(startAnchor[1], endAnchor[1]);
  const maxAncY = Math.max(startAnchor[1], endAnchor[1]);
  const corridorBand =
    minAncY >= 50
      ? 'wall_high'
      : maxAncY <= -145
        ? 'wall_low'
        : minAncY >= -45 && maxAncY >= 95
          ? 'wall_high'
          : 'wall_mid';
  const baseCrossY = corridorBand === 'wall_high' ? 101 : corridorBand === 'wall_low' ? -232 : -112;
  const dirAB = Math.sign(endAnchor[2] - startAnchor[2]) || 1;
  const signA = Math.sign(startAnchor[1] - baseCrossY) || 1;
  const signB = Math.sign(endAnchor[1] - baseCrossY) || 1;
  const wallNestScore = signA * dirAB * startAnchor[2] + signB * (-dirAB) * endAnchor[2];

  const horizLane = alloc?.allocChannelLane
    ? alloc.allocChannelLane(corridorBand, startAnchor[2], endAnchor[2], role, LANE_PITCH, wallNestScore)
    : ((nextTrack('wall_trunk') % 2 === 0 ? 1 : -1) * Math.ceil(nextTrack('wall_trunk') / 2)) * LANE_PITCH;
  const crossY =
    corridorBand === 'wall_low'
      ? Math.max(-262, Math.min(-220, baseCrossY + horizLane))
      : corridorBand === 'wall_high'
        ? Math.max(74, Math.min(128, baseCrossY + horizLane))
        : Math.max(-136, Math.min(-88, baseCrossY + horizLane));

  const usesSideGrommet =
    (fromJBox && (fromJBox.grommetKey.startsWith('left_') || fromJBox.grommetKey.startsWith('right_'))) ||
    (toJBox && (toJBox.grommetKey.startsWith('left_') || toJBox.grommetKey.startsWith('right_')));
  const directSideRowLink = usesSideGrommet && Math.abs(startAnchor[1] - endAnchor[1]) <= 44;

  if (directSideRowLink) {
    if (fromJBox && (fromJBox.grommetKey.startsWith('left_') || fromJBox.grommetKey.startsWith('right_'))) {
      appendOrthoLeg(trunk, [wallX, startAnchor[1], endAnchor[2]]);
    } else {
      appendOrthoLeg(trunk, [wallX, endAnchor[1], startAnchor[2]]);
    }
    appendOrthoLeg(trunk, endAnchor);
  } else if (bendFlip) {
    appendOrthoLeg(trunk, [wallX, startAnchor[1], endAnchor[2]]);
    appendOrthoLeg(trunk, endAnchor);
  } else {
    appendOrthoLeg(trunk, [wallX, crossY, startAnchor[2]]);
    appendOrthoLeg(trunk, [wallX, crossY, endAnchor[2]]);
    appendOrthoLeg(trunk, endAnchor);
  }

  const cleanTrunk = obstacles ? avoidObstaclesOrtho(trunk, obstacles, ignoreIds, wirePad, 3, alloc, role) : trunk;
  return collapseCollinearWaypoints(dedupeWaypoints([...headPts, ...cleanTrunk, ...tailPts]));
}

function appendOrthoLeg(out, target, preferVerticalFirst = false) {
  const prev = out[out.length - 1];
  if (!prev) {
    out.push([...target]);
    return;
  }
  const dx = Math.abs(target[0] - prev[0]);
  const dy = Math.abs(target[1] - prev[1]);
  const dz = Math.abs(target[2] - prev[2]);
  if (dx < 0.5 && dy < 0.5 && dz < 0.5) return;

  // Step depth X cleanly onto target plane, then orthogonal Y/Z L-bend
  let curX = prev[0];
  if (dx >= 0.5) {
    curX = target[0];
    out.push([curX, prev[1], prev[2]]);
  }
  if (dy >= 0.5 && dz >= 0.5) {
    if (preferVerticalFirst) {
      out.push([curX, target[1], prev[2]]);
    } else {
      out.push([curX, prev[1], target[2]]);
    }
  }
  out.push([...target]);
}

export function getEndpointStubs(fromPos, fromDir, toPos, toDir, laneOffsetMm = 0, ctx = null) {
  const fromComp = ctx?.fromComp ?? null;
  const toComp = ctx?.toComp ?? null;
  const allComponents = ctx?.allComponents ?? [];
  const role = ctx?.role ?? 'L';
  const alloc = ctx?.trackAllocator ?? null;
  const wallX = getWallPlaneX(role, laneOffsetMm);

  const fromJBox = fromComp?.kind?.startsWith('jbox_')
    ? stepThroughJBoxGrommet([], fromPos, fromDir, fromComp, allComponents, toPos, true, role, laneOffsetMm, alloc, ctx?.fromGrommetKey ?? null, ctx?.fromGrommetSlot ?? null)
    : null;
  const toJBox = toComp?.kind?.startsWith('jbox_')
    ? stepThroughJBoxGrommet([], toPos, toDir, toComp, allComponents, fromPos, false, role, laneOffsetMm, alloc, ctx?.toGrommetKey ?? null, ctx?.toGrommetSlot ?? null)
    : null;
  if (ctx) {
    ctx.resolvedFromGrommetKey = fromJBox?.grommetKey ?? null;
    ctx.resolvedToGrommetKey = toJBox?.grommetKey ?? null;
  }

  const startSeq = fromJBox
    ? fromJBox.seq
    : [
        fromPos,
        ctx?.fromTerm?.isRear
          ? [wallX, fromPos[1], fromPos[2]]
          : addAlong(fromPos, fromDir, EXIT_STUB_MM)
      ];
  const endSeq = toJBox
    ? toJBox.seq
    : [
        ctx?.toTerm?.isRear
          ? [wallX, toPos[1], toPos[2]]
          : addAlong(toPos, toDir, APPROACH_STUB_MM),
        toPos
      ];
  return { startSeq, endSeq };
}

/**
 * Route a wire cleanly through user-chosen intermediate via points,
 * preserving orthogonal corners and dodging third-party component bodies.
 */
export function routeWireWithVias(fromPos, fromDir, toPos, toDir, customVias = [], laneOffsetMm = 0, bendFlip = false, ctx = null) {
  if (!Array.isArray(customVias) || customVias.length === 0) {
    return computeAutoWireWaypoints(fromPos, fromDir, toPos, toDir, laneOffsetMm, bendFlip, ctx);
  }
  const { startSeq, endSeq } = getEndpointStubs(fromPos, fromDir, toPos, toDir, laneOffsetMm, ctx);
  const midStart = startSeq[startSeq.length - 1];
  const midEnd = endSeq[0];
  const trunk = [midStart];
  for (let i = 0; i < customVias.length; i++) {
    appendOrthoLeg(trunk, customVias[i], bendFlip ? i % 2 === 0 : i % 2 === 1);
  }
  appendOrthoLeg(trunk, midEnd, Boolean(bendFlip));

  const ignoreIds = new Set([ctx?.fromComp?.id, ctx?.toComp?.id].filter(Boolean));
  const wirePad = (ctx?.wireRadius ?? 1.25) + 2.5;
  const cleanTrunk = ctx?.obstacles ? avoidObstaclesOrtho(trunk, ctx.obstacles, ignoreIds, wirePad, 3) : trunk;
  return collapseCollinearWaypoints(dedupeWaypoints([...startSeq.slice(0, -1), ...cleanTrunk, ...endSeq.slice(1)]));
}

/**
 * Fast orthogonal rubber-band preview builder while drawing a wire interactively.
 */
export function buildLiveWirePreviewPoints(fromPos, fromDir, customVias = [], targetPos = null, targetDir = null, laneOffsetMm = 0, ctx = null) {
  const fromTerm = ctx?.fromTerm ?? null;
  const fromComp = ctx?.fromComp ?? null;
  const toComp = ctx?.toComp ?? null;
  const allComponents = ctx?.allComponents ?? [];
  const role = ctx?.role ?? 'L';
  const wallX = getWallPlaneX(role, laneOffsetMm);

  const previewTarget = targetPos ?? customVias[0] ?? fromPos;
  const fromJBox = fromComp?.kind?.startsWith('jbox_')
    ? stepThroughJBoxGrommet([], fromPos, fromDir, fromComp, allComponents, previewTarget, true, role, laneOffsetMm, null, ctx?.fromGrommetKey ?? null)
    : null;

  const pts = fromJBox
    ? [...fromJBox.seq]
    : [
        fromPos,
        fromTerm?.isRear
          ? [wallX, fromPos[1], fromPos[2]]
          : addAlong(fromPos, fromDir, EXIT_STUB_MM + 2)
      ];

  for (let i = 0; i < customVias.length; i++) {
    appendOrthoLeg(pts, customVias[i], i % 2 === 1);
  }
  if (targetPos) {
    const toJBox = toComp?.kind?.startsWith('jbox_')
      ? stepThroughJBoxGrommet([], targetPos, targetDir ?? [0, 1, 0], toComp, allComponents, pts[pts.length - 1], false, role, laneOffsetMm, null, ctx?.toGrommetKey ?? null)
      : null;
    if (toJBox) {
      appendOrthoLeg(pts, toJBox.outerAnchor, true);
      pts.push(...toJBox.seq.slice(1));
    } else if (targetDir) {
      const endStub = ctx?.toTerm?.isRear
        ? [wallX, targetPos[1], targetPos[2]]
        : addAlong(targetPos, targetDir, APPROACH_STUB_MM + 2);
      appendOrthoLeg(pts, endStub, true);
      pts.push(targetPos);
    } else {
      appendOrthoLeg(pts, targetPos, true);
    }
  }
  return collapseCollinearWaypoints(dedupeWaypoints(pts));
}

/**
 * Slide a selected wire segment orthogonally (3D port of Classic Control hZ + HZ + aZ),
 * keeping endpoint locks intact and preserving 90-degree corners.
 */
export function slideWireSegmentOrtho(waypoints, rawSegIdx, deltaVec) {
  const cleanIn = stripHopOverArcs(waypoints);
  if (!Array.isArray(cleanIn) || cleanIn.length < 2) return waypoints;
  const pts = cleanIn.map((p) => [...p]);
  let segIdx = Math.max(0, Math.min(pts.length - 2, rawSegIdx));

  // Ensure endpoints remain pinned if dragging an end leg (Classic Control hZ pattern)
  if (segIdx === pts.length - 2) {
    pts.splice(pts.length - 1, 0, [...pts[pts.length - 1]]);
  }
  if (segIdx === 0) {
    pts.splice(1, 0, [...pts[0]]);
    segIdx = 1;
  }

  const a = pts[segIdx];
  const b = pts[segIdx + 1];
  const adx = Math.abs(b[0] - a[0]);
  const ady = Math.abs(b[1] - a[1]);
  const adz = Math.abs(b[2] - a[2]);

  const clampPt = (p) => [
    Math.max(-52, Math.min(72, Math.round(p[0] * 2) / 2)),
    Math.max(-285, Math.min(345, Math.round(p[1] * 2) / 2)),
    Math.max(-240, Math.min(240, Math.round(p[2] * 2) / 2))
  ];

  // Move perpendicular to dominant axis of the dragged segment
  let shiftX = 0;
  let shiftY = 0;
  let shiftZ = 0;
  if (adz >= ady && adz >= adx) {
    // Segment runs horizontally in Z -> slide in Y and optional X depth
    shiftY = deltaVec[1] || 0;
    shiftX = deltaVec[0] || 0;
  } else if (ady >= adz && ady >= adx) {
    // Segment runs vertically in Y -> slide in Z and optional X depth
    shiftZ = deltaVec[2] || 0;
    shiftX = deltaVec[0] || 0;
  } else {
    // Depth segment -> slide in Y / Z
    shiftY = deltaVec[1] || 0;
    shiftZ = deltaVec[2] || 0;
  }

  const nextA = clampPt([a[0] + shiftX, a[1] + shiftY, a[2] + shiftZ]);
  const nextB = clampPt([b[0] + shiftX, b[1] + shiftY, b[2] + shiftZ]);
  pts[segIdx] = nextA;
  pts[segIdx + 1] = nextB;

  const first = [...pts[0]];
  const last = [...pts[pts.length - 1]];
  const cleaned = collapseCollinearWaypoints(pts);
  if (cleaned.length >= 2) {
    cleaned[0] = first;
    cleaned[cleaned.length - 1] = last;
  }
  return cleaned;
}

/**
 * Split a segment to create an adjustable jog/detour (3D port of Classic Control dZ).
 */
export function splitWireSegmentForBend(waypoints, targetSegIdx = -1, splitPt = null) {
  const cleanIn = stripHopOverArcs(waypoints);
  if (!Array.isArray(cleanIn) || cleanIn.length < 2) return waypoints;
  const pts = cleanIn.map((p) => [...p]);
  let idx = targetSegIdx;
  if (idx < 0 || idx >= pts.length - 1) {
    let bestLen = -1;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]);
      const bonus = i > 0 && i < pts.length - 2 ? 18 : 0;
      if (len + bonus > bestLen) {
        bestLen = len + bonus;
        idx = i;
      }
    }
  }
  if (idx < 0) return pts;
  const a = pts[idx];
  const b = pts[idx + 1];
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const vz = b[2] - a[2];
  const len = Math.hypot(vx, vy, vz);
  if (len < 16) return pts;

  let tMid = 0.5;
  if (splitPt) {
    const proj = ((splitPt[0] - a[0]) * vx + (splitPt[1] - a[1]) * vy + (splitPt[2] - a[2]) * vz) / (len * len);
    tMid = Math.max(0.28, Math.min(0.72, proj));
  }
  const halfSpan = Math.min(0.22, Math.max(0.08, 12 / len));
  const t1 = Math.max(0.15, tMid - halfSpan);
  const t2 = Math.min(0.85, tMid + halfSpan);
  const p1 = [a[0] + vx * t1, a[1] + vy * t1, a[2] + vz * t1];
  const p2 = [a[0] + vx * t2, a[1] + vy * t2, a[2] + vz * t2];

  // Create a clean 10mm offset bridge so the split leg is immediately visible & draggable
  const ady = Math.abs(vy);
  const adz = Math.abs(vz);
  const jog = adz >= ady ? [0, 10, 0] : [0, 0, 10];
  const j1 = [p1[0] + jog[0], p1[1] + jog[1], p1[2] + jog[2]];
  const j2 = [p2[0] + jog[0], p2[1] + jog[1], p2[2] + jog[2]];
  pts.splice(idx + 1, 0, p1, j1, j2, p2);
  return dedupeWaypoints(pts);
}

function collapseCollinearWaypoints(points) {
  const deduped = dedupeWaypoints(points);
  if (deduped.length <= 2) return deduped;
  const out = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const p = out[out.length - 1];
    const c = deduped[i];
    const n = deduped[i + 1];
    const sameYZ = Math.abs(p[1] - c[1]) < 0.8 && Math.abs(c[1] - n[1]) < 0.8 && Math.abs(p[2] - c[2]) < 0.8 && Math.abs(c[2] - n[2]) < 0.8;
    const sameXZ = Math.abs(p[0] - c[0]) < 0.8 && Math.abs(c[0] - n[0]) < 0.8 && Math.abs(p[2] - c[2]) < 0.8 && Math.abs(c[2] - n[2]) < 0.8;
    const sameXY = Math.abs(p[0] - c[0]) < 0.8 && Math.abs(c[0] - n[0]) < 0.8 && Math.abs(p[1] - c[1]) < 0.8 && Math.abs(c[1] - n[1]) < 0.8;
    if (sameYZ || sameXZ || sameXY) continue;
    out.push(c);
  }
  out.push(deduped[deduped.length - 1]);
  return out;
}

export function routeAllWorkshopWires(wires, components, terminalsById, getTerminalWorldPos) {
  const obstacles = buildComponentAABBs(components);
  const alloc = createRoutingAllocator();

  const sortedWires = [...wires].sort((a, b) => {
    const tA = terminalsById.get(a.fromTerminalId);
    const tB = terminalsById.get(b.fromTerminalId);
    const pA = ROLE_PRIORITY[a.role || tA?.roleHint || 'L'] ?? 2;
    const pB = ROLE_PRIORITY[b.role || tB?.roleHint || 'L'] ?? 2;
    if (pA !== pB) return pA - pB;
    const posA = tA ? getTerminalWorldPos(tA) : [0, 0, 0];
    const posB = tB ? getTerminalWorldPos(tB) : [0, 0, 0];
    return posB[2] - posA[2];
  });

  // Pass 1a: Assign partner components monotonically across same-side JBox grommets
  // so multi-wire bundles to the same device stay together while adjacent devices spread cleanly across grommets.
  const partnerGroupsByJBoxSide = new Map(); // key: `${jboxId}__${side}` -> Map(partnerCompId -> { center, count })
  const partnerAssignedGrommet = new Map();  // key: `${jboxId}__${side}__${partnerCompId}` -> grommetKey

  const registerJBoxPartner = (jboxComp, partnerComp, fallbackPos, explicitKey) => {
    if (explicitKey || !jboxComp || !partnerComp) return;
    const partnerCenter = getComponentWorldPos(partnerComp, components) ?? fallbackPos;
    const probeGp = selectJBoxGrommet(jboxComp, components, partnerCenter, null);
    if (!probeGp) return;
    const gsKey = `${jboxComp.id}__${probeGp.side}`;
    if (!partnerGroupsByJBoxSide.has(gsKey)) {
      partnerGroupsByJBoxSide.set(gsKey, { jboxComp, side: probeGp.side, partners: new Map() });
    }
    const group = partnerGroupsByJBoxSide.get(gsKey);
    if (!group.partners.has(partnerComp.id)) {
      group.partners.set(partnerComp.id, { compId: partnerComp.id, center: partnerCenter, count: 0 });
    }
    group.partners.get(partnerComp.id).count += 1;
  };

  for (const w of sortedWires) {
    if (Array.isArray(w.manualWaypoints) && w.manualWaypoints.length >= 2) continue;
    const tFrom = terminalsById.get(w.fromTerminalId);
    const tTo = terminalsById.get(w.toTerminalId);
    if (!tFrom || !tTo) continue;
    const fromComp = components.find((c) => c.id === tFrom.componentId) ?? null;
    const toComp = components.find((c) => c.id === tTo.componentId) ?? null;
    if (fromComp?.kind?.startsWith('jbox_') && fromComp.id === toComp?.id) continue;
    const pFrom = getTerminalWorldPos(tFrom);
    const pTo = getTerminalWorldPos(tTo);
    if (fromComp?.kind?.startsWith('jbox_')) registerJBoxPartner(fromComp, toComp, pTo, w.fromGrommetKey);
    if (toComp?.kind?.startsWith('jbox_')) registerJBoxPartner(toComp, fromComp, pFrom, w.toGrommetKey);
  }

  for (const { jboxComp, side, partners } of partnerGroupsByJBoxSide.values()) {
    const allEdges = getJBoxEdgePoints(jboxComp, components).filter((p) => p.side === side);
    const activated = Array.isArray(jboxComp?.activatedGrommets) ? jboxComp.activatedGrommets : [];
    const activeEdges = activated.length > 0 ? allEdges.filter((p) => activated.includes(p.grommetKey)) : [];
    const sideGrommets = (activeEdges.length > 0 ? activeEdges : allEdges).slice();
    if (sideGrommets.length === 0) continue;

    const axisIdx = side === 'top' || side === 'bot' ? 2 : 1;
    sideGrommets.sort((a, b) => b.sleeveTip[axisIdx] - a.sleeveTip[axisIdx]);
    const sortedPartners = [...partners.values()].sort((a, b) => b.center[axisIdx] - a.center[axisIdx]);

    const K = sortedPartners.length;
    const M = sideGrommets.length;
    if (M === 1) {
      for (const p of sortedPartners) {
        partnerAssignedGrommet.set(`${jboxComp.id}__${side}__${p.compId}`, sideGrommets[0].grommetKey);
      }
      continue;
    }

    const strictlyDistinct = K <= M;
    const dp = Array.from({ length: K }, () => Array(M).fill(Infinity));
    const prevChoice = Array.from({ length: K }, () => Array(M).fill(-1));

    for (let m = 0; m < M; m++) {
      dp[0][m] = Math.hypot(
        sideGrommets[m].sleeveTip[1] - sortedPartners[0].center[1],
        sideGrommets[m].sleeveTip[2] - sortedPartners[0].center[2]
      );
    }
    for (let k = 1; k < K; k++) {
      for (let m = 0; m < M; m++) {
        const baseCost = Math.hypot(
          sideGrommets[m].sleeveTip[1] - sortedPartners[k].center[1],
          sideGrommets[m].sleeveTip[2] - sortedPartners[k].center[2]
        );
        const maxPrevM = strictlyDistinct ? m - 1 : m;
        for (let pm = 0; pm <= maxPrevM; pm++) {
          if (!Number.isFinite(dp[k - 1][pm])) continue;
          const sharePenalty = pm === m ? 34 : 0;
          const cand = dp[k - 1][pm] + baseCost + sharePenalty;
          if (cand < dp[k][m]) {
            dp[k][m] = cand;
            prevChoice[k][m] = pm;
          }
        }
      }
    }

    let bestLastM = 0;
    for (let m = 1; m < M; m++) {
      if (dp[K - 1][m] < dp[K - 1][bestLastM]) bestLastM = m;
    }
    const chosen = Array(K).fill(0);
    chosen[K - 1] = bestLastM;
    for (let k = K - 1; k >= 1; k--) {
      chosen[k - 1] = Math.max(0, prevChoice[k][chosen[k]]);
    }
    for (let k = 0; k < K; k++) {
      partnerAssignedGrommet.set(
        `${jboxComp.id}__${side}__${sortedPartners[k].compId}`,
        sideGrommets[chosen[k]].grommetKey
      );
    }
  }

  const resolvePlannedGrommetKey = (jboxComp, partnerComp, targetPos, explicitKey) => {
    if (explicitKey) return explicitKey;
    if (jboxComp && partnerComp) {
      const partnerCenter = getComponentWorldPos(partnerComp, components) ?? targetPos;
      const probeGp = selectJBoxGrommet(jboxComp, components, partnerCenter, null);
      if (probeGp) {
        const assigned = partnerAssignedGrommet.get(`${jboxComp.id}__${probeGp.side}__${partnerComp.id}`);
        if (assigned) return assigned;
      }
    }
    return selectJBoxGrommet(jboxComp, components, targetPos, null)?.grommetKey ?? null;
  };

  // Pass 1b: Pre-assign wide parallel slots inside every JBox grommet sorted by destination direction
  const grommetBuckets = new Map();
  const slotAssignment = new Map(); // key: `${wire.id}__from` or `${wire.id}__to`
  const plannedGrommetKeys = new Map(); // key: `${wire.id}__from` or `${wire.id}__to`

  for (const w of sortedWires) {
    if (Array.isArray(w.manualWaypoints) && w.manualWaypoints.length >= 2) continue;
    const tFrom = terminalsById.get(w.fromTerminalId);
    const tTo = terminalsById.get(w.toTerminalId);
    if (!tFrom || !tTo) continue;
    const fromComp = components.find((c) => c.id === tFrom.componentId) ?? null;
    const toComp = components.find((c) => c.id === tTo.componentId) ?? null;
    if (fromComp?.kind?.startsWith('jbox_') && fromComp.id === toComp?.id) continue;

    const pFrom = getTerminalWorldPos(tFrom);
    const pTo = getTerminalWorldPos(tTo);

    if (fromComp?.kind?.startsWith('jbox_')) {
      const gKey = resolvePlannedGrommetKey(fromComp, toComp, pTo, w.fromGrommetKey ?? null);
      const gp = selectJBoxGrommet(fromComp, components, pTo, gKey);
      if (gp) {
        plannedGrommetKeys.set(`${w.id}__from`, gp.grommetKey);
        const bKey = `${fromComp.id}__${gp.grommetKey}`;
        if (!grommetBuckets.has(bKey)) grommetBuckets.set(bKey, { gp, items: [] });
        grommetBuckets.get(bKey).items.push({
          assignKey: `${w.id}__from`,
          wagoPos: pFrom,
          destPos: pTo
        });
      }
    }
    if (toComp?.kind?.startsWith('jbox_')) {
      const gKey = resolvePlannedGrommetKey(toComp, fromComp, pFrom, w.toGrommetKey ?? null);
      const gp = selectJBoxGrommet(toComp, components, pFrom, gKey);
      if (gp) {
        plannedGrommetKeys.set(`${w.id}__to`, gp.grommetKey);
        const bKey = `${toComp.id}__${gp.grommetKey}`;
        if (!grommetBuckets.has(bKey)) grommetBuckets.set(bKey, { gp, items: [] });
        grommetBuckets.get(bKey).items.push({
          assignKey: `${w.id}__to`,
          wagoPos: pTo,
          destPos: pFrom
        });
      }
    }
  }

  for (const { gp, items } of grommetBuckets.values()) {
    const isTopBot = gp.dir[1] !== 0;
    items.sort((a, b) => {
      if (isTopBot) {
        const dz = b.destPos[2] - a.destPos[2];
        if (Math.abs(dz) > 2.5) return dz;
        const dw = b.wagoPos[2] - a.wagoPos[2];
        if (Math.abs(dw) > 1.0) return dw;
        return b.destPos[1] - a.destPos[1];
      }
      const dy = b.destPos[1] - a.destPos[1];
      if (Math.abs(dy) > 2.5) return dy;
      return b.wagoPos[1] - a.wagoPos[1];
    });
    const slots = computeWideGrommetSlots(items.length, gp.widthMm ?? 28);
    items.forEach((it, idx) => {
      slotAssignment.set(it.assignKey, {
        offsetMm: slots[idx],
        shelfDepthMm: null,
        slotIdx: idx,
        bucketKey: gp.grommetKey
      });
    });
  }

  // Pass 1c: Allocate spacious, strictly non-overlapping internal horizontal shelves per JBox side (top / bot / left / right)
  const sideShelfItems = new Map(); // key: `${jboxId}__${side}` -> array
  for (const w of sortedWires) {
    if (Array.isArray(w.manualWaypoints) && w.manualWaypoints.length >= 2) continue;
    const tFrom = terminalsById.get(w.fromTerminalId);
    const tTo = terminalsById.get(w.toTerminalId);
    if (!tFrom || !tTo) continue;
    const fromComp = components.find((c) => c.id === tFrom.componentId) ?? null;
    const toComp = components.find((c) => c.id === tTo.componentId) ?? null;
    if (fromComp?.kind?.startsWith('jbox_') && fromComp.id === toComp?.id) continue;

    const addShelfItem = (jboxComp, term, assignKey, partnerPos) => {
      const gKey = plannedGrommetKeys.get(assignKey);
      const slotInfo = slotAssignment.get(assignKey);
      if (!gKey || !slotInfo) return;
      const gp = selectJBoxGrommet(jboxComp, components, partnerPos, gKey);
      if (!gp) return;
      const pWago = getTerminalWorldPos(term);
      const isTopBot = gp.dir[1] !== 0;
      const mouthCoord = isTopBot
        ? pWago[2] + (term.exitDir?.[2] ?? 0) * 7.0
        : pWago[1] + (term.exitDir?.[1] ?? 0) * 7.0;
      const rimCoord = (isTopBot ? gp.rimPos[2] : gp.rimPos[1]) + slotInfo.offsetMm;
      if (Math.abs(mouthCoord - rimCoord) <= 3.5) return; // straight drop needs no horizontal shelf

      const sKey = `${jboxComp.id}__${gp.side}`;
      if (!sideShelfItems.has(sKey)) {
        sideShelfItems.set(sKey, { jboxComp, side: gp.side, isTopBot, gp, items: [] });
      }
      const mouthOrtho = isTopBot
        ? pWago[1] + (term.exitDir?.[1] ?? 0) * 7.0
        : pWago[2] + (term.exitDir?.[2] ?? 0) * 7.0;
      const rimOrtho = isTopBot ? gp.rimPos[1] : gp.rimPos[2];
      sideShelfItems.get(sKey).items.push({
        assignKey,
        role: w.role || 'L',
        minCross: Math.min(mouthCoord, rimCoord),
        maxCross: Math.max(mouthCoord, rimCoord),
        mouthCoord,
        rimCoord,
        mouthOrtho,
        rimOrtho
      });
    };

    if (fromComp?.kind?.startsWith('jbox_')) {
      addShelfItem(fromComp, tFrom, `${w.id}__from`, getTerminalWorldPos(tTo));
    }
    if (toComp?.kind?.startsWith('jbox_')) {
      addShelfItem(toComp, tTo, `${w.id}__to`, getTerminalWorldPos(tFrom));
    }
  }

  for (const { jboxComp, side, isTopBot, gp, items } of sideShelfItems.values()) {
    if (items.length === 0) continue;
    const spec = getJBoxSpec(jboxComp.kind);
    const minDepth = jboxComp.kind === 'jbox_small' ? 11.0 : 13.0;
    const maxDepth = !isTopBot
      ? Math.max(minDepth + 12, spec.w * 0.36)
      : side === 'top'
        ? (jboxComp.kind === 'jbox_small' ? 21.0 : 28.0)
        : (jboxComp.kind === 'jbox_small' ? 30.0 : 46.0);

    // Order spans cleanly so inner turns sit closer to the rim wall and longer outer passes sit deeper inside the cavity
    items.sort((a, b) => (a.maxCross - a.minCross) - (b.maxCross - b.minCross) || Math.abs(b.rimCoord) - Math.abs(a.rimCoord));

    const midShelfCoord = (gp.rimPos[isTopBot ? 1 : 2] - gp.dir[isTopBot ? 1 : 2] * ((minDepth + maxDepth) * 0.5));
    const shelfOcc = [];
    for (const it of items) {
      const dirAB = Math.sign(it.rimCoord - it.mouthCoord) || 1;
      const signA = Math.sign(it.mouthOrtho - midShelfCoord) || 1;
      const signB = Math.sign(it.rimOrtho - midShelfCoord) || 1;
      const nestSign = (isTopBot ? gp.dir[1] < 0 : gp.dir[2] < 0) ? 1 : -1;
      const rawScore = signA * dirAB * it.mouthCoord + signB * (-dirAB) * it.rimCoord;
      const laneOff = allocateChannelLane(it.minCross, it.maxCross, it.role, shelfOcc, 1.0, rawScore * nestSign);
      it.rawLane = laneOff;
    }

    const minLane = Math.min(...items.map((it) => it.rawLane));
    const maxLane = Math.max(...items.map((it) => it.rawLane));
    const laneSpan = Math.max(0, maxLane - minLane);
    const desiredPitch = jboxComp.kind === 'jbox_small' ? 6.8 : 8.2;
    const actualPitch = laneSpan > 0 ? Math.min(desiredPitch, (maxDepth - minDepth) / laneSpan) : desiredPitch;
    for (const it of items) {
      const slot = slotAssignment.get(it.assignKey);
      if (slot) {
        slot.shelfDepthMm = minDepth + (it.rawLane - minLane) * actualPitch;
      }
    }
  }

  // Sort wires sharing the same grommet in strict monotonic slot order so nested 90-degree turns never cross
  const pass2Wires = [...sortedWires].sort((a, b) => {
    const sa = slotAssignment.get(`${a.id}__from`) ?? slotAssignment.get(`${a.id}__to`) ?? null;
    const sb = slotAssignment.get(`${b.id}__from`) ?? slotAssignment.get(`${b.id}__to`) ?? null;
    if (sa && sb && sa.bucketKey === sb.bucketKey) {
      return sa.slotIdx - sb.slotIdx;
    }
    return 0;
  });

  // Pass 2: Compute orthogonal paths with nested 90-degree corners
  for (const w of pass2Wires) {
    const tFrom = terminalsById.get(w.fromTerminalId);
    const tTo = terminalsById.get(w.toTerminalId);
    if (!tFrom || !tTo) continue;

    const pFrom = getTerminalWorldPos(tFrom);
    const pTo = getTerminalWorldPos(tTo);

    if (Array.isArray(w.manualWaypoints) && w.manualWaypoints.length >= 2) {
      const updated = stripHopOverArcs(w.manualWaypoints).map((p) => [...p]);
      updated[0] = pFrom;
      updated[updated.length - 1] = pTo;
      w.waypoints = dedupeWaypoints(updated);
      continue;
    }

    const fromComp = components.find((c) => c.id === tFrom.componentId) ?? null;
    const toComp = components.find((c) => c.id === tTo.componentId) ?? null;
    const wireRadius = w.diameterMm2 >= 10 ? 1.85 : w.diameterMm2 >= 6 ? 1.6 : w.diameterMm2 >= 2.5 ? 1.35 : 1.15;
    const ctx = {
      role: w.role,
      color: w.color,
      fromTerm: tFrom,
      toTerm: tTo,
      fromComp,
      toComp,
      fromGrommetKey: w.fromGrommetKey ?? plannedGrommetKeys.get(`${w.id}__from`) ?? null,
      toGrommetKey: w.toGrommetKey ?? plannedGrommetKeys.get(`${w.id}__to`) ?? null,
      fromGrommetSlot: slotAssignment.get(`${w.id}__from`) ?? null,
      toGrommetSlot: slotAssignment.get(`${w.id}__to`) ?? null,
      allComponents: components,
      trackAllocator: alloc,
      obstacles,
      wireRadius
    };

    w.waypoints = Array.isArray(w.customVias) && w.customVias.length > 0
      ? routeWireWithVias(pFrom, tFrom.exitDir, pTo, tTo.exitDir, w.customVias, w.laneOffsetMm, w.bendFlip, ctx)
      : computeAutoWireWaypoints(pFrom, tFrom.exitDir, pTo, tTo.exitDir, w.laneOffsetMm, w.bendFlip, ctx);
    w.orthoWaypoints = w.waypoints.map((p) => [...p]);
    w.resolvedFromGrommetKey = ctx.resolvedFromGrommetKey ?? w.fromGrommetKey ?? null;
    w.resolvedToGrommetKey = ctx.resolvedToGrommetKey ?? w.toGrommetKey ?? null;
  }

  // Pass 3: Inject crisp 3D semicircular hop-over bridges at every remaining wire crossing
  injectSemicircularHopOvers(sortedWires);
}

function dedupeWaypoints(points) {
  const deduped = [];
  for (const pt of points) {
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2]) > 0.5) {
      deduped.push(pt);
    }
  }
  return deduped;
}
