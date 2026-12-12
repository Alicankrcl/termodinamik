import { AIR } from './constants.js';

/**
 * İdeal gaz için kısılma (h1 = h2 -> T1 = T2) durumu.
 * P1 -> P2 düşerken özgül hacim v = RT/P artar; akış enerjisi Pv sabit kalır.
 */
export function throttleIdealGas(T1, P1, P2, props = AIR) {
  const T2 = T1;
  const v1 = (props.R * T1) / P1;
  const v2 = (props.R * T2) / P2;
  const u1 = props.cv * T1;
  const u2 = props.cv * T2;
  const Pv1 = P1 * v1;
  const Pv2 = P2 * v2;
  const h1 = u1 + Pv1;
  const h2 = u2 + Pv2;
  return { T2, v1, v2, u1, u2, Pv1, Pv2, h1, h2 };
}
