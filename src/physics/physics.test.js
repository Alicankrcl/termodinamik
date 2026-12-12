import { describe, expect, it } from 'vitest';
import { AIR, cToK, kToC } from './constants.js';
import { flowEnergy, flowRate, idealGasSpecificVolume, kineticEquivalent } from './controlVolume.js';
import { crossSectionArea, diffuser, nozzle } from './nozzleDiffuser.js';
import { compressorGas, pump, turbineGas } from './turbomachinery.js';
import { throttleIdealGas } from './throttling.js';
import { mixingWater } from './mixing.js';
import { heatExchanger } from './heatExchanger.js';
import { ductHeating, pipePumpPower } from './pipeDuct.js';
import { tankFill, tankMass } from './unsteadyTank.js';

describe('4.1 Kontrol hacmi temel bağıntıları', () => {
  it('kütle ve hacimsel debiyi doğru hesaplar', () => {
    const { mdot, Vdot } = flowRate(1000, 2, 0.01);
    expect(Vdot).toBeCloseTo(0.02, 6);
    expect(mdot).toBeCloseTo(20, 6);
  });

  it('akış işi Pv ve metalpiyi (theta) hesaplar', () => {
    const res = flowEnergy({ u: 200, P: 100, v: 0.8, V: 44.72136, z: 102 });
    expect(res.wFlow).toBeCloseTo(80, 3);
    expect(res.h).toBeCloseTo(280, 3);
    expect(res.ke).toBeCloseTo(1, 2);
    expect(res.pe).toBeCloseTo(1, 2);
    expect(res.theta).toBeCloseTo(282, 1);
  });

  it('44.72 m/s hız ~1 kJ/kg kinetik enerji verir', () => {
    expect(kineticEquivalent(44.72136)).toBeCloseTo(1, 3);
  });

  it('ideal gaz özgül hacmi (Örnek 4-1 girişi)', () => {
    expect(idealGasSpecificVolume(283, 80)).toBeCloseTo(1.015, 2);
  });
});

describe('4.3.1 Lüle ve Yayıcı', () => {
  it('Örnek 4-1 yayıcı: T1=283 K, V1=200 m/s, V2≈0 -> T2≈302.9 K', () => {
    const res = diffuser(283, 200, 0);
    expect(res.T2).toBeCloseTo(302.9, 1);
  });

  it('Problem 4-14 lüle: mdot=0.5304 kg/s, T2=184.6°C için V2≈180 m/s (%2 tolerans içinde) ve A2≈38.7 cm²', () => {
    const T1 = cToK(200);
    const T2 = cToK(184.6);
    const res = nozzle(T1, 30, T2);
    expect(res.feasible).toBe(true);
    expect(Math.abs(res.V2 - 180) / 180).toBeLessThan(0.02);
    const A2 = crossSectionArea(0.5304, T2, 100, 180);
    expect(A2 * 1e4).toBeCloseTo(38.7, 0);
  });
});

describe('4.3.2 Türbin, Kompresör ve Pompa', () => {
  it('kompresör T1=300 K, P2/P1=8, eta=1 -> T2≈543.4 K', () => {
    const res = compressorGas(300, 100, 800, 1, 1);
    expect(res.T2).toBeCloseTo(543.4, 0);
    expect(res.W_kW).toBeLessThan(0);
  });

  it('türbin iş üretir (pozitif güç)', () => {
    const res = turbineGas(1100, 800, 100, 0.9, 2);
    expect(res.T2).toBeLessThan(1100);
    expect(res.W_kW).toBeGreaterThan(0);
  });

  it('sıvı pompası güç hesabı (W = mdot * v * dP)', () => {
    const res = pump(500, 4);
    expect(res.W_in_kW).toBeCloseTo(2.0, 4);
    expect(res.W_kW).toBeCloseTo(-2.0, 4);
  });
});

describe('4.3.3 Kısılma vanası', () => {
  it('ideal gazda sıcaklık sabit kalır, özgül hacim basınçla ters orantılı artar', () => {
    const res = throttleIdealGas(300, 800, 200);
    expect(res.T2).toBe(300);
    expect(res.v2 / res.v1).toBeCloseTo(4, 6);
    expect(res.h1).toBeCloseTo(res.h2, 6);
  });
});

describe('4.3.4a Karışma odası', () => {
  it('eşit debide 20°C ve 80°C su -> 50°C (323.15 K)', () => {
    const res = mixingWater(1, 20 + 273.15, 1, 80 + 273.15);
    expect(res.T3).toBeCloseTo(323.15, 4);
    expect(res.m3).toBe(2);
  });

  it('Problem 4-54: 0.5 kg/s 80°C + 0.864 kg/s 20°C -> ~42°C', () => {
    const res = mixingWater(0.5, cToK(80), 0.864, cToK(20));
    expect(kToC(res.T3)).toBeCloseTo(42, 0);
  });
});

describe('4.3.4b Isı değiştiricisi', () => {
  it('iki taraftaki ısı transferi eşittir', () => {
    const res = heatExchanger(2, 353.15, 313.15, 4, 293.15);
    expect(res.impossible).toBe(false);
    expect(res.Q).toBeCloseTo(res.Q_cold, 6);
  });

  it('soğuk çıkış sıcak girişi geçerse sınırlar ve uyarır', () => {
    const res = heatExchanger(5, 360, 300, 1, 310);
    expect(res.impossible).toBe(true);
    expect(res.Tc_out).toBe(360);
    expect(res.warning.length).toBeGreaterThan(0);
  });
});

describe('4.3.5 Boru ve Kanal akışı', () => {
  it('Örnek 4-8 elektrikli hava kanalı T2 ≈ 21.9°C', () => {
    const res = ductHeating(3.0, cToK(17), 15, 0.2);
    expect(kToC(res.T2)).toBeCloseTo(21.9, 1);
  });

  it('kuyu pompası potansiyel enerji baskın güç hesabı', () => {
    const res = pipePumpPower(15, 65, 0, -1.44);
    expect(res.W_in_kW).toBeCloseTo(9.54, 1);
  });
});

describe('4.4 Zamanla değişen açık sistemler', () => {
  it('boş adyabatik kaba 300 K hava dolarsa T_tank = 420 K', () => {
    expect(tankFill(300)).toBeCloseTo(420, 6);
  });

  it('Problem 4-81: 290 K hava -> 406 K', () => {
    expect(tankFill(290)).toBeCloseTo(406, 6);
  });

  it('tank kütlesi ideal gaz hal denkleminden hesaplanır', () => {
    const m = tankMass(420, 1, 420, AIR.R);
    expect(m).toBeCloseTo(1 / AIR.R, 6);
  });
});
