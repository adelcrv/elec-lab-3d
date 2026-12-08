/**
 * Workshop types & residential-first NF C 15-100 catalog (+ optional industrial 3-phase add-on)
 */

import { WORKSHOP_CATALOG, getCatalogItem } from './deviceRegistry.js';

export const DIN_TOTAL_SLOTS = 13;
export const MAX_DIN_CIRCUIT_DEVICES = 8;
export const FIELD_RAIL_SLOTS = 5;
export const EARTH_RAIL_SLOTS = 3;

export const WIRE_COLOR_OPTIONS = [
  { color: 'RED', labelAr: 'طور L (أحمر)', hex: 0xdc2626, cssHex: '#dc2626', role: 'L' },
  { color: 'BLUE', labelAr: 'محايد N (أزرق)', hex: 0x2563eb, cssHex: '#2563eb', role: 'N' },
  { color: 'ORANGE', labelAr: 'راجع مصباح (برتقالي)', hex: 0xf97316, cssHex: '#f97316', role: 'SWITCHED_RETURN' },
  { color: 'VIOLET', labelAr: 'ممر / نبضة (بنفسجي)', hex: 0x9333ea, cssHex: '#9333ea', role: 'SWITCHED_RETURN' },
  { color: 'GREEN_YELLOW', labelAr: 'تأريض PE (أخضر/أصفر)', hex: 0x16a34a, cssHex: '#22c55e', role: 'PE' },
  { color: 'BROWN', labelAr: 'طور L2 (بني)', hex: 0x78350f, cssHex: '#92400e', role: 'L', industrial: true },
  { color: 'BLACK', labelAr: 'قدرة (أسود)', hex: 0x1e293b, cssHex: '#334155', role: 'L', industrial: true },
  { color: 'GREY', labelAr: 'طور L3 (رمادي)', hex: 0x64748b, cssHex: '#64748b', role: 'L', industrial: true }
];

export const WIRE_DIAMETER_OPTIONS = [
  { mm2: 1.5, maxAmps: 16, radius3D: 1.15 },
  { mm2: 2.5, maxAmps: 20, radius3D: 1.38 },
  { mm2: 4, maxAmps: 25, radius3D: 1.65, industrial: true },
  { mm2: 6, maxAmps: 32, radius3D: 1.95, industrial: true },
  { mm2: 10, maxAmps: 45, radius3D: 2.32, industrial: true }
];

export { WORKSHOP_CATALOG, getCatalogItem };

/**
 * Returns the 3D tube radius (mm) for a conductor cross-section from the central table.
 */
export function getWireRadiusMm(diameterMm2) {
  const match = WIRE_DIAMETER_OPTIONS.find((opt) => opt.mm2 === diameterMm2);
  if (match) return match.radius3D;
  for (let i = WIRE_DIAMETER_OPTIONS.length - 1; i >= 0; i--) {
    if (diameterMm2 >= WIRE_DIAMETER_OPTIONS[i].mm2) return WIRE_DIAMETER_OPTIONS[i].radius3D;
  }
  return WIRE_DIAMETER_OPTIONS[0].radius3D;
}
