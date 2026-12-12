import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { tankFill, tankMass } from '../physics/unsteadyTank.js';
import { buildTankModel } from '../three/models/tankModel.js';

let disposeFn = null;

export const page44 = {
  title: '4.4 Zamanla Değişen Açık Sistemler',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: '4-4',
      sectionNum: 'Bölüm 4.4',
      title: 'Zamanla Değişen Açık Sistemler (Doldurma / Boşaltma)',
      lead: 'Kontrol hacmi içindeki kütle ve enerjinin zamana bağlı değiştiği işlemler. Neden boş bir tank dolarken hat sıcaklığından daha sıcak hale gelir?',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.25, 0.58, 0.95],
            [-1.25, 0.58, 0.55],
            [0.25, 0.25, 0.78],
            [2.3, 0.5, 1.55],
            [0, 1.2, 5.5],
          ],
          lookPoints: [
            [-1.35, 0.45, 0],
            [-0.4, 0.4, 0],
            [0.65, -0.05, 0],
            [0.4, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0, 1.2, 5.5],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Besleme Hattı',
            kicker: '1 · Vana Açılır ve Kütle Birikir',
            title: 'Giren kütle tanktaki kütleyi artırır',
            bodyHtml: `Sürekli akıştan farklı olarak burada çıkış yoktur (${tex('m_ç = 0')}). Başlangıçta boş tanka (${tex('m_1 = 0')}) giren toplam kütle, son kütleye eşit olur.`,
            eqHtml: texBlock('\\Sigma m_g - \\Sigma m_ç = (m_2 - m_1)_{\\text{KH}} \\implies m_g = m_2'),
          },
          {
            short: 'Tank İçi',
            kicker: '2 · Akış İşinin İç Enerjiye Dönüşümü',
            title: 'Borudaki entalpi tankta iç enerjiye dönüşür',
            bodyHtml: `Yalıtılmış (${tex('Q=0')}) sabit hacimli kapta (${tex('W=0')}) gelen gazın taşıdığı entalpi (${tex('h_g = u_g + P_g v_g')}) doğrudan tanktaki iç enerjiye eklenir:`,
            eqHtml: texBlock('0 - 0 = -m_g h_g + m_2 u_2 \\implies u_2 = h_g'),
          },
          {
            short: 'Sıcaklık Sıçraması',
            kicker: '3 · Denge Basıncı ve Son Sıcaklık',
            title: 'İdeal gazda sıcaklık k katına sıçrar',
            bodyHtml: `${tex('u_2 = c_v T_2')} ve ${tex('h_g = c_p T_g')} yerine konduğunda tank içi son sıcaklığın hat sıcaklığının ${tex('k = 1.4')} katına ulaştığı görülür:`,
            eqHtml: texBlock('c_v T_2 = c_p T_g \\implies T_2 = k\\,T_g \\quad (m_2 = \\frac{P_2 V}{R T_2})'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Not:</strong> Düzgün akışlı dengeli açık sistem modelinde kontrol hacmi içindeki özellikler her noktada aynı kabul edilir, ancak zamanla değişebilir; giriş/çıkış şartları ise akış süresince sabittir.
        </aside>
        <p>
          Basınçlı tüplerin doldurulması, boşaltılması veya düdüklü tencerede buhar çıkışı gibi işlemlerde akış belirli bir ${tex('\\Delta t')} aralığında gerçekleşir. Bu yüzden birim zamandaki değişimler yerine toplam kütle ve enerji değişimleri incelenir.
        </p>
        ${texBlock('Q - W = \\Sigma m_ç h_ç - \\Sigma m_g h_g + (m_2 u_2 - m_1 u_1)_{\\text{KH}} \\qquad (4\\text{-}38)')}
      `,
      figureCaption: '<strong>Şekil 4.4-1</strong> Yalıtılmış boş kaba hattan hava dolumu: T_tank = k · T_hat (havada 1.4 kat).',
      setupLab(stage, panel) {
        const model = buildTankModel(stage);
        panel.innerHTML = `<p class="panel-heading">Boş Tank Dolumu (İdeal Gaz: Hava, k=1.4)</p>`;

        const state = { TlineC: 27, P2: 500, V: 2.0 };

        const sT = createSlider({
          id: 'tk-tline',
          label: 'Hat sıcaklığı (T_hat)',
          min: -20,
          max: 150,
          step: 5,
          value: state.TlineC,
          unit: '°C',
          onInput: (v) => {
            state.TlineC = v;
            update();
          },
        });
        const sP = createSlider({
          id: 'tk-p2',
          label: 'Son tank basıncı (P₂)',
          min: 100,
          max: 1000,
          step: 25,
          value: state.P2,
          unit: 'kPa',
          onInput: (v) => {
            state.P2 = v;
            update();
          },
        });
        const sV = createSlider({
          id: 'tk-vol',
          label: 'Tank hacmi (V)',
          min: 0.2,
          max: 5.0,
          step: 0.2,
          value: state.V,
          unit: 'm³',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.V = v;
            update();
          },
        });

        const sFill = createSlider({
          id: 'tk-fill',
          label: 'Dolum ilerlemesini elle incele (t)',
          min: 0,
          max: 100,
          step: 5,
          value: 100,
          unit: '%',
          note: 'Otomatik döngüye dönmek için aşağıdaki düğmeyi kullanın.',
          onInput: (v) => {
            model.setFill(v / 100);
          },
        });

        const loopBtn = document.createElement('button');
        loopBtn.type = 'button';
        loopBtn.className = 'btn';
        loopBtn.textContent = 'Dolum animasyonunu sürekli oynat';
        loopBtn.addEventListener('click', () => model.playLoop());

        const readouts = createReadoutGrid([
          { key: 't2k', label: 'Son sıcaklık (T₂ = k·T_hat)', unit: 'K', tone: 'hot' },
          { key: 't2c', label: 'Son sıcaklık (°C)', unit: '°C', tone: 'hot' },
          { key: 'mass', label: 'Dolum sonu kütle (m₂)', unit: 'kg', tone: 'cold' },
          { key: 'dt', label: 'Sıcaklık artışı (T₂ − T_hat)', unit: 'K' },
        ]);

        panel.append(sT.el, sP.el, sV.el, sFill.el, loopBtn, readouts.el);

        function update() {
          const Tline = cToK(state.TlineC);
          const T2 = tankFill(Tline);
          const m2 = tankMass(state.P2, state.V, T2);
          readouts.update({ t2k: T2.toFixed(1), t2c: kToC(T2).toFixed(1), mass: m2.toFixed(2), dt: `+${(T2 - Tline).toFixed(1)}` });
          model.setParams({ T_line: Tline, T_tank: T2 });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Zamanla Değişen Enerji Denklemleri</h2>
        <p>
          Zamanla değişen açık sistemlerde hem kontrol hacminin başlangıç (${tex('1')}) ve son (${tex('2')}) halleri, hem de sınırdan geçen (${tex('g')}, ${tex('ç')}) kütlelerin entalpileri birlikte hesaba katılır. İntegrallerle uğraşmamak için <strong>düzgün akışlı dengeli açık sistem</strong> modeli kullanılır (s. 189–190):
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Denklem (4-29) ve (4-38) · Düzgün Akışlı Dengeli Açık Sistem</div>
          ${texBlock('\\Sigma m_g - \\Sigma m_ç = (m_2 - m_1)_{\\text{KH}} \\quad (\\text{kg})')}
          ${texBlock('Q - W = \\Sigma m_ç h_ç - \\Sigma m_g h_g + (m_2 u_2 - m_1 u_1)_{\\text{KH}} \\quad (\\text{kJ})')}
        </div>
        <ul>
          <li><strong>İki özel durum — Doldurma:</strong> Çıkış yoksa ${tex('m_ç = 0')} olur; başlangıçta kap boşsa (${tex('m_1 = 0')}) ${tex('m_2 = m_g')} ve yalıtılmış sabit hacimli kapta ${tex('u_2 = h_g')} bulunur.</li>
          <li><strong>Neden tank daha sıcak çıkar?</strong> Borudaki akışkan içeri itilirken arkasındaki akış ${tex('P_g v_g')} kadar akış işi yapar. Bu iş tankın içinde iç enerjiye dönüştüğü için ${tex('u_2 = u_g + P_g v_g = h_g')} olur; ideal gazda ${tex('T_2 = (c_p/c_v) T_g = k\\,T_g')} elde edilir!</li>
          <li><strong>Boşaltma:</strong> Giriş yoksa ${tex('m_g = 0')} olur; çıkan akışın entalpisi zamanla değişiyorsa ortalama sıcaklıkta sabit entalpi (${tex('h_ç \\cong h_{@T_{\\text{ort}}}')}) kabul edilir (Örnek 4-12).</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? T₂ = k · T_hat Kanıtı',
        steps: [
          {
            label: 'Başlangıçta boş tankta kütle dengesi',
            reason: `Çıkış yok (${tex('m_ç = 0')}) ve kap başlangıçta boş (${tex('m_1 = 0')}).`,
            formula: 'm_g - 0 = m_2 - 0 \\implies m_g = m_2',
          },
          {
            label: 'Enerji dengesi (Denklem 4-38)',
            reason: 'Kap yalıtımlı ve rijit olduğu için Q = 0 ve W = 0 alınır.',
            formula: 'Q - W = -m_g h_g + m_2 u_2 - m_1 u_1 \\implies m_2 u_2 = m_g h_g \\implies u_2 = h_g',
            terms: [
              { tex: 'Q = 0', status: 'cancelled', why: 'Tank yalıtımlıdır.' },
              { tex: 'W = 0', status: 'cancelled', why: 'Sabit hacimli kapta sınır işi veya mil işi yoktur.' },
              { tex: 'm_1 u_1 = 0', status: 'cancelled', why: 'Tank başlangıçta boştur (vakum).' },
            ],
          },
          {
            label: 'İdeal gaz yerine koyma (u = c_v T, h = c_p T)',
            reason: `u₂ = h_g eşitliğinde ideal gaz bağıntıları yerine konursa ${tex('k = c_p / c_v')} çarpanı ortaya çıkar:`,
            formula: 'c_v T_2 = c_p T_g \\implies T_2 = \\frac{c_p}{c_v} T_g = k\\,T_g',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-10 Boş Kaba Buhar Dolumu (s. 191–192)</div>
          <p>
            Başlangıçta boş ve yalıtılmış kaba ${tex('1\\text{ MPa}, 300^\\circ\\text{C}')} su buharı (${tex('h_g = 3051.2\\text{ kJ/kg}')}) dolmaktadır. Enerji dengesinden ${tex('u_2 = h_g = 3051.2\\text{ kJ/kg}')} olur. Tablo A-6'dan ${tex('P_2 = 1\\text{ MPa}')} ve ${tex('u_2 = 3051.2\\text{ kJ/kg}')} için ${tex('T_2 = 456.2^\\circ\\text{C}')} bulunur (${tex('+156.2^\\circ\\text{C}')} artış!).
          </p>
        `,
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-11 Düdüklü Tencere (s. 193–195)</div>
          <p>
            ${tex('6\\text{ L}')} (${tex('0.006\\text{ m}^3')}) hacimli tencere ${tex('75\\text{ kPa}')} gösterge basıncında (${tex('P_{\\text{mutlak}} = 175\\text{ kPa}')}) çalışmaktadır. Başlangıçta ${tex('m_1 = 1\\text{ kg}')} su (${tex('u_1 = 497.0\\text{ kJ/kg}')}) varken yarım saat süreyle ${tex('500\\text{ W}')} (${tex('Q = 900\\text{ kJ}')}) ısı verilmekte ve kapaktan ${tex('175\\text{ kPa}')} doymuş buhar (${tex('h_ç = 2700.6\\text{ kJ/kg}')}) çıkmaktadır.
          </p>
          ${texBlock('T = T_{\\text{doy}@175\\text{ kPa}} = 116.06^\\circ\\text{C}, \\qquad 900 = (1 - m_2)(2700.6) + (m_2 u_2 - 497) \\implies x_2 = 0.009 \\implies m_2 = 0.6\\text{ kg}')}
        `,
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-12 Basınçlı Kabın Boşaltılması (s. 195–197)</div>
          <p>
            ${tex('1\\text{ m}^3')} sabit hacimli kapta ${tex('300\\text{ kPa}, 300\\text{ K}')} hava (${tex('m_1 = 3.484\\text{ kg}')}) politropik (${tex('P v^{1.2} = \\text{sabit}')}) olarak ${tex('100\\text{ kPa}')}'a boşalmaktadır (${tex('T_2 = 249.8\\text{ K}, m_2 = 1.395\\text{ kg}, m_ç = 2.089\\text{ kg}')}).
          </p>
          ${texBlock('T_{\\text{ort}} = 274.9\\text{ K} \\;(h_ç = 275.02\\text{ kJ/kg}) \\implies Q = 2.089(275.02) + 1.395(178.14) - 3.484(214.07) = 77.2\\text{ kJ}')}
          <p>
            İntegral modelle (${tex('\\Theta_ç = 583.3\\text{ kJ}')}) tam çözüm ise ${tex('Q = 86.0\\text{ kJ}')} verir (yaklaşık ${tex('1.5\\\\%')} fark).
          </p>
        `,
      ],
      questions: [
        {
          question: 'Başlangıçta vakumlu, yalıtılmış kaba 300 K sıcaklıktaki havadan (k = 1.4) doldurulursa denge sıcaklığı kaç K olur?',
          options: ['214 K', '300 K', '420 K', '600 K'],
          correctIndex: 2,
          explanation: 'T₂ = k · T_hat = 1.4 × 300 = 420 K.',
        },
        {
          question: '4-77K: Boş kaba 30 °C çevre havası dolarken kabın içindeki havanın sıcaklığı neden 150 °C\'ye yükselir?',
          options: [
            'Havanın sürtünmeyle ısınmasından',
            'Giren havanın akış enerjisinin (Pv) kap içinde iç enerjiye dönüşmesinden',
            'Vananın elektrik tüketmesinden',
            'Yükseklik farkından',
          ],
          correctIndex: 1,
          explanation: 'u₂ = h_g = u_g + P_g v_g olduğundan hattan gelen havanın akış işi içeride iç enerjiyi yükseltir.',
        },
        {
          question: '4-74K: Zamanla değişen açık sistemde kontrol hacmine giren kütlenin çıkan kütleye eşit olması gerekir mi?',
          options: [
            'Evet, her zaman eşit olmalıdır.',
            'Hayır, aradaki fark kontrol hacmi içindeki kütle değişimine (m₂ − m₁) eşittir.',
            'Yalnızca sıvılarda eşit olmalıdır.',
            'Yalnızca enerji eşittir.',
          ],
          correctIndex: 1,
          explanation: '4-74K: Σm_g − Σm_ç = (m₂ − m₁)_KH; dolumda m₂ > m₁, boşaltmada m₂ < m₁ olur.',
        },
        {
          question: '4-79K: Yüksek basınçta hava içeren yalıtılmış bir tüpün vanası açılıp hava dışarı çıkarsa tüp içindeki kalan havanın sıcaklığı nasıl değişir?',
          options: [
            'Artar',
            'Değişmez',
            'Düşer, çünkü içeride kalan hava dışarı çıkan havayı itmek için iş yapar ve iç enerjisi azalır',
            'Önce artar sonra sabit kalır',
          ],
          correctIndex: 2,
          explanation: '4-79K ve Örnek 4-12: Kalan hava genişleyip öndeki havayı dışarı iterken soğur.',
        },
        {
          question: '4-76K: Düzgün akışlı dengeli bir açık sistemde sınır işi olabilir mi?',
          options: [
            'Hayır, açık sistemde sınır işi olmaz.',
            'Evet; örneğin bir piston-silindir düzeneğine veya esnek bir balona dolum yapılırken sınırlar hareket ettiği için sınır işi (W_s) olur.',
            'Yalnızca vakumda olur.',
            'Yalnızca buharlarda olur.',
          ],
          correctIndex: 1,
          explanation: '4-76K / Problem 4-85, 4-86: Sabit hacimli tankta W_s = 0\'dır, ancak piston-silindir ve balonlarda sınır işi mevcuttur.',
        },
      ],
      problems: [
        {
          id: 'p-4-80',
          title: 'Problem 4-80 · Vakumlu Şişenin Çevreyle Isıl Dengeye Gelmesi (Şekil P4-80)',
          statement: `${tex('100\\text{ kPa}')} basınç ve ${tex('17^\\circ\\text{C}')} sıcaklıktaki çevrede bulunan ${tex('5\\text{ L}')} (${tex('0.005\\text{ m}^3')}) hacimli boş (vakum) sabit hacimli şişenin vanası açılıyor ve içerideki hava ısıl dengeye (${tex('T_2 = 17^\\circ\\text{C}, P_2 = 100\\text{ kPa}')}) gelene kadar çevreyle ısı alışverişi yapıyor. Isı geçişi Q nedir?`,
          parts: [
            { label: 'Isı geçişi (Q)', answer: -0.5, unit: 'kJ' },
          ],
          solutionHtml: `
            <p>${tex('m_g = m_2')}, ${tex('T_2 = T_0')} olduğundan ${tex('u_2 = u_0')}. Enerji dengesi: ${tex('Q = -m_2 h_0 + m_2 u_2 = m_2(u_0 - h_0) = -m_2 R T_0 = -P_0 V = -(100\\text{ kPa})(0.005\\text{ m}^3) = -0.5\\text{ kJ}')}.</p>
          `,
        },
        {
          id: 'p-4-81',
          title: 'Problem 4-81 · Yalıtılmış Boş Kaba Çevre Havası Dolumu',
          statement: `Sabit hacimli yalıtılmış bir kap başlangıçta tümüyle boştur. Vana açılarak ${tex('95\\text{ kPa}')} basınç ve ${tex('17^\\circ\\text{C}')} (${tex('290.15\\text{ K}')}) sıcaklıktaki çevre havasının kaba girmesi sağlanmaktadır. Basınç ${tex('95\\text{ kPa}')} olduğunda vana kapatılıyor. Son sıcaklığı hesaplayın (${tex('k = 1.4')}).`,
          parts: [
            { label: 'Son sıcaklık (T₂)', answer: 406, unit: 'K' },
          ],
          solutionHtml: `
            <p>${tex('u_2 = h_g \\implies c_v T_2 = c_p T_g \\implies T_2 = k T_g = 1.4 \\times 290.15 = 406.2 \\approx 406\\text{ K}')}.</p>
          `,
        },
        {
          id: 'p-4-82',
          title: 'Problem 4-82 · Kısmen Dolu Tankın Doldurulması (Şekil P4-82)',
          statement: `${tex('2\\text{ m}^3')} hacminde sabit hacimli bir kapta başlangıçta ${tex('100\\text{ kPa}')}, ${tex('22^\\circ\\text{C}')} hava vardır. Kap ${tex('600\\text{ kPa}')}, ${tex('22^\\circ\\text{C}')} hava dağıtım hattına bağlanıp basınç eşitlenene kadar doldurulur. Son halde tank içi ${tex('77^\\circ\\text{C}')}'dir.`,
          tableDataHtml: `Hava Tablo A-17: ${tex('h_{g@295.15\\text{ K}} = 295.17')}, ${tex('u_{1@295.15\\text{ K}} = 210.49')}, ${tex('u_{2@350.15\\text{ K}} = 250.02\\text{ kJ/kg}')}.`,
          parts: [
            { label: '(a) Kaba giren hava kütlesi (m_g)', answer: 9.58, unit: 'kg' },
            { label: '(b) Isı geçişi (Q)', answer: -339.4, unit: 'kJ' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('m_1 = \\frac{100 \\times 2}{0.287 \\times 295.15} = 2.361\\text{ kg}')}, ${tex('m_2 = \\frac{600 \\times 2}{0.287 \\times 350.15} = 11.941\\text{ kg}')}. ${tex('m_g = m_2 - m_1 = 9.58\\text{ kg}')}.</p>
            <p><strong>(b)</strong> ${tex('Q = -9.58(295.17) + 11.941(250.02) - 2.361(210.49) = -339.4\\text{ kJ}')}.</p>
          `,
        },
        {
          id: 'p-4-85',
          title: 'Problem 4-85 · Esnek Helyum Balonunun Şişirilmesi (Şekil P4-85)',
          statement: `Bir uçan balonda başlangıçta ${tex('100\\text{ kPa}')}, ${tex('22^\\circ\\text{C}')} (${tex('295.15\\text{ K}')}) sıcaklıkta ${tex('65\\text{ m}^3')} helyum gazı vardır. Balon ${tex('150\\text{ kPa}')}, ${tex('25^\\circ\\text{C}')} (${tex('298.15\\text{ K}')}) helyum deposuna bağlanıp basınç eşitlenene kadar doldurulur. Balon hacmi basıncıyla doğru orantılı değişmekte olup ısı geçişi ihmal edilmektedir.`,
          tableDataHtml: `Helyum (${tex('k = 1.667')}): ${tex('R = 2.0769, \\; c_v = 3.1156, \\; c_p = 5.1926\\text{ kJ/kg}\\cdot\\text{K}')}. Hacim basınçla orantılı olduğu için ${tex('V_2 = V_1(P_2/P_1) = 97.5\\text{ m}^3')} ve sınır işi ${tex('W_s = \\frac{P_1 + P_2}{2}(V_2 - V_1)')} olur.`,
          parts: [
            { label: 'Balon içi son sıcaklık (T₂)', answer: 320.2, unit: 'K' },
          ],
          solutionHtml: `
            <p>${tex('m_1 = \\frac{100 \\times 65}{2.0769 \\times 295.15} = 10.604\\text{ kg}')}. Sınır işi: ${tex('W_s = \\frac{100 + 150}{2}(97.5 - 65) = 4062.5\\text{ kJ}')}.</p>
            <p>Enerji dengesi: ${tex('-W_s = -(m_2 - m_1)c_p T_g + m_2 c_v T_2 - m_1 c_v T_1')} ve ${tex('m_2 T_2 = \\frac{P_2 V_2}{R}')} yerine konarak ${tex('T_2 = 320.2\\text{ K}')} bulunur.</p>
          `,
        },
        {
          id: 'p-4-94',
          title: 'Problem 4-94 · Yalıtılmış Tanktan Helyum Boşaltma',
          statement: `${tex('0.08\\text{ m}^3')} hacminde yalıtılmış bir kapta başlangıçta ${tex('2\\text{ MPa}')} basınç ve ${tex('80^\\circ\\text{C}')} (${tex('353.15\\text{ K}')}) sıcaklıkta helyum vardır. Vana açılarak başlangıçtaki kütlenin yarısı dışarı çıkana kadar açık tutulmaktadır. Son sıcaklık ve basıncı bulun.`,
          tableDataHtml: `Helyum: ${tex('k = 1.667, \\; c_v = 3.1156, \\; c_p = 5.1926\\text{ kJ/kg}\\cdot\\text{K}')}. Düzgün akışlı dengeli sistem kabulüyle çıkış entalpisi ortalama sıcaklıkta alınır: ${tex('T_ç = (T_1 + T_2)/2')}.`,
          parts: [
            { label: '(a) Son sıcaklık (T₂)', answer: 225, unit: 'K' },
            { label: '(b) Son basınç (P₂)', answer: 637, unit: 'kPa' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('m_2 = m_ç = m_1/2')}. ${tex('0 = m_ç c_p \\frac{T_1 + T_2}{2} + m_2 c_v T_2 - m_1 c_v T_1 \\implies T_2 = T_1 \\frac{4 - k}{2 + k} = 353.15 \\frac{2.333}{3.667} \\approx 225\\text{ K}')}.</p>
            <p><strong>(b)</strong> ${tex('P_2 = P_1 \\frac{m_2}{m_1} \\frac{T_2}{T_1} = 2000 \\times 0.5 \\times \\frac{225}{353.15} = 637\\text{ kPa}')}.</p>
          `,
        },
        {
          id: 'p-4-95',
          title: 'Problem 4-95 · Elektrik Isıtıcılı Boşaltma (Şekil P4-95)',
          statement: `${tex('5\\text{ m}^3')} hacminde yalıtılmış kapta başlangıçta ${tex('500\\text{ kPa}')}, ${tex('52^\\circ\\text{C}')} hava vardır. Vana açılarak basınç ${tex('200\\text{ kPa}')}'a düşürülürken kap içindeki elektrikli ısıtıcı hava sıcaklığını sabit tutmaktadır. Yapılan elektrik işini hesaplayın.`,
          parts: [
            { label: 'Elektrik işi (W_e)', answer: -1500, unit: 'kJ' },
          ],
          solutionHtml: `
            <p>Sıcaklık sabit olduğundan ${tex('h_ç - u = R T')}. Buradan ${tex('-W_e = m_ç R T = (P_1 - P_2)V = (500 - 200)\\times 5 = 1500\\text{ kJ} \\implies W_e = -1500\\text{ kJ}')}.</p>
          `,
        },
        {
          id: 'p-4-96',
          title: 'Problem 4-96 · Sabit Sıcaklıklı Piston-Silindirden Boşaltma',
          statement: `Dikey bir piston-silindir düzeneğinde başlangıçta ${tex('20^\\circ\\text{C}')} sıcaklıkta ${tex('0.2\\text{ m}^3')} hava vardır. Pistonun ağırlığı silindir içindeki basıncı ${tex('300\\text{ kPa}')} tutmaktadır. Vana açılarak hacim yarıya inene kadar hava boşaltılırken sıcaklık sabit kalmaktadır. (a) Kalan hava kütlesini ve (b) ısı geçişini bulun.`,
          parts: [
            { label: '(a) Son halde kalan kütle (m₂)', answer: 0.357, unit: 'kg' },
            { label: '(b) Isı geçişi (Q)', answer: 0, unit: 'kJ' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('m_2 = \\frac{P V_2}{R T} = \\frac{300 \\times 0.1}{0.287 \\times 293.15} = 0.357\\text{ kg}')} (${tex('m_1 = 0.713\\text{ kg}, m_ç = 0.357\\text{ kg}')}).</p>
            <p><strong>(b)</strong> Sabit basınçta sınır işi ${tex('W_s = P(V_2 - V_1) = 300(0.1 - 0.2) = -30\\text{ kJ}')} ve ${tex('m_ç(h_ç - u) = m_ç R T = +30\\text{ kJ}')}. Enerji dengesi: ${tex('Q - (-30) = +30 \\implies Q = 0')}!</p>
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
