import { AIR } from './constants.js';

/**
 * Adyabatik lüle hesabı (hava): T1, V1, T2 -> çıkış hızı V2.
 * Sıcaklıklar K, hızlar m/s cinsindendir.
 */
export function nozzle(T1, V1, T2, cp = AIR.cp) {
  const inside = V1 * V1 + 2000 * cp * (T1 - T2);
  const feasible = inside >= 0;
  const V2 = feasible ? Math.sqrt(inside) : 0;
  const deltaH = cp * (T2 - T1);
  const deltaKe = (V2 * V2 - V1 * V1) / 2000;
  return { V2, deltaH, deltaKe, feasible };
}

/**
 * Adyabatik yayıcı (difüzör) hesabı (hava): T1, V1, V2 -> çıkış sıcaklığı T2.
 */
export function diffuser(T1, V1, V2, cp = AIR.cp) {
  const deltaKe = (V2 * V2 - V1 * V1) / 2000;
  const T2 = T1 + (V1 * V1 - V2 * V2) / (2000 * cp);
  const deltaH = cp * (T2 - T1);
  return { T2, deltaH, deltaKe };
}

/**
 * Sürekli akışta ideal gaz kesit alanı A = mdot * v / V (m²).
 */
export function crossSectionArea(mdot, T_K, P_kPa, V, R = AIR.R) {
  if (V <= 0 || P_kPa <= 0) return Infinity;
  const v = (R * T_K) / P_kPa;
  return (mdot * v) / V;
}
