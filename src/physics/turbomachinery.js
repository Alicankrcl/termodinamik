import { AIR, WATER } from './constants.js';

/**
 * Gaz türbini veya kompresörü için adyabatik model.
 * İzentropik verim (eta) Bölüm 4 kapsamı dışında ek kayıp parametresidir (varsayılan 1).
 * İş işareti: Türbin w > 0 (üretilen), Kompresör w < 0 (verilen).
 */
export function turbineGas(T1, P1, P2, eta = 1, mdot = 1, props = AIR) {
  const { cp, k } = props;
  const T2s = T1 * Math.pow(P2 / P1, (k - 1) / k);
  const T2 = T1 - eta * (T1 - T2s);
  const w = cp * (T1 - T2);
  const W_kW = mdot * w;
  return { T2s, T2, w, W_kW };
}

export function compressorGas(T1, P1, P2, eta = 1, mdot = 1, props = AIR) {
  const { cp, k } = props;
  const T2s = T1 * Math.pow(P2 / P1, (k - 1) / k);
  const T2 = T1 + (T2s - T1) / eta;
  const w = cp * (T1 - T2); // negatif: sisteme iş girişi
  const W_kW = mdot * w;
  return { T2s, T2, w, W_kW, W_in_kW: -W_kW };
}

/**
 * Sıkıştırılamaz sıvı (su) pompası güç hesabı: dP kPa, mdot kg/s.
 */
export function pump(dP_kPa, mdot = 1, v = WATER.v) {
  const w_in = v * dP_kPa;
  const w = -w_in;
  const W_kW = mdot * w;
  return { w, W_kW, W_in_kW: mdot * w_in };
}
