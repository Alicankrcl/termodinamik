import { getProgressStats, isPageDone, PAGE_ORDER } from '../progress.js';

const MAP_NODES = [
  { x: 16, y: 20, w: 208, h: 74, href: '#/4-1', num: '4.1', title: 'Kontrol Hacmi', eq: 'θ = h + V²/2 + gz', icon: 'M10 10 h20 v14 h-20 z M4 17 h6 M30 17 h6' },
  { x: 244, y: 20, w: 208, h: 74, href: '#/4-2', num: '4.2', title: 'Sürekli Akış Dengesi', eq: 'q − w = Δh + Δke + Δpe', icon: 'M6 17 h28 M27 11 l7 6 -7 6' },
  { x: 472, y: 20, w: 208, h: 74, href: '#/4-4', num: '4.4', title: 'Zamanla Değişen', eq: 'T_tank = k · T_hat', icon: 'M12 8 h16 v18 h-16 z M5 14 h7' },

  { x: 16, y: 120, w: 208, h: 76, href: '#/lule-yayici', num: '4.3.1', title: 'Lüle ve Yayıcı', eq: 'Δh + ΔV²/2 = 0', icon: 'M6 10 L32 14 L32 20 L6 24 Z' },
  { x: 244, y: 120, w: 208, h: 76, href: '#/turbin', num: '4.3.2a', title: 'Türbin', eq: 'w = h₁ − h₂ > 0', icon: 'M6 13 L32 8 L32 26 L6 21 Z M19 6 v22' },
  { x: 472, y: 120, w: 208, h: 76, href: '#/kompresor', num: '4.3.2b', title: 'Kompresör & Pompa', eq: '−w = h₂ − h₁', icon: 'M6 8 L32 13 L32 21 L6 26 Z M19 6 v22' },

  { x: 16, y: 220, w: 208, h: 76, href: '#/kisilma-vanasi', num: '4.3.3', title: 'Kısılma Vanası', eq: 'h₂ = h₁ (izentalpik)', icon: 'M5 17 h28 M15 10 l9 14 M24 10 l-9 14 M19.5 6 v11' },
  { x: 244, y: 220, w: 208, h: 76, href: '#/karisma-odasi', num: '4.3.4a', title: 'Karışma Odası', eq: 'Σṁ_g h_g = Σṁ_ç h_ç', icon: 'M5 14 h28 M19 14 v13' },
  { x: 472, y: 220, w: 208, h: 76, href: '#/isi-degistirici', num: '4.3.4b', title: 'Isı Değiştiricisi', eq: 'ṁ_h Δh_h + ṁ_c Δh_c = 0', icon: 'M6 10 h26 v14 h-26 z M6 17 h26' },

  { x: 244, y: 318, w: 208, h: 74, href: '#/boru-akisi', num: '4.3.5', title: 'Boru ve Kanal Akışı', eq: 'q − w = Δh + gΔz', icon: 'M5 12 h28 M5 22 h28 M14 17 l3 -4 4 8 3 -4' },
];

export const pageHome = {
  title: 'Bölüm 4 · Termodinamiğin Birinci Yasası: Kontrol Hacimleri',
  render(el) {
    const stats = getProgressStats();

    el.innerHTML = `
      <div class="page-content-body">
      <header class="page-header">
        <span class="section-badge">Bölüm 4 · Çengel &amp; Boles</span>
        <h1>Termodinamiğin Birinci Yasası: Kontrol Hacimleri</h1>
        <p class="page-lead">
          Sınırlarından kütle giriş çıkışı olan açık sistemlerin termodinamik çözümü: akış işinden sürekli akış makinelerine ve zamanla dolan tanklara kadar tüm denklemlerin kaynağı, 3B görselleştirmesi ve kitap problemleri.
        </p>
      </header>

      <section class="editorial-flow">
        <p>
          Bu çalışma notlarında her konu aynı sırayla işlenir: kısa fiziksel özet, parametreleri değiştirilebilen basit bir 3B model, genel birinci yasa denkleminden hangi terimin neden düştüğünü gösteren adım adım türetme ve sonunda kitaptan seçilmiş sorular. Tamamlanan testler tarayıcıda saklanır (${stats.done} / ${stats.total} bölüm tamamlandı).
        </p>
      </section>

      <section class="device-map-wrap" aria-label="Bölüm 4 cihaz ve konu haritası">
        <svg class="device-map-svg" viewBox="0 0 696 408" role="img" aria-label="Bölüm 4 etkileşimli harita">
          <g stroke="#2e2550" stroke-width="1.2" fill="none">
            <line x1="224" y1="57" x2="244" y2="57" />
            <line x1="452" y1="57" x2="472" y2="57" />
            <line x1="348" y1="94" x2="348" y2="120" />
            <line x1="120" y1="107" x2="576" y2="107" />
            <line x1="120" y1="107" x2="120" y2="120" />
            <line x1="576" y1="107" x2="576" y2="120" />
            <line x1="120" y1="196" x2="120" y2="220" />
            <line x1="348" y1="196" x2="348" y2="220" />
            <line x1="576" y1="196" x2="576" y2="220" />
            <line x1="348" y1="296" x2="348" y2="318" />
          </g>
          ${MAP_NODES.map(
            (n) => `
            <a href="${n.href}" class="map-node">
              <rect class="node-box" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" />
              <g transform="translate(${n.x + 162}, ${n.y + 8})" stroke="#8b6cf0" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <path d="${n.icon}" />
              </g>
              <text class="node-num" x="${n.x + 12}" y="${n.y + 20}">${n.num}</text>
              <text class="node-title" x="${n.x + 12}" y="${n.y + 40}">${n.title}</text>
              <text class="node-eq" x="${n.x + 12}" y="${n.y + 58}">${n.eq}</text>
            </a>`
          ).join('')}
        </svg>
      </section>

      <section>
        <h2>Bölüm İlerleme Durumu</h2>
        <ul class="home-list">
          ${PAGE_ORDER.map((p) => {
            const done = isPageDone(p.id);
            return `<li><a href="${p.hash}"><span><span class="mono muted">${p.num}</span> ${p.title}</span><span class="mono" style="color: ${done ? 'var(--cold)' : 'var(--muted)'}">${done ? 'Tamam' : 'Bekliyor'}</span></a></li>`;
          }).join('')}
        </ul>
      </section>
      </div>
    `;
  },
  dispose() {},
};
