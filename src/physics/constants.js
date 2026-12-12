/**
 * İdeal gaz (hava) ve sıkıştırılamaz sıvı (su) sabitleri.
 * Sıcaklıklar dahili olarak Kelvin (K), basınçlar kPa, enerjiler kJ/kg cinsindendir.
 */
export const AIR = {
  cp: 1.005, // kJ/(kg·K)
  cv: 0.718, // kJ/(kg·K)
  R: 0.287,  // kJ/(kg·K)
  k: 1.4,
};

export const WATER = {
  cp: 4.18,  // kJ/(kg·K)
  v: 0.001,  // m³/kg
  rho: 1000, // kg/m³
};

export const G = 9.807; // m/s²

export function cToK(c) {
  return c + 273.15;
}

export function kToC(k) {
  return k - 273.15;
}
