import { WATER } from './constants.js';

/**
 * Adyabatik sabit basınçlı su karışma odası.
 * m1, m2 (kg/s), T1, T2 (K).
 */
export function mixingWater(m1, T1, m2, T2, cp = WATER.cp) {
  const m3 = m1 + m2;
  if (m3 <= 0) {
    return { m3: 0, T3: T1, Q_hot: 0, Q_cold: 0 };
  }
  const T3 = (m1 * T1 + m2 * T2) / m3;
  const Q_hot = m1 * cp * (T1 - T3);
  const Q_cold = m2 * cp * (T3 - T2);
  return { m3, T3, Q_hot, Q_cold };
}
