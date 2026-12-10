/**
 * Parametric Board Layout Profile & Dynamic Supply / Zone Geometry Helpers
 *
 * Replaces scattered magic Y/Z/X coordinates, drag bounds, corridor bands,
 * supply header specs, and camera zoom boxes with a single derived profile.
 */

export function createBoardLayoutProfile({
  boardWidthMm = 460,
  boardHeightMm = 680,
  boardThicknessMm = 4,
  boardCenterY = 42,
  boardCenterZ = -10,
  boardBackX = -42.5,
  dinSlotPitchMm = 18,
  fieldSlotPitchMm = 88,
  dinRailX = 43,
  earthRailX = -16,
  earthRailY = 285,
  dinRailY = 198,
  fieldRail1Y = -8,
  fieldRail2Y = -174,
  fieldCenterZ = -8
} = {}) {
  const halfW = boardWidthMm * 0.5;
  const halfH = boardHeightMm * 0.5;
  const minY = boardCenterY - halfH; // -298
  const maxY = boardCenterY + halfH; // +382
  const minZ = boardCenterZ - halfW; // -240
  const maxZ = boardCenterZ + halfW; // +220

  const driviaHeightMm = 250;
  const driviaCenterY = dinRailY - 126.9; // 71.1 when dinRailY=198
  const driviaBottomY = dinRailY - 103;   // ~95 bottom of upper cabinet

  // Derive horizontal wall routing corridors cleanly from rail elevations
  const wallHighMidY = Math.round((driviaBottomY + fieldRail1Y + 56) * 0.5 + 32); // 101
  const wallMidMidY = Math.round((fieldRail1Y - 56 + fieldRail2Y + 36) * 0.5 - 12); // -112
  const wallLowMidY = Math.round(fieldRail2Y - 58); // -232

  return Object.freeze({
    board: Object.freeze({
      widthMm: boardWidthMm,
      heightMm: boardHeightMm,
      thicknessMm: boardThicknessMm,
      trimWidthMm: boardWidthMm + 12,
      trimHeightMm: boardHeightMm + 12,
      trimThicknessMm: 3,
      backX: boardBackX,
      trimX: boardBackX - 2,
      frontSurfaceX: -24.0,
      wallPlaneX: -11.5,
      centerY: boardCenterY,
      centerZ: boardCenterZ,
      rigCenter: Object.freeze([0, boardCenterY, boardCenterZ]),
      rigRootOffset: Object.freeze([0, -boardCenterY, -boardCenterZ]),
      minY,
      maxY,
      minZ,
      maxZ,
      scrollClampY: Object.freeze([-260, 260])
    }),
    handles: Object.freeze({
      x: boardBackX,
      guideRadius: Math.hypot(halfH - 18, halfW - 16),
      guidePos: Object.freeze([boardBackX + 5, boardCenterY, boardCenterZ]),
      corners: Object.freeze([
        { id: 'rot_tl', y: maxY - 18, z: maxZ - 16 },
        { id: 'rot_tr', y: maxY - 18, z: minZ + 16 },
        { id: 'rot_bl', y: minY + 18, z: maxZ - 16 },
        { id: 'rot_br', y: minY + 18, z: minZ + 16 }
      ]),
      scrolls: Object.freeze([
        { id: 'scroll_left', z: maxZ + 9 },
        { id: 'scroll_right', z: minZ - 9 }
      ])
    }),
    rails: Object.freeze({
      dinRailX,
      dinRailY,
      dinSlotPitchMm,
      earthRailX,
      earthRailY,
      earthZPositions: Object.freeze([50, fieldCenterZ, -66]),
      fieldCenterZ,
      fieldSlotPitchMm,
      fieldRail1Y,
      fieldRail2Y,
      battenLengthMm: boardWidthMm - 55,
      battenX: -35,
      battenSlotX: -29.2,
      battenBoltX: -28.4,
      driviaCenterY,
      driviaDoorPivot: Object.freeze([101.7, 251.9, 0]),
      dinZoneThresholdY: driviaBottomY,
      dinTopBotSplitY: dinRailY - 10,
      dinDefaultBotClearY: dinRailY - 60,
      dinTopHorizY: dinRailY + 58,
      dinBotHorizY: dinRailY - 62,
      dinAuxTopY: dinRailY + 50,
      dinAuxBotY: dinRailY - 50,
      dinExitTopFloorY: dinRailY + 56,
      dinExitBotCeilY: dinRailY - 64,
      busbarAnchorY: earthRailY - 23
    }),
    corridors: Object.freeze({
      wallHighEnterMinY: fieldRail1Y + 58,
      wallLowEnterMaxY: fieldRail2Y + 29,
      wallHighCrossSpanMinY: fieldRail1Y - 37,
      wallHighCrossSpanMaxY: driviaBottomY,
      wallHigh: Object.freeze({ baseY: wallHighMidY, minY: wallHighMidY - 27, maxY: wallHighMidY + 27 }),
      wallMid: Object.freeze({ baseY: wallMidMidY, minY: wallMidMidY - 24, maxY: wallMidMidY + 24 }),
      wallLow: Object.freeze({ baseY: wallLowMidY, minY: wallLowMidY - 30, maxY: wallLowMidY + 12 })
    }),
    dragBounds: Object.freeze({
      minX: -52,
      maxX: 72,
      minY: minY + 26,
      maxY: maxY - 46,
      minZ: minZ + 16,
      maxZ: maxZ - 16,
      slideMinY: minY + 13,
      slideMaxY: maxY - 37,
      slideMinZ: minZ,
      slideMaxZ: maxZ + 20,
      frontPlaneYThreshold: dinRailY - 63,
      frontPlaneDinX: 24,
      frontPlaneWallX: -12,
      rearPlaneX: -48
    }),
    hopOvers: Object.freeze({
      desiredRadiusMm: 5.0,
      minClearEndMm: 2.2,
      depthProximityMm: 9.5,
      liftClearanceX: 6.8,
      schematicBowMm: 3.8,
      arcSegments: 8
    })
  });
}

export const BOARD_LAYOUT = createBoardLayoutProfile();

/**
 * Solid AABBs of fixed Drivia CAD panel outer side walls and protruding corner mounting lugs
 * in rigRoot coordinates (drivia_box.glb scaled (1, 1, 1.24) at [X=-38.7, Y=driviaCenterY, Z=centerZ]).
 * Keeps all 13 DIN slots (Z in [-107, +107]) unobstructed while strictly blocking side walls & top/bottom lugs.
 */
export function getDriviaStaticAABBs(layout = BOARD_LAYOUT) {
  const topY = layout.rails.driviaCenterY + 252.9; // ~324
  const botY = layout.rails.driviaCenterY + 0.9;   // ~72
  const zC = layout.board.centerZ;                 // -10
  return [
    Object.freeze({
      id: 'drivia_lug_top_left',
      label: 'أذن التثبيت العلوية اليسرى للوحة التوزيع',
      minX: -40.5,
      maxX: 44.2,
      minY: topY - 56,
      maxY: topY,
      minZ: zC + 122, // +112
      maxZ: zC + 158  // +148
    }),
    Object.freeze({
      id: 'drivia_lug_bot_left',
      label: 'أذن التثبيت السفلية اليسرى للوحة التوزيع',
      minX: -40.5,
      maxX: 44.2,
      minY: botY,
      maxY: botY + 50,
      minZ: zC + 122,
      maxZ: zC + 158
    }),
    Object.freeze({
      id: 'drivia_wall_left',
      label: 'الجدار الجانبي الأيسر للوحة التوزيع',
      minX: -40.5,
      maxX: 44.2,
      minY: botY,
      maxY: topY,
      minZ: zC + 142, // +132
      maxZ: zC + 158  // +148
    }),
    Object.freeze({
      id: 'drivia_lug_top_right',
      label: 'أذن التثبيت العلوية اليمنى للوحة التوزيع',
      minX: -40.5,
      maxX: 44.2,
      minY: topY - 56,
      maxY: topY,
      minZ: zC - 154, // -164
      maxZ: zC - 118  // -128
    }),
    Object.freeze({
      id: 'drivia_lug_bot_right',
      label: 'أذن التثبيت السفلية اليمنى للوحة التوزيع',
      minX: -40.5,
      maxX: 44.2,
      minY: botY,
      maxY: botY + 50,
      minZ: zC - 154,
      maxZ: zC - 118
    }),
    Object.freeze({
      id: 'drivia_wall_right',
      label: 'الجدار الجانبي الأيمن للوحة التوزيع',
      minX: -40.5,
      maxX: 44.2,
      minY: botY,
      maxY: topY,
      minZ: zC - 154, // -164
      maxZ: zC - 138  // -148
    })
  ];
}

/**
 * Declarative Mains Supply Header & Incoming Feed Spec for 230V 1~ and 400V 3~ modes.
 * Centered cleanly in the open central cutout Z in [-18, +68], clear of Drivia side wings (|Z|>=85).
 */
export function getMainsSupplySpec(supplyMode = 'single_230v', layout = BOARD_LAYOUT) {
  const is3P = supplyMode === 'three_400v';
  const blockPos = [18, layout.rails.earthRailY + 49, is3P ? 26 : 44];
  const blockWidthZ = is3P ? 116 : 88;
  const entryY = blockPos[1] - 15;

  const feeds = is3P
    ? [
        { key: 'N', sourceTermId: 'mains__N', portKey: 'N_IN', labelAr: 'المحايد الرئيسي N', color: 'BLUE', role: 'N', hex: 0x2563eb, dz: 38, dx: 10, bendY: layout.rails.dinRailY + 76 },
        { key: 'L1', sourceTermId: 'mains__L1', portKey: 'L1_IN', labelAr: 'الطور الرئيسي L1', color: 'RED', role: 'L', hex: 0xdc2626, dz: 18, dx: 10, bendY: layout.rails.dinRailY + 69 },
        { key: 'L2', sourceTermId: 'mains__L2', portKey: 'L2_IN', labelAr: 'الطور الرئيسي L2', color: 'BROWN', role: 'L', hex: 0x78350f, dz: 0, dx: 10, bendY: layout.rails.dinRailY + 62 },
        { key: 'L3', sourceTermId: 'mains__L3', portKey: 'L3_IN', labelAr: 'الطور الرئيسي L3', color: 'BLACK', role: 'L', hex: 0x1e293b, dz: -18, dx: 10, bendY: layout.rails.dinRailY + 55 },
        { key: 'PE', sourceTermId: 'mains__PE', portKey: 'PE_1', labelAr: 'الأرضي الرئيسي PE', isEarth: true, color: 'GREEN_YELLOW', role: 'PE', hex: 0x16a34a, dz: -38, dx: -10, bendY: layout.rails.dinRailY + 66 }
      ]
    : [
        { key: 'N', sourceTermId: 'mains__N', portKey: 'N_IN', labelAr: 'المحايد الرئيسي N', color: 'BLUE', role: 'N', hex: 0x2563eb, dz: 22, dx: 10, bendY: layout.rails.dinRailY + 70 },
        { key: 'L', sourceTermId: 'mains__L', portKey: 'L_IN', labelAr: 'الطور الرئيسي L', color: 'RED', role: 'L', hex: 0xdc2626, dz: 2, dx: 10, bendY: layout.rails.dinRailY + 63 },
        { key: 'PE', sourceTermId: 'mains__PE', portKey: 'PE_1', labelAr: 'الأرضي الرئيسي PE', isEarth: true, color: 'GREEN_YELLOW', role: 'PE', hex: 0x16a34a, dz: -22, dx: -10, bendY: layout.rails.dinRailY + 66 }
      ];

  return {
    supplyMode,
    is3P,
    titleAr: is3P ? '⚡ مصدر التغذية 400V 3~' : '⚡ مصدر التغذية 230V~',
    subtitleAr: is3P ? 'N • L1 • L2 • L3 • PE' : 'N (أزرق) • L (أحمر) • PE',
    blockPos,
    blockSize: [34, 26, blockWidthZ],
    entryY,
    feeds
  };
}

/**
 * Computes a clean framing target & dimensions dynamically from live mounted components' bounding box.
 */
export function computeZoneFocusBox(zone, components, getWorldPos, getSpec, isMobileLand = false, layout = BOARD_LAYOUT) {
  const hasExternalMotor = (components || []).some(
    (c) => getSpec(c?.kind)?.mountZone === 'motor_external' || c?.mountZone === 'motor_external'
  );
  if (zone === 'all') {
    return {
      target: [0, isMobileLand ? -20 : hasExternalMotor ? 4 : layout.board.centerY, layout.board.centerZ],
      needH: hasExternalMotor ? 830 : layout.board.heightMm - 15,
      needW: layout.board.widthMm + (hasExternalMotor ? 80 : 10)
    };
  }

  const isDinZone = zone === 'din';
  const filtered = (components || []).filter((c) => {
    const spec = getSpec(c.kind);
    const inDin = Boolean(spec?.capabilities?.isDinZone || c.mountZone === 'din_rail' || c.mountZone === 'earth_rail');
    return isDinZone ? inDin : !inDin;
  });

  if (filtered.length === 0) {
    return isDinZone
      ? { target: [24, isMobileLand ? 185 : layout.rails.dinRailY, -2], needH: 265, needW: 265 }
      : { target: [6, (layout.rails.fieldRail1Y + layout.rails.fieldRail2Y) * 0.5, layout.board.centerZ], needH: 340, needW: 430 };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const c of filtered) {
    const pos = getWorldPos(c, components);
    const ext = getSpec(c.kind)?.halfExtents ?? { hx: 20, hy: 38, hz: 38, ox: 0 };
    minX = Math.min(minX, pos[0] + (ext.ox || 0) - ext.hx);
    maxX = Math.max(maxX, pos[0] + (ext.ox || 0) + ext.hx);
    minY = Math.min(minY, pos[1] - ext.hy);
    maxY = Math.max(maxY, pos[1] + ext.hy);
    minZ = Math.min(minZ, pos[2] - ext.hz);
    maxZ = Math.max(maxZ, pos[2] + ext.hz);
  }

  if (isDinZone) {
    // Include incoming mains block & upper wire headroom above earth rail
    maxY = Math.max(maxY, layout.rails.earthRailY + 62);
    minY = Math.min(minY, layout.rails.dinRailY - 68);
  } else {
    minY -= 26;
    maxY += 32;
  }

  const spanH = Math.max(isDinZone ? 255 : 320, maxY - minY + 42);
  const spanW = Math.max(isDinZone ? 260 : 410, maxZ - minZ + 68);
  const centerY = isDinZone && isMobileLand ? (minY + maxY) * 0.5 - 16 : (minY + maxY) * 0.5;
  return {
    target: [Math.round((minX + maxX) * 0.45), centerY, (minZ + maxZ) * 0.5],
    needH: spanH,
    needW: spanW
  };
}

/**
 * Computes camera target & distance so `focusBox` (`needH`, `needW`) fits strictly inside
 * the unobstructed viewport region after subtracting HUD safe-area margins.
 */
export function computeSafeViewportCamera(
  focusBox,
  {
    vFovDeg = 44,
    aspect = 1,
    viewportW = 1280,
    viewportH = 800,
    topPx = 0,
    bottomPx = 0,
    leftPx = 0,
    rightPx = 0,
    pad = 1.04,
    camDir = [0.95, 0.08, 0.22]
  } = {}
) {
  const vw = Math.max(1, Number(viewportW) || 1280);
  const vh = Math.max(1, Number(viewportH) || 800);
  const asp = Math.max(0.25, Number(aspect) || vw / vh);
  const clampTop = Math.max(0, Math.min(vh * 0.45, Number(topPx) || 0));
  const clampBot = Math.max(0, Math.min(vh * 0.55, Number(bottomPx) || 0));
  const clampLeft = Math.max(0, Math.min(vw * 0.42, Number(leftPx) || 0));
  const clampRight = Math.max(0, Math.min(vw * 0.42, Number(rightPx) || 0));

  const clearH = Math.max(vh * 0.36, vh - clampTop - clampBot);
  const clearW = Math.max(vw * 0.44, vw - clampLeft - clampRight);
  const clearRatioV = clearH / vh;
  const clearRatioH = clearW / vw;

  const tanHalfV = Math.tan(((Number(vFovDeg) || 44) * Math.PI) / 360);
  const tanHalfH = tanHalfV * asp;
  const needH = (focusBox?.needH || 500) * pad;
  const needW = (focusBox?.needW || 420) * pad;

  const distV = (needH * 0.5) / (tanHalfV * clearRatioV);
  const distH = (needW * 0.5) / (tanHalfH * clearRatioH);
  const dist = Math.max(distV, distH);

  const dLen = Math.hypot(camDir[0], camDir[1], camDir[2]) || 1;
  const nx = camDir[0] / dLen;
  const ny = camDir[1] / dLen;
  const nz = camDir[2] / dLen;

  // Screen vertical shift so focused bounds center inside [clampTop .. vh - clampBot]
  const fullWorldH = 2 * dist * tanHalfV;
  const fullWorldW = 2 * dist * tanHalfH;
  const effBot = Math.max(0, vh - clampTop - clearH);
  const shiftYWorld = (((effBot - clampTop) * 0.5) / vh) * fullWorldH;

  // Minimum horizontal nudge only when centered projection intersects an open side rail
  const projHalfWPx = ((needW * 0.5) / (dist * tanHalfH)) * (vw * 0.5);
  const minLeftEdge = vw * 0.5 - projHalfWPx;
  const maxRightEdge = vw * 0.5 + projHalfWPx;
  let shiftRightPx = 0;
  if (minLeftEdge < clampLeft || maxRightEdge > vw - clampRight) {
    const idealMidX = clampLeft + clearW * 0.5;
    shiftRightPx = idealMidX - vw * 0.5;
  }
  const rLen = Math.hypot(nz, -nx) || 1;
  const rx = nz / rLen;
  const rz = -nx / rLen;
  const hOffsetSigned = (-shiftRightPx / vw) * fullWorldW;

  const baseT = focusBox?.target || [0, 42, -10];
  const tx = baseT[0] + rx * hOffsetSigned;
  const ty = baseT[1] - shiftYWorld;
  const tz = baseT[2] + rz * hOffsetSigned;
  return {
    target: [tx, ty, tz],
    position: [tx + nx * dist, ty + ny * dist, tz + nz * dist],
    dist
  };
}

/**
 * Measures active HUD panel bounding rects in the DOM so 3D camera framing avoids floating overlays.
 */
export function measureHudSafeInsets({ workshopActive = false, viewportW, viewportH } = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { topPx: 56, bottomPx: 140, leftPx: 10, rightPx: 10 };
  }
  const vw = viewportW || window.innerWidth || 1280;
  const vh = viewportH || window.innerHeight || 800;
  const visRect = (id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  };

  let topPx = 56;
  const topActs = visRect('topActions');
  if (topActs) topPx = Math.max(topPx, Math.ceil(topActs.bottom + 8));

  const stackIds = ['statusPillsRow', 'safetyAlertPill', 'wsIndBar', 'wsTpBanner', 'wsLiveGuide'];
  let stackRight = 8;
  let stackRightTall = false;
  for (const id of stackIds) {
    const r = visRect(id);
    if (!r) continue;
    const spansCenter = vw < 860 || (r.left < vw * 0.72 && r.right > vw * 0.28);
    if (spansCenter) {
      topPx = Math.max(topPx, Math.ceil(r.bottom + 8));
    } else if (r.bottom > 105) {
      stackRightTall = true;
      stackRight = Math.max(stackRight, Math.ceil(vw - r.left + 10));
    }
  }

  let bottomPx = 76;
  const navRect = visRect('appNavBar');
  if (navRect) bottomPx = Math.max(bottomPx, Math.ceil(vh - navRect.top + 10));

  const dockIds = workshopActive ? ['workshopDock'] : ['bottomDock', 'drawer'];
  const dockPadBottom = vw < 860 ? 18 : 12;
  for (const id of dockIds) {
    const r = visRect(id);
    if (!r) continue;
    // Ignore desktop side-rail drawers that do not sit over the center bottom
    if (vw >= 860 && r.width < vw * 0.36 && (r.right < vw * 0.42 || r.left > vw * 0.58)) continue;
    bottomPx = Math.max(bottomPx, Math.ceil(vh - r.top + dockPadBottom));
  }

  let leftPx = 10;
  let rightPx = stackRightTall && vw >= 860 && vw < 1180 ? stackRight : 10;
  if (vw >= 860) {
    for (const id of ['wsCatalogBox', 'wsWireBox', 'wsSelectedBar', 'drawer', 'flowOverlayCard']) {
      const r = visRect(id);
      if (!r || r.width >= vw * 0.42) continue;
      if (r.left + r.width * 0.5 < vw * 0.5) leftPx = Math.max(leftPx, Math.ceil(r.right + 12));
      else rightPx = Math.max(rightPx, Math.ceil(vw - r.left + 12));
    }
    if (stackRightTall) rightPx = Math.max(rightPx, stackRight);
  }
  return { topPx, bottomPx, leftPx, rightPx };
}

/**
 * Parametric dimensions for the dedicated IP65 Industrial Control Cabinet ("Armoire Industrielle")
 * enclosing 3-phase power DIN rails, slotted cable trunking (goulottes), cable glands, and door/console controls.
 */
export function getIndustrialCabinetSpec(layout = BOARD_LAYOUT) {
  const b = layout.board;
  return Object.freeze({
    widthMm: b.widthMm + 16,
    heightMm: 640,
    depthMm: 118,
    backX: b.backX + 2,
    frontX: b.backX + 120,
    centerY: 75,
    doorPivotY: 50,
    centerZ: b.centerZ,
    dinRailY: layout.rails.dinRailY,
    earthRailY: layout.rails.earthRailY,
    topGoulotteY: 258,
    midGoulotteY: 86,
    botGoulotteY: -232,
    leftGoulotteZ: b.maxZ - 14,
    rightGoulotteZ: b.minZ + 14,
    hingeZ: b.maxZ + 6
  });
}
