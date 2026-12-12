import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { kineticEquivalent } from '../physics/controlVolume.js';
import { buildSteadyFlowModel } from '../three/models/steadyFlowModel.js';

let disposeFn = null;

const DEVICE_TABLE = [
  { name: 'Lüle ve Yayıcı', href: '#/lule-yayici', q: '≈ 0', w: '0', ke: '≠ 0 (ana terim)', pe: '≈ 0', eq: 'Δh + ΔV²/2 = 0' },
  { name: 'Türbin', href: '#/turbin', q: '≈ 0', w: '> 0 (üretilir)', ke: '≈ 0', pe: '≈ 0', eq: 'w = h₁ − h₂' },
  { name: 'Kompresör / Pompa', href: '#/kompresor', q: '≈ 0', w: '< 0 (verilir)', ke: '≈ 0', pe: '≈ 0', eq: '−w = h₂ − h₁' },
  { name: 'Kısılma Vanası', href: '#/kisilma-vanasi', q: '≈ 0', w: '0', ke: '≈ 0', pe: '≈ 0', eq: 'h₂ = h₁' },
  { name: 'Karışma Odası', href: '#/karisma-odasi', q: '≈ 0', w: '0', ke: '≈ 0', pe: '≈ 0', eq: 'Σṁ_g h_g = Σṁ_ç h_ç' },
  { name: 'Isı Değiştiricisi', href: '#/isi-degistirici', q: '0 (tüm KH)', w: '0', ke: '≈ 0', pe: '≈ 0', eq: 'ṁ_A Δh_A + ṁ_B Δh_B = 0' },
  { name: 'Boru ve Kanal', href: '#/boru-akisi', q: '≠ 0', w: '≠ 0 (fan/ısıtıcı)', ke: '≈ 0', pe: '≠ 0 (pompalama)', eq: 'q − w = Δh + Δpe' },
];

export const page42 = {
  title: '4.2 Sürekli Akışlı Açık Sistem',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: '4-2',
      sectionNum: 'Bölüm 4.2',
      title: 'Sürekli Akışlı Açık Sistem Modeli',
      lead: 'Kontrol hacmi içindeki ve sınırlarındaki tüm özellikler zamanla sabitse, genel denklem türev veya integral gerektirmeyen cebirsel bir dengeye dönüşür.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.3, 0.5, 1.1],
            [-1.2, 0.35, 0.65],
            [0.5, 0.3, 0.7],
            [2.6, 0.45, 1.2],
            [0.2, 1.5, 5.4],
          ],
          lookPoints: [
            [-1.3, 0, 0],
            [0, 0.05, 0],
            [0.6, 0, 0],
            [0.3, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0.2, 1.5, 5.4],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Giriş Debileri',
            kicker: '1 · Sınır Koşulları',
            title: 'Giren kütle çıkan kütleye eşittir',
            bodyHtml: `Sürekli akışta kontrol hacminin kütlesi zamanla değişmez (${tex('dm_{KH}/dt = 0')}). Gazlarda yoğunluk değişse bile kütle debisi korunur.`,
            eqHtml: texBlock('\\sum \\dot{m}_g = \\sum \\dot{m}_ç \\quad (\\text{kg/s})'),
          },
          {
            short: 'Mil ve Isı',
            kicker: '2 · Kontrol Hacmi İçi',
            title: 'E_KH sabitse giren enerji çıkana eşittir',
            bodyHtml: `Sınırlar hareketsizdir (sınır işi sıfır). Tüm giriş ve çıkış akışlarının taşıdığı enerjiler çevreyle olan ${tex('\\dot{Q}, \\dot{W}')} ile dengelenir:`,
            eqHtml: texBlock('\\dot{Q} - \\dot{W} = \\sum \\dot{m}_ç\\theta_ç - \\sum \\dot{m}_g\\theta_g'),
          },
          {
            short: 'Tek Akış',
            kicker: '3 · Tek Giriş – Tek Çıkış',
            title: 'Birim kütle enerji denklemi (4-22)',
            bodyHtml: `Tek akışlı cihazlarda kütle debisine bölünerek tüm cihaz denklemlerinin çıkış noktası olan cebirsel form elde edilir:`,
            eqHtml: texBlock('q - w = (h_2 - h_1) + \\frac{V_2^2 - V_1^2}{2000} + \\frac{g(z_2 - z_1)}{1000}'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Not:</strong> Kütle debisi (${tex('\\dot{m}')}) korunur; ancak sıkıştırılabilir gazlarda yoğunluk değiştiği için hacimsel debi (${tex('\\dot{V} = VA')}) korunmaz (Şekil 4-19).
        </aside>
        <p>
          Sürekli akışlı bir sistemde kontrol hacminin toplam kütlesi (${tex('m_{KH}')}) ve toplam enerjisi (${tex('E_{KH}')}) zamanla sabit kalır. Sınırlar hareketsiz olduğu için sınır işi sıfırdır. Tek girişli ve tek çıkışlı sistemler için birim kütle enerji dengesi:
        </p>
        ${texBlock('q - w = h_2 - h_1 + \\frac{V_2^2 - V_1^2}{2} + g(z_2 - z_1) \\qquad (4\\text{-}22)')}
      `,
      figureCaption: '<strong>Şekil 4.2-1</strong> İki girişli, bir çıkışlı ve mil işi (W_mil) olan sürekli akış kontrol hacmi.',
      setupLab(stage, panel) {
        const model = buildSteadyFlowModel(stage);
        panel.innerHTML = `<p class="panel-heading">Birim Duyarlılığı ve İhmal Kararı</p>`;

        let V = 45;
        let z = 102;

        const sV = createSlider({
          id: 'sf-vel',
          label: 'Akışkan hızı (V)',
          min: 0,
          max: 400,
          step: 5,
          value: V,
          unit: 'm/s',
          onInput: (val) => {
            V = val;
            update();
          },
        });

        const sZ = createSlider({
          id: 'sf-z',
          label: 'Yükseklik farkı (Δz)',
          min: 0,
          max: 300,
          step: 5,
          value: z,
          unit: 'm',
          onInput: (val) => {
            z = val;
            update();
          },
        });

        const sMult = createSlider({
          id: 'sf-mult',
          label: 'Akış ve mil hızı çarpanı',
          min: 0.3,
          max: 2.2,
          step: 0.1,
          value: 1.0,
          unit: 'x',
          format: (x) => x.toFixed(1),
          onInput: (val) => {
            model.setSpeed(val);
          },
        });

        const readouts = createReadoutGrid([
          { key: 'ke', label: 'Kinetik enerji (V²/2)', unit: 'kJ/kg', tone: 'hot' },
          { key: 'pe', label: 'Potansiyel enerji (gΔz)', unit: 'kJ/kg', tone: 'cold' },
          { key: 'ratio', label: 'Tipik Δh=100 kJ/kg yanında', unit: '%' },
          { key: 'note', label: 'İhmal kararı', unit: '' },
        ]);

        panel.append(sV.el, sZ.el, sMult.el, readouts.el);

        function update() {
          const ke = kineticEquivalent(V);
          const pe = (9.807 * z) / 1000;
          const pct = ((ke + pe) / 100) * 100;
          readouts.update({
            ke: ke.toFixed(2),
            pe: pe.toFixed(2),
            ratio: pct.toFixed(1),
            note: ke < 2 && pe < 2 ? 'İkisi de genelde ihmal edilir' : 'Hız veya yükseklik ihmal edilemez',
          });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Sürekli Akış Enerji Denklemleri</h2>
        <p><strong>Sürekli akış için 3 temel koşul (s. 166):</strong></p>
        <ul>
          <li>Kontrol hacmi <em>içinde</em> hiçbir özellik zamanla değişmez (${tex('m_{KH} = \\text{sabit}')}, ${tex('E_{KH} = \\text{sabit}')}). Hacim sabit olduğu için sınır işi sıfırdır.</li>
          <li>Kontrol hacminin <em>sınırlarındaki</em> (giriş-çıkış kesitlerindeki) akışkan özellikleri zamanla değişmez.</li>
          <li>Çevreyle olan ısı (${tex('\\dot{Q}')}) ve iş (${tex('\\dot{W}')}) etkileşimleri zamanla değişmez.</li>
        </ul>

        <div class="equation-card">
          <div class="equation-card-title">Denklem (4-14) ve (4-19) · Çok Giriş-Çıkışlı Genel Form</div>
          ${texBlock('\\Sigma \\dot{m}_g = \\Sigma \\dot{m}_ç \\quad (\\text{kg/s})')}
          ${texBlock('\\dot{Q} - \\dot{W} = \\sum \\dot{m}_ç \\left(h_ç + \\frac{V_ç^2}{2} + g z_ç\\right) - \\sum \\dot{m}_g \\left(h_g + \\frac{V_g^2}{2} + g z_g\\right) \\quad (\\text{kW})')}
        </div>

        <p><strong>Tek Akışlı Sistemlerde Entalpi Hesabı (${tex('\\Delta h')}):</strong></p>
        <ul>
          <li><strong>Buhar / Soğutucu akışkanlar:</strong> Özel tablolarından (${tex('P, T')} veya ${tex('P, x')}) ${tex('h_1, h_2')} doğrudan okunur.</li>
          <li><strong>Mükemmel (ideal) gazlar:</strong> Entalpi yalnızca sıcaklığa bağlıdır; sabit özgül ısıyla ${tex('\\Delta h = c_{p,\\text{ort}}(T_2 - T_1)')} yazılır (hava için oda sıcaklığı civarında ${tex('c_p = 1.005\\text{ kJ/kg}\\cdot\\text{K}')}).</li>
          <li><strong>Sıkıştırılamaz sıvılar:</strong> ${tex('v = \\text{sabit}')} olduğundan ${tex('\\Delta h = c(T_2 - T_1) + v(P_2 - P_1)')} biçimindedir.</li>
        </ul>
        <aside class="margin-note is-warning">
          <strong>Birim Tuzağı (Şekil 4-23):</strong> Kinetik ve potansiyel enerji terimleri ${tex('\\text{m}^2/\\text{s}^2 = \\text{J/kg}')} çıkar. Entalpi (${tex('\\text{kJ/kg}')}) ile toplayabilmek için mutlaka <strong>1000'e böl</strong>! ${tex('45\\text{ m/s}')} hız yalnızca ${tex('1\\text{ kJ/kg}')} eder; ancak ${tex('500\\text{ m/s}')}'den ${tex('502\\text{ m/s}')}'ye çıkmak da ${tex('1\\text{ kJ/kg}')} fark ettirir!
        </aside>
      `,
      extraSectionHtml: `
        <h2>Cihazlara Göre İhmal Edilen Terimler</h2>
        <p>Her cihaz sayfasına aşağıdaki özet tablosundan doğrudan geçebilirsin:</p>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Cihaz</th>
                <th>q</th>
                <th>w</th>
                <th>Δke</th>
                <th>Δpe</th>
                <th>Sadeleşmiş Denklem</th>
              </tr>
            </thead>
            <tbody>
              ${DEVICE_TABLE.map(
                (r) => `
                <tr class="is-clickable">
                  <td><a href="${r.href}">${r.name}</a></td>
                  <td class="mono">${r.q}</td>
                  <td class="mono">${r.w}</td>
                  <td class="mono">${r.ke}</td>
                  <td class="mono">${r.pe}</td>
                  <td class="mono">${r.eq}</td>
                </tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Genel Denklemden Tek Akışlı Forma',
        steps: [
          {
            label: 'Sürekli akış kabulleri (4-14, 4-19)',
            reason: `Kontrol hacmi içinde kütle ve enerji zamanla değişmez: ${tex('dm_{KH}/dt = 0')} ve ${tex('dE_{KH}/dt = 0')}.`,
            formula: '\\Sigma \\dot{m}_g = \\Sigma \\dot{m}_ç, \\qquad \\dot{Q} - \\dot{W} = \\Sigma \\dot{m}_ç \\theta_ç - \\Sigma \\dot{m}_g \\theta_g',
          },
          {
            label: 'Tek giriş ve tek çıkış (4-20)',
            reason: `Tek akış varsa ${tex('\\dot{m}_1 = \\dot{m}_2 = \\dot{m}')} ortak paranteze alınır.`,
            formula: '\\dot{Q} - \\dot{W} = \\dot{m}\\left[(h_2 - h_1) + \\frac{V_2^2 - V_1^2}{2} + g(z_2 - z_1)\\right]',
          },
          {
            label: 'Birim kütle formu (4-22, 4-23, 4-26)',
            reason: `Her iki taraf kütle debisi ${tex('\\dot{m}')} ile bölünür; ${tex('\\Delta ke \\cong 0, \\Delta pe \\cong 0')} ise en basit biçim olan ${tex('q - w = \\Delta h')} kalır.`,
            formula: 'q - w = \\Delta h + \\Delta ke + \\Delta pe \\xrightarrow{\\Delta ke, \\Delta pe \\cong 0} q - w = \\Delta h',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Örnek · Şekil 4-19 Hacimsel Debinin Korunmaması (s. 167–168)</div>
          <p>
            Bir hava kompresörüne ${tex('\\dot{m}_1 = 2\\text{ kg/s}')} ve ${tex('\\dot{V}_1 = 1.4\\text{ m}^3/\\text{s}')} ile giren hava, çıkışta sıkıştığı için yoğunluğu artar. Çıkışta kütle debisi yine ${tex('\\dot{m}_2 = 2\\text{ kg/s}')} iken hacimsel debi ${tex('\\dot{V}_2 = 0.8\\text{ m}^3/\\text{s}')}'ye düşer.
          </p>
        `,
        `
          <div class="book-example-tag">Kitaptan Örnek · Şekil 4-24 Yüksek Hızda Kinetik Enerji Duyarlılığı (s. 170)</div>
          <p>
            ${tex('\\Delta ke = (V_2^2 - V_1^2)/2000 = 1\\text{ kJ/kg}')} değişimi için hız artışları:
          </p>
          ${texBlock('0 \\to 45\\text{ m/s}, \\quad 50 \\to 67\\text{ m/s}, \\quad 100 \\to 110\\text{ m/s}, \\quad 200 \\to 205\\text{ m/s}, \\quad 500 \\to 502\\text{ m/s}')}
        `,
      ],
      questions: [
        {
          question: 'Bir hava kompresörünün girişindeki ve çıkışındaki hacimsel debiler neden eşit değildir?',
          options: [
            'Çünkü kütle debisi kompresör içinde kaybolur.',
            'Hava sıkıştırılınca yoğunluğu artar (özgül hacmi azalır); kütle debisi sabit kalsa da çıkış hacimsel debisi küçülür.',
            'Çünkü fan işi hacmi artırır.',
            'Hacimsel debi her zaman sabit kalır.',
          ],
          correctIndex: 1,
          explanation: 'Şekil 4-19: Kütle debisi 2 kg/s sabit kalırken hava sıkıştığı için hacimsel debi 1.4 m³/s\'den 0.8 m³/s\'ye düşer.',
        },
        {
          question: 'Akışkanın hızı 0\'dan yaklaşık 45 m/s\'ye çıkarsa özgül kinetik enerjisi kaç kJ/kg değişir?',
          options: ['0.1 kJ/kg', '1 kJ/kg', '10 kJ/kg', '45 kJ/kg'],
          correctIndex: 1,
          explanation: 'Şekil 4-24: 45² / 2000 ≈ 1 kJ/kg. Bu değer tipik entalpi değişimlerinin yanında çok küçüktür.',
        },
        {
          question: 'Hızı 500 m/s\'den 502 m/s\'ye çıkan bir akışkanın kinetik enerjisi ne kadar artar?',
          options: ['0.002 kJ/kg', 'Yaklaşık 1 kJ/kg', '50 kJ/kg', '250 kJ/kg'],
          correctIndex: 1,
          explanation: '(502² − 500²) / 2000 = 2004 / 2000 ≈ 1 kJ/kg. Yüksek hızlarda küçük hız farkları bile önemli enerji değişimi doğurur (Şekil 4-24).',
        },
        {
          question: '4-10K: Sürekli akışlı bir kontrol hacminde sınır işi (W_sınır) olabilir mi?',
          options: [
            'Evet, basınç yüksekse olur.',
            'Hayır; sürekli akışta kontrol hacminin hacmi ve sınırları zamanla sabit kaldığından sınır işi sıfırdır.',
            'Yalnızca türbinlerde olur.',
            'Isı geçişi varsa olur.',
          ],
          correctIndex: 1,
          explanation: '4-10K: Sürekli akış koşulunda V_KH sabittir; hareketli sınır olmadığından sınır işi sıfırdır.',
        },
        {
          question: 'Kontrol hacmi içinde akışkan özellikleri bir noktadan diğerine değişebilir mi (4-9K)?',
          options: [
            'Hayır, her noktada aynı olmak zorundadır.',
            'Evet, örneğin türbin girişi ile çıkışı farklı sıcaklıktadır; ancak sabit bir noktadaki özellik zamanla değişmez.',
            'Yalnızca sıcaklık sabit kalmalıdır.',
            'Sadece sıvılar için değişir.',
          ],
          correctIndex: 1,
          explanation: 'Şekil 4-14: Sürekli akışlı bir sistemde özellikler konumdan konuma değişir (ör. giriş 300 °C, çıkış 150 °C) fakat saat 13:00 ve 15:00\'te aynı noktada aynıdır.',
        },
      ],
      problems: [
        {
          id: 'p-4-2-heater',
          title: 'Alıştırma 4.2-1 · Sürekli Akışlı Elektrikli Su Isıtıcısı (Şekil 4-20)',
          statement: `Sürekli akışlı bir su ısıtıcısına ${tex('0.2\\text{ kg/s}')} debiyle giren su ${tex('15^\\circ\\text{C}')}'den ${tex('55^\\circ\\text{C}')}'ye ısıtılmaktadır (${tex('c = 4.18\\text{ kJ/kg}\\cdot\\text{K}')}). Isıtıcıdan çevreye ${tex('0.5\\text{ kW}')} ısı kaybı varsa elektrikli ısıtıcı gücü (${tex('|\\dot{W}_e|')}) nedir?`,
          parts: [
            { label: 'Gereken elektrik gücü (|Ẇ_e|)', answer: 33.94, unit: 'kW' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{Q} - \\dot{W} = \\dot{m} c (T_2 - T_1) \\implies -0.5 - (-\\dot{W}_e) = 0.2 \\times 4.18 \\times (55 - 15) = 33.44\\text{ kW}')}.</p>
            <p>Buradan ${tex('|\\dot{W}_e| = 33.44 + 0.5 = 33.94\\text{ kW}')}.</p>
          `,
        },
        {
          id: 'p-4-2-ke',
          title: 'Alıştırma 4.2-2 · Yüksek Hızlı Akışta Enerji Dengesi',
          statement: `Hava ${tex('V_1 = 100\\text{ m/s}')} hızdan ${tex('V_2 = 260\\text{ m/s}')} hıza hızlanmaktadır.`,
          parts: [
            { label: 'Özgül kinetik enerji değişimi (Δke)', answer: 28.8, unit: 'kJ/kg' },
          ],
          solutionHtml: `
            <p>${tex('\\Delta ke = \\frac{V_2^2 - V_1^2}{2000} = \\frac{260^2 - 100^2}{2000} = \\frac{67600 - 10000}{2000} = 28.8\\text{ kJ/kg}')}.</p>
          `,
        },
      ],
    });
  },
  dispose() {
    if (disposeFn) {
      disposeFn();
      disposeFn = null;
    }
  },
};
