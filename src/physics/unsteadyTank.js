import { AIR } from './constants.js';

/**
 * Başlangıçta boş (vakum), sabit hacimli ve yalıtılmış bir kaba
 * ideal gaz (hava) dolduğunda son denge sıcaklığı: T2 = k * T_hat.
 * Türetme: m2 * u2 = m_g * h_g => cv * T2 = cp * T_g => T2 = (cp/cv) * T_g.
 */
export function tankFill(T_line_K, k = AIR.k) {
  return k * T_line_K;
}

/**
 * İdeal gaz denkleminden tank içindeki kütle: m2 = P2 * V / (R * T2).
 */
export function tankMass(P2_kPa, V_m3, T2_K, R = AIR.R) {
  if (T2_K <= 0) return 0;
  return (P2_kPa * V_m3) / (R * T2_K);
}
