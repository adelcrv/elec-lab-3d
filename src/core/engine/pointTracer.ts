import type { CircuitModel } from '../types/simulation.types.ts';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PointTrackInput {
  id: string;
  wireTag: string;
  netId?: string;
  radiusMm?: number;
  visible?: boolean;
  samples: Vec3[];
}

export interface SegmentCollision {
  trackAId: string;
  trackBId: string;
  wireTagA: string;
  wireTagB: string;
  netA: string;
  netB: string;
  distanceMm: number;
  point: Vec3;
  isPenetration: boolean;
  isShortCircuit: boolean;
}

export interface PointCollisionOptions {
  minClearanceMm?: number;
  penetrationEpsilonMm?: number;
  contactToleranceMm?: number;
}

export interface PointTraceResult {
  collisions: SegmentCollision[];
  penetrations: SegmentCollision[];
  spatialShorts: SegmentCollision[];
  tracedFlows: Record<
    string,
    {
      active: boolean;
      currentA: number;
      pointCount: number;
      hasShortCircuitOnTrack: boolean;
    }
  >;
}

export interface SolidObstacleAABB {
  id: string;
  label?: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface WireObstacleTrackInput {
  id: string;
  wireTag?: string;
  radiusMm?: number;
  ignoreObstacleIds?: string[];
  samples: Vec3[];
}

export interface WireObstacleCollision {
  trackId: string;
  wireTag: string;
  obstacleId: string;
  obstacleLabel: string;
  point: Vec3;
}

export interface WireObstacleOptions {
  endpointExemptSegments?: number;
  marginMm?: number;
}

const DEFAULT_WIRE_RADIUS_MM = 1.25;

function distSq(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Computes exact minimum Euclidean distance and midpoint between two 3D line segments [a0, a1] and [b0, b1].
 */
export function segmentToSegmentClosest(
  a0: Vec3,
  a1: Vec3,
  b0: Vec3,
  b1: Vec3
): { distance: number; midpoint: Vec3 } {
  const u = { x: a1.x - a0.x, y: a1.y - a0.y, z: a1.z - a0.z };
  const v = { x: b1.x - b0.x, y: b1.y - b0.y, z: b1.z - b0.z };
  const w = { x: a0.x - b0.x, y: a0.y - b0.y, z: a0.z - b0.z };

  const a = u.x * u.x + u.y * u.y + u.z * u.z;
  const b = u.x * v.x + u.y * v.y + u.z * v.z;
  const c = v.x * v.x + v.y * v.y + v.z * v.z;
  const d = u.x * w.x + u.y * w.y + u.z * w.z;
  const e = v.x * w.x + v.y * w.y + v.z * w.z;
  const D = a * c - b * b;

  const EPS = 1e-8;
  let sN: number;
  let sD = D;
  let tN: number;
  let tD = D;

  if (D < EPS) {
    sN = 0;
    sD = 1;
    tN = e;
    tD = c;
  } else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) {
      sN = 0;
      tN = e;
      tD = c;
    } else if (sN > sD) {
      sN = sD;
      tN = e + b;
      tD = c;
    }
  }

  if (tN < 0) {
    tN = 0;
    if (-d < 0) {
      sN = 0;
    } else if (-d > a) {
      sN = sD;
    } else {
      sN = -d;
      sD = a;
    }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) {
      sN = 0;
    } else if (-d + b > a) {
      sN = sD;
    } else {
      sN = -d + b;
      sD = a;
    }
  }

  const sc = Math.abs(sN) < EPS ? 0 : sN / sD;
  const tc = Math.abs(tN) < EPS ? 0 : tN / tD;

  const pA = { x: a0.x + sc * u.x, y: a0.y + sc * u.y, z: a0.z + sc * u.z };
  const pB = { x: b0.x + tc * v.x, y: b0.y + tc * v.y, z: b0.z + tc * v.z };

  return {
    distance: Math.sqrt(distSq(pA, pB)),
    midpoint: {
      x: 0.5 * (pA.x + pB.x),
      y: 0.5 * (pA.y + pB.y),
      z: 0.5 * (pA.z + pB.z)
    }
  };
}

/**
 * Infers logical electrical potential/net ID from wire tag so different nets
 * crossing cleanly vs colliding can trigger short-circuit fault detection.
 */
export function inferNetId(wireTag: string, explicitNetId?: string): string {
  if (explicitNetId) return explicitNetId;
  if (!wireTag) return 'UNK';
  if (wireTag.includes('_N') || wireTag.includes('neutral')) return 'NET_N';
  if (wireTag === 'br_return_1' || wireTag === 'br_lamp_1') return 'NET_R1';
  if (wireTag === 'br_return_2' || wireTag === 'br_lamp_2') return 'NET_R2';
  if (wireTag === 'br_traveler_1' || wireTag === 'br_navette_1') return 'NET_T1';
  if (wireTag === 'br_traveler_2' || wireTag === 'br_navette_2') return 'NET_T2';
  if (wireTag === 'br_switched_return' || wireTag === 'br_lamp') return 'NET_R';
  if (wireTag.includes('rcd_L') || wireTag.includes('mcb_L') || wireTag.includes('phase')) return 'NET_L';
  return `NET_${wireTag}`;
}

function trackBoundingBox(samples: Vec3[], pad: number) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const p of samples) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }
  return {
    minX: minX - pad, minY: minY - pad, minZ: minZ - pad,
    maxX: maxX + pad, maxY: maxY + pad, maxZ: maxZ + pad
  };
}

function boxesOverlap(
  a: ReturnType<typeof trackBoundingBox>,
  b: ReturnType<typeof trackBoundingBox>
): boolean {
  return (
    a.minX <= b.maxX && a.maxX >= b.minX &&
    a.minY <= b.maxY && a.maxY >= b.minY &&
    a.minZ <= b.maxZ && a.maxZ >= b.minZ
  );
}

/**
 * خوارزمية التتبع النقطي لاكتشاف تقاطعات الأسلاك وقصر الدارة الفضائي:
 * تقيس المسافة الهندسية الدقيقة بين مقاطع الأسلاك ثلاثية الأبعاد لكل سلكين ظاهرين،
 * وترصد أي اختراق فيزيائي أو تلامس بين أطوار/مسارات مختلفة الجهد.
 */
export function detectWirePointCollisions(
  tracks: PointTrackInput[],
  options: PointCollisionOptions = {}
): {
  collisions: SegmentCollision[];
  penetrations: SegmentCollision[];
  spatialShorts: SegmentCollision[];
} {
  const minClearanceMm = options.minClearanceMm ?? 0.5;
  const penetrationEps = options.penetrationEpsilonMm ?? 0.15;
  const contactTol = options.contactToleranceMm ?? 0.05;

  const active = tracks.filter((t) => t.visible !== false && t.samples.length >= 2);
  const meta = active.map((t) => {
    const r = t.radiusMm ?? DEFAULT_WIRE_RADIUS_MM;
    return {
      track: t,
      r,
      net: inferNetId(t.wireTag, t.netId),
      box: trackBoundingBox(t.samples, r * 2 + minClearanceMm + 1)
    };
  });

  const collisions: SegmentCollision[] = [];
  const penetrations: SegmentCollision[] = [];
  const spatialShorts: SegmentCollision[] = [];

  for (let i = 0; i < meta.length; i++) {
    const A = meta[i];
    for (let j = i + 1; j < meta.length; j++) {
      const B = meta[j];
      if (!boxesOverlap(A.box, B.box)) continue;

      const sumR = A.r + B.r;
      const warnThresh = sumR + minClearanceMm;
      const penThresh = sumR - penetrationEps;
      const shortThresh = sumR + contactTol;

      let bestDist = Infinity;
      let bestPoint: Vec3 | null = null;

      for (let sa = 0; sa < A.track.samples.length - 1; sa++) {
        const a0 = A.track.samples[sa];
        const a1 = A.track.samples[sa + 1];
        for (let sb = 0; sb < B.track.samples.length - 1; sb++) {
          const b0 = B.track.samples[sb];
          const b1 = B.track.samples[sb + 1];

          // تجاهل التلاقي المباشر عند نفس نقطة الوصل الكهربائية النهائية فقط إذا تطابقت الشبكة
          if (A.net === B.net) {
            const isEndpointPair =
              (sa === 0 || sa === A.track.samples.length - 2) &&
              (sb === 0 || sb === B.track.samples.length - 2);
            if (isEndpointPair) {
              const dEnd = Math.min(
                distSq(a0, b0),
                distSq(a0, b1),
                distSq(a1, b0),
                distSq(a1, b1)
              );
              if (dEnd < 0.09) continue;
            }
          }

          const res = segmentToSegmentClosest(a0, a1, b0, b1);
          if (res.distance < bestDist) {
            bestDist = res.distance;
            bestPoint = res.midpoint;
          }
        }
      }

      if (bestPoint && bestDist < warnThresh) {
        const isPen = bestDist < penThresh;
        const isShort = A.net !== B.net && bestDist <= shortThresh;
        const col: SegmentCollision = {
          trackAId: A.track.id,
          trackBId: B.track.id,
          wireTagA: A.track.wireTag,
          wireTagB: B.track.wireTag,
          netA: A.net,
          netB: B.net,
          distanceMm: Math.round(bestDist * 1000) / 1000,
          point: {
            x: Math.round(bestPoint.x * 100) / 100,
            y: Math.round(bestPoint.y * 100) / 100,
            z: Math.round(bestPoint.z * 100) / 100
          },
          isPenetration: isPen,
          isShortCircuit: isShort
        };
        collisions.push(col);
        if (isPen) penetrations.push(col);
        if (isShort) spatialShorts.push(col);
      }
    }
  }

  return { collisions, penetrations, spatialShorts };
}

/**
 * تتبع التيار النقطي واكتشاف قصر الدارة بالدمج بين نموذج MNA وعينات النقاط الثلاثية الأبعاد.
 */
export function tracePointFlowAndFaults(
  tracks: PointTrackInput[],
  circuit?: CircuitModel | null,
  options: PointCollisionOptions = {}
): PointTraceResult {
  const { collisions, penetrations, spatialShorts } = detectWirePointCollisions(tracks, options);
  const shortTags = new Set<string>();
  for (const s of spatialShorts) {
    shortTags.add(s.wireTagA);
    shortTags.add(s.wireTagB);
  }

  const tracedFlows: PointTraceResult['tracedFlows'] = {};
  for (const tr of tracks) {
    const branch = circuit?.branches?.[tr.wireTag];
    const currentA = branch ? Math.abs(branch.current ?? 0) : 0;
    const hasShort = shortTags.has(tr.wireTag);
    const active = (tr.visible !== false) && (currentA > 0.005 || hasShort);
    tracedFlows[tr.id] = {
      active,
      currentA,
      pointCount: tr.samples.length,
      hasShortCircuitOnTrack: hasShort
    };
  }

  return { collisions, penetrations, spatialShorts, tracedFlows };
}

/**
 * Exact 3D slab test between segment [a0, a1] and inflated AABB box.
 * Returns midpoint of overlap interval when intersecting, or null if clear.
 */
export function segmentIntersectsAABB(
  a0: Vec3,
  a1: Vec3,
  box: SolidObstacleAABB,
  inflateMm = 0
): Vec3 | null {
  const minX = box.minX - inflateMm;
  const maxX = box.maxX + inflateMm;
  const minY = box.minY - inflateMm;
  const maxY = box.maxY + inflateMm;
  const minZ = box.minZ - inflateMm;
  const maxZ = box.maxZ + inflateMm;

  let tMin = 0;
  let tMax = 1;
  const axes: Array<['x' | 'y' | 'z', number, number]> = [
    ['x', minX, maxX],
    ['y', minY, maxY],
    ['z', minZ, maxZ]
  ];

  for (const [k, bMin, bMax] of axes) {
    const p0 = a0[k];
    const d = a1[k] - p0;
    if (Math.abs(d) < 1e-8) {
      if (p0 < bMin || p0 > bMax) return null;
    } else {
      let t1 = (bMin - p0) / d;
      let t2 = (bMax - p0) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }

  const tm = 0.5 * (tMin + tMax);
  return {
    x: Math.round((a0.x + (a1.x - a0.x) * tm) * 100) / 100,
    y: Math.round((a0.y + (a1.y - a0.y) * tm) * 100) / 100,
    z: Math.round((a0.z + (a1.z - a0.z) * tm) * 100) / 100
  };
}

/**
 * Detects physical penetration of 3D wire tracks through solid panel enclosures,
 * Drivia CAD brackets, or unrelated component bodies.
 */
export function detectWireObstacleCollisions(
  tracks: WireObstacleTrackInput[],
  obstacles: SolidObstacleAABB[],
  options: WireObstacleOptions = {}
): WireObstacleCollision[] {
  const exemptSegs = options.endpointExemptSegments ?? 1;
  const extraMargin = options.marginMm ?? 0;
  const results: WireObstacleCollision[] = [];

  for (const track of tracks || []) {
    const pts = track.samples || [];
    if (pts.length < 2) continue;
    const ignore = new Set(track.ignoreObstacleIds || []);
    const inflate = Math.max(0, (track.radiusMm ?? DEFAULT_WIRE_RADIUS_MM) * 0.5 + extraMargin);
    const totalSegs = pts.length - 1;

    for (const obs of obstacles || []) {
      if (ignore.has(obs.id)) continue;
      let hitPt: Vec3 | null = null;
      for (let i = 0; i < totalSegs; i++) {
        // Allow terminal entry/exit stub segments into endpoint housings if applicable,
        // while still checking full path against external architectural structures (e.g. Drivia CAD).
        const isTerminalStub = i < exemptSegs || i >= totalSegs - exemptSegs;
        if (isTerminalStub && !obs.id.startsWith('drivia_')) continue;
        const pt = segmentIntersectsAABB(pts[i], pts[i + 1], obs, inflate);
        if (pt) {
          hitPt = pt;
          break;
        }
      }
      if (hitPt) {
        results.push({
          trackId: track.id,
          wireTag: track.wireTag ?? track.id,
          obstacleId: obs.id,
          obstacleLabel: obs.label ?? obs.id,
          point: hitPt
        });
      }
    }
  }

  return results;
}
