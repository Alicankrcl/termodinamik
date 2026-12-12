import { WATER } from './constants.js';

/**
 * İki akışkanlı ısı değiştiricisi enerji dengesi (dış gövde yalıtılmış).
 * Sıcak çıkış sıcaklığı Th_out girilir; soğuk çıkış Tc_out hesaplanır.
 * Eğer Tc_out > Th_in çıkarsa fiziksel olarak mümkün değildir; değer sınırlanır ve uyarı döner.
 */
export function heatExchanger(mh, Th_in, Th_out, mc, Tc_in, cp_h = WATER.cp, cp_c = WATER.cp) {
  const Q = mh * cp_h * (Th_in - Th_out);
  const Tc_out_raw = Tc_in + Q / (mc * cp_c);

  let impossible = false;
  let warning = '';
  let Tc_out = Tc_out_raw;
  let Q_cold = mc * cp_c * (Tc_out - Tc_in);

  if (Th_out > Th_in) {
    impossible = true;
    warning = 'Sıcak akışkan çıkış sıcaklığı girişten yüksek seçilemez.';
  } else if (Tc_out_raw > Th_in) {
    impossible = true;
    Tc_out = Th_in;
    Q_cold = mc * cp_c * (Tc_out - Tc_in);
    warning = `Fiziksel sınır aşıldı: Soğuk akışkan çıkışı (${Tc_out_raw.toFixed(1)} K) sıcak akışkan girişini (${Th_in.toFixed(1)} K) geçemez; Tc_çıkış = Th_giriş değerinde sınırlandı.`;
  } else if (Tc_out_raw < Tc_in) {
    impossible = true;
    Tc_out = Tc_in;
    Q_cold = 0;
    warning = 'Soğuk akışkan ısı kaybedemez; değer sınırlandı.';
  }

  return {
    Q,
    Q_cold,
    Tc_out,
    Tc_out_raw,
    impossible,
    warning,
  };
}
