/**
 * 3D Multi-Wire Schematic Hop-Over Bridge Injector (قناطر التقاطع نصف الدائرية)
 *
 * Detects crossings between insulated wires sharing the same board/cabinet depth zone
 * and bends the crossing wire into a smooth 3D semicircular bridge (+X forward clearance
 * plus schematic perpendicular bow in Y/Z) before returning cleanly to its original path.
 */

export type WaypointPoint = [number, number, number] | [number, number, number, 'arc'];

export interface HopWireEntry {
  id: string;
  waypoints: WaypointPoint[];
}

export interface HopOverOptions {
  desiredRadiusMm?: number;
  minClearEndMm?: number;
  depthProximityMm?: number;
  liftClearanceX?: number;
  schematicBowMm?: number;
  arcSegments?: number;
}

export function isArcWaypoint(pt: unknown): boolean {
  return Array.isArray(pt) && pt[3] === 'arc';
}

export function stripHopOverArcs(waypoints: WaypointPoint[] | null | undefined): [number, number, number][] {
  if (!Array.isArray(waypoints)) return [];
  const out: [number, number, number][] = [];
  for (let i = 0; i < waypoints.length; i++) {
    const p = waypoints[i];
    if (!Array.isArray(p) || p.length < 3) continue;
    if (p[3] === 'arc') continue;
    out.push([p[0], p[1], p[2]]);
  }
  return out;
}

function dist3(a: number[], b: number[]): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

/**
 * Given an ordered list of `{ id, waypoints }`, mutates/updates `entry.waypoints`
 * in-place so every visual/planar crossing becomes an explicit semicircular bridge.
 */
export function injectSemicircularHopOvers<T extends HopWireEntry>(
  wireEntries: T[],
  {
    desiredRadiusMm = 5.0,
    minClearEndMm = 2.2,
    depthProximityMm = 9.5,
    liftClearanceX = 6.8,
    schematicBowMm = 3.8,
    arcSegments = 8
  }: HopOverOptions = {}
): T[] {
  if (!Array.isArray(wireEntries) || wireEntries.length < 2) return wireEntries;

  const cleanPolylines = wireEntries.map((entry) => stripHopOverArcs(entry.waypoints));

  // Map: wireIdx -> segIdx -> array of { sCross, xOther }
  const hopsByWireSeg = wireEntries.map(() => new Map<number, Array<{ sCross: number; xOther: number }>>());

  const addHop = (wIdx: number, sIdx: number, sCross: number, xOther: number): void => {
    let list = hopsByWireSeg[wIdx].get(sIdx);
    if (!list) {
      list = [];
      hopsByWireSeg[wIdx].set(sIdx, list);
    }
    list.push({ sCross, xOther });
  };

  for (let i = 1; i < cleanPolylines.length; i++) {
    const polyB = cleanPolylines[i];
    if (polyB.length < 2) continue;

    for (let j = 0; j < i; j++) {
      const polyA = cleanPolylines[j];
      if (polyA.length < 2) continue;

      for (let sb = 0; sb < polyB.length - 1; sb++) {
        const b0 = polyB[sb];
        const b1 = polyB[sb + 1];
        const lenB = dist3(b0, b1);
        const dyB = b1[1] - b0[1];
        const dzB = b1[2] - b0[2];
        const lenBYZ = Math.hypot(dyB, dzB);
        if (lenBYZ < 5.0) continue;

        for (let sa = 0; sa < polyA.length - 1; sa++) {
          const a0 = polyA[sa];
          const a1 = polyA[sa + 1];
          const lenA = dist3(a0, a1);
          const dyA = a1[1] - a0[1];
          const dzA = a1[2] - a0[2];
          const lenAYZ = Math.hypot(dyA, dzA);
          if (lenAYZ < 5.0) continue;

          // Skip segments sharing a terminal endpoint
          if (
            dist3(b0, a0) < 2.2 ||
            dist3(b0, a1) < 2.2 ||
            dist3(b1, a0) < 2.2 ||
            dist3(b1, a1) < 2.2
          ) {
            continue;
          }

          // 2D segment intersection in (Y, Z) board projection:
          // b0 + tB * (b1 - b0) = a0 + tA * (a1 - a0)
          const denom = dyB * dzA - dzB * dyA;
          if (Math.abs(denom) < 1e-3 * lenAYZ * lenBYZ) continue;

          const offY = a0[1] - b0[1];
          const offZ = a0[2] - b0[2];
          const tB = (offY * dzA - offZ * dyA) / denom;
          const tA = (offY * dzB - offZ * dyB) / denom;

          if (tB <= 0.01 || tB >= 0.99 || tA <= 0.01 || tA >= 0.99) continue;

          const xB = b0[0] + tB * (b1[0] - b0[0]);
          const xA = a0[0] + tA * (a1[0] - a0[0]);
          if (Math.abs(xB - xA) > depthProximityMm) continue;

          const sB = tB * lenB;
          const clearB = Math.min(sB, lenB - sB);
          const sA = tA * lenA;
          const clearA = Math.min(sA, lenA - sA);

          // Prefer putting the semicircular bridge on the later wire B;
          // fall back to wire A if B turns right next to the crossing and A has generous room.
          if (clearB >= minClearEndMm) {
            addHop(i, sb, sB, xA);
          } else if (clearA >= minClearEndMm + 1.0) {
            addHop(j, sa, sA, xB);
          }
        }
      }
    }
  }

  // Rebuild polylines with smooth semicircular bridges
  for (let wIdx = 0; wIdx < cleanPolylines.length; wIdx++) {
    const poly = cleanPolylines[wIdx];
    const segMap = hopsByWireSeg[wIdx];
    if (!segMap || segMap.size === 0 || poly.length < 2) {
      wireEntries[wIdx].waypoints = poly;
      continue;
    }

    const rebuilt: WaypointPoint[] = [poly[0]];
    for (let sIdx = 0; sIdx < poly.length - 1; sIdx++) {
      const p0 = poly[sIdx];
      const p1 = poly[sIdx + 1];
      const rawHops = segMap.get(sIdx);
      if (!rawHops || rawHops.length === 0) {
        rebuilt.push(p1);
        continue;
      }

      const len = dist3(p0, p1);
      const sorted = [...rawHops].sort((a, b) => a.sCross - b.sCross);
      const merged: Array<{ sStartCenter: number; sEndCenter: number; maxXOther: number }> = [];
      for (const h of sorted) {
        const last = merged[merged.length - 1];
        if (!last || h.sCross - last.sEndCenter > 1.6) {
          merged.push({
            sStartCenter: h.sCross,
            sEndCenter: h.sCross,
            maxXOther: h.xOther
          });
        } else {
          last.sEndCenter = h.sCross;
          last.maxXOther = Math.max(last.maxXOther, h.xOther);
        }
      }

      // Merge ultra-tight crossings (< 6.6mm center-to-center) into a single arch span;
      // keep 7mm+ parallel wire bundles as distinct individual semicircles (⌒_⌒).
      const groups: Array<{ sStartCenter: number; sEndCenter: number; maxXOther: number }> = [];
      for (const m of merged) {
        const prev = groups[groups.length - 1];
        if (prev && m.sStartCenter - prev.sEndCenter < 6.6) {
          prev.sEndCenter = m.sEndCenter;
          prev.maxXOther = Math.max(prev.maxXOther, m.maxXOther);
        } else {
          groups.push({ ...m });
        }
      }

      const dy = p1[1] - p0[1];
      const dz = p1[2] - p0[2];
      const isHorizZ = Math.abs(dz) >= Math.abs(dy);
      // Consistent schematic perpendicular bow: +Y (upward) for horizontal runs, +Z (left) for vertical runs
      const py = isHorizZ ? 1 : 0;
      const pz = isHorizZ ? 0 : 1;

      for (let g = 0; g < groups.length; g++) {
        const grp = groups[g];
        const prevGrp = g > 0 ? groups[g - 1] : null;
        const nextGrp = g < groups.length - 1 ? groups[g + 1] : null;

        const availBefore = prevGrp
          ? (grp.sStartCenter - prevGrp.sEndCenter - 1.0) * 0.5
          : grp.sStartCenter - 1.0;
        const availAfter = nextGrp
          ? (nextGrp.sStartCenter - grp.sEndCenter - 1.0) * 0.5
          : (len - grp.sEndCenter) - 1.0;
        const r = Math.max(2.4, Math.min(desiredRadiusMm, availBefore, availAfter));
        if (r < 2.2) continue;

        const isSpan = grp.sEndCenter - grp.sStartCenter > 0.5;
        const bowScale = Math.min(1.0, r / 4.2);
        const bowMm = schematicBowMm * bowScale;

        const emitArcPoint = (sPos: number, sinVal: number): void => {
          const u = Math.max(0.01, Math.min(0.99, sPos / len));
          const bx = p0[0] + u * (p1[0] - p0[0]);
          const by = p0[1] + u * (p1[1] - p0[1]);
          const bz = p0[2] + u * (p1[2] - p0[2]);
          const peakX = Math.max(bx, grp.maxXOther) + liftClearanceX;
          const liftX = peakX - bx;
          rebuilt.push([
            bx + liftX * sinVal,
            by + py * bowMm * sinVal,
            bz + pz * bowMm * sinVal,
            'arc'
          ]);
        };

        if (!isSpan) {
          for (let k = 0; k <= arcSegments; k++) {
            const theta = (k / arcSegments) * Math.PI;
            const sPos = grp.sStartCenter - r * Math.cos(theta);
            const sinVal = Math.sin(theta);
            emitArcPoint(sPos, sinVal);
          }
        } else {
          const halfSteps = Math.max(4, Math.floor(arcSegments / 2));
          for (let k = 0; k <= halfSteps; k++) {
            const theta = (k / halfSteps) * (Math.PI * 0.5);
            emitArcPoint(grp.sStartCenter - r * Math.cos(theta), Math.sin(theta));
          }
          for (let k = 0; k <= halfSteps; k++) {
            const theta = Math.PI * 0.5 + (k / halfSteps) * (Math.PI * 0.5);
            emitArcPoint(grp.sEndCenter - r * Math.cos(theta), Math.sin(theta));
          }
        }
      }

      rebuilt.push(p1);
    }

    wireEntries[wIdx].waypoints = rebuilt;
  }

  return wireEntries;
}
