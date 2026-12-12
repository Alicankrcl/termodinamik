import { AIR, G } from './constants.js';

/**
 * Tek kesitte kütle debisi ve hacimsel debi hesabı.
 */
export function flowRate(rho, V, A) {
  const Vdot = V * A;
  const mdot = rho * Vdot;
  return { mdot, Vdot };
}

/**
 * Akış işi (Pv) ve toplam akan enerji (theta = h + ke + pe).
 * u kJ/kg, P kPa, v m³/kg, V m/s, z m cinsindendir.
 */
export function flowEnergy({ u, P, v, V = 0, z = 0 }) {
  const wFlow = P * v; // kPa·m³/kg = kJ/kg
  const h = u + wFlow;
  const ke = (V * V) / 2000;
  const pe = (G * z) / 1000;
  const e = u + ke + pe;
  const theta = h + ke + pe;
  return { wFlow, h, ke, pe, e, theta };
}

/**
 * Hızın özgül kinetik enerji karşılığı (kJ/kg).
 */
export function kineticEquivalent(V) {
  return (V * V) / 2000;
}

/**
 * İdeal gaz özgül hacmi v = RT/P (m³/kg).
 */
export function idealGasSpecificVolume(T_K, P_kPa, R = AIR.R) {
  return (R * T_K) / P_kPa;
}
