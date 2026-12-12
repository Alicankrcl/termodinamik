import { AIR, G, WATER } from './constants.js';

/**
 * Elektrikli ısıtma kanalında hava sıcaklığı değişimi.
 * We_kW: elektrikli ısıtıcı gücü (kW, sisteme giren pozitif büyüklük)
 * Qloss_kW: çevreye ısı kaybı (kW, pozitif büyüklük)
 */
export function ductHeating(mdot, T1, We_kW, Qloss_kW = 0, cp = AIR.cp) {
  if (mdot <= 0) return { T2: T1, Q_net_kW: 0 };
  const Q_net_kW = We_kW - Qloss_kW;
  const T2 = T1 + Q_net_kW / (mdot * cp);
  return { T2, Q_net_kW };
}

/**
 * Boruda yükseltme pompasının gerektirdiği mil gücü (izotermal, sürtünmesiz).
 */
export function pipePumpPower(mdot, dz_m, dP_kPa = 0, dV2_half = 0) {
  const pe_kJkg = (G * dz_m) / 1000;
  const flow_kJkg = WATER.v * dP_kPa;
  const ke_kJkg = dV2_half / 1000;
  const W_in_kW = mdot * (flow_kJkg + ke_kJkg + pe_kJkg);
  return { W_in_kW, pe_kJkg, ke_kJkg, flow_kJkg };
}
