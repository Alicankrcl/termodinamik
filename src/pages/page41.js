import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { flowEnergy, flowRate } from '../physics/controlVolume.js';
import { buildControlVolumeModel } from '../three/models/controlVolumeModel.js';

let disposeFn = null;

export const page41 = {
  title: '4.1 Kütle ve Enerji Korunumu',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: '4-1',
      sectionNum: 'Bölüm 4.1',
      title: 'Kontrol Hacimlerinin Termodinamik Çözümlemesi',
      lead: 'Sınırlarından kütle geçişi olan açık sistemlerde neden iç enerji (u) yerine entalpi (h = u + Pv) kullanılır ve genel enerji dengesi nasıl kurulur?',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.3, 0.35, 1.05],
            [-1.7, 0.32, 0.55],
            [-0.1, 0.28, 0.55],
            [2.4, 0.45, 1.25],
            [0.2, 1.5, 5.2],
          ],
          lookPoints: [
            [-1.6, 0, 0],
            [-0.8, 0, 0],
            [0.6, 0, 0],
            [0.4, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0.2, 1.5, 5.2],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Akış İşi',
            kicker: '1 · Sınırdan Giriş ve Sanal Piston',
            title: 'Akışkanı içeri iten iş: Pv',
            bodyHtml: `Bir akışkan paketinin kontrol yüzeyini geçebilmesi için arkadan gelen akışın ${tex('F = P A')} kuvvetiyle onu ${tex('L')} boyunca itmesi gerekir.`,
            eqHtml: texBlock('W_{\\text{akış}} = F L = P A L = P V \\implies w_{\\text{akış}} = P v'),
          },
          {
            short: 'Metalpi',
            kicker: '2 · Kontrol Hacminin İçi',
            title: 'İç enerji + akış işi = Entalpi',
            bodyHtml: `Durgun akışkanın enerjisi ${tex('u + ke + pe')} iken, akan akışkanda ${tex('Pv')} de taşınır. Bu iki büyüklük tek bir özellikte toplanır:`,
            eqHtml: texBlock('\\theta = (u + Pv) + \\frac{V^2}{2} + gz = h + \\frac{V^2}{2} + gz'),
          },
          {
            short: 'Genel Denge',
            kicker: '3 · Çıkış ve Genel Korunum',
            title: 'Kütle geçişli birinci yasa',
            bodyHtml: `Akış işi entalpinin içinde sayıldığı için ${tex('W')} terimi artık yalnızca mil, elektrik ve sınır işini kapsar:`,
            eqHtml: texBlock('\\Sigma m_g - \\Sigma m_ç = \\Delta m_{\\text{KH}}, \\qquad Q - W + \\Sigma E_g - \\Sigma E_ç = \\Delta E_{\\text{KH}}'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Not:</strong> Kontrol yüzeyi fiziksel bir boru duvarı (gerçek sınır) olabileceği gibi, giriş-çıkış kesitlerindeki hayali bir düzlem (sanal sınır) de olabilir (Şekil 4-2).
        </aside>
        <p>
          Kapalı sistemlerde sınırlarından kütle geçmez. Türbin, kompresör veya lüle gibi makinelerde ise akışkan kontrol yüzeyini sürekli geçer; bu bölgelere <strong>kontrol hacmi (KH)</strong> denir. Bir kontrol hacmini çözerken iki temel ilke uygulanır: kütlenin korunumu ve enerjinin korunumu.
        </p>
        ${texBlock('\\dot{m} = \\rho V A = \\frac{V A}{v} \\quad (\\text{kg/s}), \\qquad \\dot{V} = V A \\quad (\\text{m}^3/\\text{s}) \\qquad (4\\text{-}5, 4\\text{-}7)')}
      `,
      figureCaption: '<strong>Şekil 4.1-1</strong> Sanal pistonun akışkan paketini kontrol yüzeyinden içeri itmesi: W_akış = F·L = P·A·L = P·V.',
      setupLab(stage, panel) {
        const model = buildControlVolumeModel(stage);
        panel.innerHTML = `<p class="panel-heading">Akış İşi ve Metalpi (θ) Simülatörü</p>`;

        const state = { P: 200, v: 0.45, V: 45, u: 250 };

        const sP = createSlider({
          id: 'cv-p',
          label: 'Akış basıncı (P)',
          min: 50,
          max: 600,
          step: 10,
          value: state.P,
          unit: 'kPa',
          onInput: (val) => {
            state.P = val;
            update();
          },
        });
        const sVspec = createSlider({
          id: 'cv-vspec',
          label: 'Özgül hacim (v)',
          min: 0.1,
          max: 1.2,
          step: 0.05,
          value: state.v,
          unit: 'm³/kg',
          format: (x) => x.toFixed(2),
          onInput: (val) => {
            state.v = val;
            update();
          },
        });
        const sVel = createSlider({
          id: 'cv-vel',
          label: 'Akış hızı (V)',
          min: 0,
          max: 220,
          step: 5,
          value: state.V,
          unit: 'm/s',
          onInput: (val) => {
            state.V = val;
            update();
          },
        });

        const readouts = createReadoutGrid([
          { key: 'wflow', label: 'Akış işi (Pv)', unit: 'kJ/kg', tone: 'hot' },
          { key: 'h', label: 'Entalpi (u + Pv)', unit: 'kJ/kg' },
          { key: 'ke', label: 'Kinetik enerji (V²/2)', unit: 'kJ/kg', tone: 'cold' },
          { key: 'theta', label: 'Akan toplam enerji (θ)', unit: 'kJ/kg' },
          { key: 'mdot', label: 'Kütle debisi (A=0.02 m²)', unit: 'kg/s' },
          { key: 'vdot', label: 'Hacimsel debi (VA)', unit: 'm³/s' },
        ]);

        panel.append(sP.el, sVspec.el, sVel.el, readouts.el);

        function update() {
          const res = flowEnergy({ u: state.u, P: state.P, v: state.v, V: state.V, z: 0 });
          const fr = flowRate(1 / state.v, state.V, 0.02);
          readouts.update({
            wflow: res.wFlow.toFixed(1),
            h: res.h.toFixed(1),
            ke: res.ke.toFixed(2),
            theta: res.theta.toFixed(1),
            mdot: fr.mdot.toFixed(2),
            vdot: fr.Vdot.toFixed(3),
          });
          model.setParams({
            pressureRatio: state.P / 200,
            flowSpeed: Math.max(0.35, state.V / 55),
          });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Enerji Denklemleri</h2>
        <p>
          <strong>1. Kütlenin Korunumu:</strong> Bir kontrol hacmine giren ve çıkan toplam kütleler arasındaki fark, kontrol hacminin kendi içindeki kütle değişimine eşittir:
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Denklem (4-2) · Genel Kütle Korunumu</div>
          ${texBlock('\\Sigma m_g - \\Sigma m_ç = \\Delta m_{\\text{KH}} \\quad (\\text{kg})')}
        </div>
        <p>
          Boru içindeki gerçek hız dağılımı duvarda sıfır, merkezde maksimumdur (Şekil 4-6). Termodinamik çözümlemede kesit boyunca tek bir <strong>ortalama hız</strong> (${tex('V_{\\text{ort}}')}) kabul edilerek <em>bir boyutlu akış</em> modeli kurulur: ${tex('\\dot{m} = \\rho V_{\\text{ort}} A = \\rho \\dot{V} = \\dot{V}/v')}.
        </p>

        <p>
          <strong>2. Akış İşi (Pv) ve Enerjinin Korunumu:</strong> Kapalı sistemden farklı olarak kontrol hacminin enerjisi yalnızca ısı (${tex('Q')}) ve iş (${tex('W')}) ile değil, sınırdan giren/çıkan kütlelerin taşıdığı enerji (${tex('\\Sigma E_g, \\Sigma E_ç')}) ile de değişir (Şekil 4-8).
        </p>
        <aside class="margin-note is-warning">
          <strong>Dikkat:</strong> Akış yoksa akış işi de yoktur! Durgun akışkanda birim kütle enerjisi ${tex('e = u + V^2/2 + gz')}, akan akışkanda ise ${tex('\\theta = h + V^2/2 + gz')} kullanılır.
        </aside>
        <div class="equation-card">
          <div class="equation-card-title">Denklem (4-8), (4-12) ve (4-13) · Genel Enerji Dengesi ve Metalpi</div>
          ${texBlock('Q - W + \\Sigma E_g - \\Sigma E_ç = \\Delta E_{\\text{KH}}')}
          ${texBlock('w_{\\text{akış}} = P v, \\qquad e = u + \\frac{V^2}{2} + gz, \\qquad \\theta = Pv + e = h + \\frac{V^2}{2} + gz \\quad (\\text{kJ/kg})')}
        </div>
        <ul>
          <li><strong>Isı işareti (${tex('Q')}):</strong> Kontrol hacmine giren ısı pozitif (+), çevreye kaybedilen ısı negatif (−) alınır. Yalıtılmış (adyabatik) sistemde ${tex('Q = 0')}'dır.</li>
          <li><strong>İş işareti (${tex('W')}):</strong> Kontrol hacminin dışarı verdiği iş (türbin) pozitif (+), sisteme verilen elektrik/mil/sınır işi (kompresör, ısıtıcı tel) negatif (−) alınır. Akış işi ${tex('Pv')} artık entalpinin (${tex('h')}) içinde olduğu için ${tex('W')} terimine ayrıca yazılmaz!</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Akış İşi ve Metalpi (θ)',
        steps: [
          {
            label: 'Sanal piston kuvveti (4-9)',
            reason: `${tex('A')} kesit alanına ${tex('P')} basıncı etki ettiğinde akışkanı iten kuvvet yazılır.`,
            formula: 'F = P A',
          },
          {
            label: 'Akış işi (4-10, 4-11)',
            reason: `Akışkan paketi ${tex('L')} kadar itilip sınırdan içeri girdiğinde yapılan iş hacim cinsinden yazılır; kütleye bölününce ${tex('Pv')} elde edilir.`,
            formula: 'W_{\\text{akış}} = F L = P A L = P V \\implies w_{\\text{akış}} = P v \\quad (\\text{kJ/kg})',
          },
          {
            label: 'Akan akışkanın toplam enerjisi (4-13)',
            reason: `Durgun enerjinin (${tex('e = u + ke + pe')}) üzerine akış işi ${tex('Pv')} eklenir ve ${tex('u + Pv = h')} yerine konur. J. Kestin bu büyüklüğe metalpi adını vermiştir.`,
            formula: '\\theta = P v + e = (u + P v) + \\frac{V^2}{2} + gz = h + \\frac{V^2}{2} + gz',
            terms: [
              { tex: 'h = u + Pv', status: 'kept', why: 'İç enerji ve akış işi tek bir özellikte toplanır.' },
              { tex: 'W_{\\text{diğer}}', status: 'kept', why: 'Akış işi entalpiye dahil edildiği için W artık yalnızca mil, elektrik ve sınır işini kapsar.' },
            ],
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Temel Örnek · Şekil 4-5 Kütle Korunumu (s. 161)</div>
          <p>
            Bir kontrol hacmine akış süresince toplam ${tex('7\\text{ kg}')} kütle girmekte ve ${tex('2\\text{ kg}')} kütle çıkmaktadır. Kontrol hacmi içindeki kütle değişimi nedir?
          </p>
          ${texBlock('\\Sigma m_g - \\Sigma m_ç = \\Delta m_{\\text{KH}} \\implies 7\\text{ kg} - 2\\text{ kg} = +5\\text{ kg}')}
        `,
        `
          <div class="book-example-tag">Uygulama Örneği · Metalpi (θ) ve Akış İşi Hesabı</div>
          <p>
            ${tex('300\\text{ kPa}')} basınçtaki havanın iç enerjisi ${tex('u = 214.07\\text{ kJ/kg}')}, özgül hacmi ${tex('v = 0.287\\text{ m}^3/\\text{kg}')}, hızı ${tex('60\\text{ m/s}')} ve yüksekliği ${tex('z = 15\\text{ m}')} olsun. Akış işi, entalpi ve toplam enerji (${tex('\\theta')}) hesaplanır:
          </p>
          ${texBlock('w_{\\text{akış}} = Pv = 300 \\times 0.287 = 86.10\\text{ kJ/kg}, \\qquad h = u + Pv = 214.07 + 86.10 = 300.17\\text{ kJ/kg}')}
          ${texBlock('ke = \\frac{60^2}{2000} = 1.80\\text{ kJ/kg}, \\quad pe = \\frac{9.807 \\times 15}{1000} = 0.147\\text{ kJ/kg} \\implies \\theta = 302.12\\text{ kJ/kg}')}
        `,
      ],
      questions: [
        {
          question: 'Açık sistemlerin enerji denkleminde iç enerji (u) yerine neden entalpi (h) kullanılır?',
          options: [
            'Açık sistemlerde akışkanın iç enerjisi sıfırdır.',
            'Akışkanın kontrol hacmine girip çıkması için gereken akış işi (Pv) ile iç enerji (u) toplamı entalpiyi (h = u + Pv) verir.',
            'Entalpi her zaman sıcaklıktan bağımsızdır.',
            'Sadece gazlarda geçerli bir birim dönüşümüdür.',
          ],
          correctIndex: 1,
          explanation: 'Entalpi kullanımı, akış işinin (Pv) enerji denkleminde ayrıca hesaplanması gereğini ortadan kaldırır.',
        },
        {
          question: 'Durgun haldeki bir akışkanın akış enerjisi (akış işi) var mıdır (4-5K)?',
          options: [
            'Evet, basıncı sıfırdan büyükse akış işi vardır.',
            'Hayır, akış işi yalnızca sınırları geçen bir akış varken anlamlıdır.',
            'Yalnızca potansiyel enerji yüksekse vardır.',
            'Yalnızca mükemmel gazlarda vardır.',
          ],
          correctIndex: 1,
          explanation: '4-5K / s. 164: Akış işi akışkanın sınırdan içeri girmesi veya dışarı çıkması sırasında yapılan iştir; akış yoksa akış işi de yoktur.',
        },
        {
          question: '4-7K: Ilık bir odaya dışarıdan soğuk hava sızmakta, ancak içeriden dışarı hava sızmamaktadır. Süre sonunda odanın enerjisi nasıl değişir?',
          options: [
            'Sıcaklık düştüğü için toplam enerji kesinlikle azalır.',
            'Sınırlarından sadece içeri kütle (ve enerji) girdiği için, ısı kaybı yoksa odanın toplam enerjisi artar.',
            'Kütle girişi enerjiyi değiştirmez.',
            'Sıfıra eşitlenir.',
          ],
          correctIndex: 1,
          explanation: '4-7K: Dışarıdan odaya giren soğuk havanın da pozitif bir entalpisi (h_g > 0) vardır. İş ve ısı kaybı yoksa ΔE_KH = +m_g h_g > 0 olur.',
        },
        {
          question: 'Sıcaklık ve hızın bir kesit boyunca aynı değerde olması neyle ifade edilir?',
          options: ['Sürekli (steady) hal', 'Düzgün (üniform) akış', 'Adyabatik sınır', 'İzentalpik hal'],
          correctIndex: 1,
          explanation: 'Sürekli zamanla değişmemeyi, düzgün ise belirli bir bölgede/kesitte konuma göre değişmemeyi ifade eder (s. 160).',
        },
        {
          question: 'Birim kütledeki kinetik enerjiyi kJ/kg cinsinden bulmak için V²/2 ifadesi kaça bölünür?',
          options: ['10', '100', '1000', '9.807'],
          correctIndex: 2,
          explanation: '1 m²/s² = 1 J/kg olduğundan kJ/kg cinsinden sonuç elde etmek için 1000 ile bölünür.',
        },
        {
          question: 'Kütle debisi ile hacimsel debi arasındaki doğru ilişki hangisidir (4-2K)?',
          options: ['ṁ = V̇ / ρ', 'ṁ = ρ · V̇ = V̇ / v', 'V̇ = ρ · ṁ', 'ṁ = V · A / ρ'],
          correctIndex: 1,
          explanation: 'Denklem (4-7): ṁ = ρ V̇ = V̇ / v.',
        },
      ],
      problems: [
        {
          id: 'p-4-1-debi',
          title: 'Alıştırma 4.1-1 · Hava Borusunda Kütle ve Hacimsel Debi',
          statement: `Kesit alanı ${tex('A = 0.05\\text{ m}^2')} olan bir borudan hava ${tex('120\\text{ kPa}')} basınç, ${tex('27^\\circ\\text{C}')} (${tex('300.15\\text{ K}')}) sıcaklıkta ve ${tex('V = 12\\text{ m/s}')} ortalama hızla akmaktadır (${tex('R = 0.287\\text{ kJ/kg}\\cdot\\text{K}')}).`,
          parts: [
            { label: '(a) Hacimsel debi (V̇)', answer: 0.60, unit: 'm³/s' },
            { label: '(b) Özgül hacim (v)', answer: 0.718, unit: 'm³/kg' },
            { label: '(c) Kütle debisi (ṁ)', answer: 0.836, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('\\dot{V} = V \\cdot A = 12 \\times 0.05 = 0.60\\text{ m}^3/\\text{s}')}.</p>
            <p><strong>(b)</strong> ${tex('v = R T / P = 0.287 \\times 300.15 / 120 = 0.7179 \\approx 0.718\\text{ m}^3/\\text{kg}')}.</p>
            <p><strong>(c)</strong> ${tex('\\dot{m} = \\dot{V} / v = 0.60 / 0.7179 = 0.836\\text{ kg/s}')}.</p>
          `,
        },
        {
          id: 'p-4-1-theta',
          title: 'Alıştırma 4.1-2 · Akış İşi ve Metalpi (θ)',
          statement: `Bir boruda ${tex('250\\text{ kPa}')} basınç, ${tex('v = 0.40\\text{ m}^3/\\text{kg}')}, ${tex('u = 240\\text{ kJ/kg}')} ve ${tex('V = 100\\text{ m/s}')} hızla akan akışkanın potansiyel enerjisi ihmal ediliyor.`,
          parts: [
            { label: '(a) Akış işi (w_akış = Pv)', answer: 100, unit: 'kJ/kg' },
            { label: '(b) Entalpi (h)', answer: 340, unit: 'kJ/kg' },
            { label: '(c) Akan toplam enerji (θ)', answer: 345, unit: 'kJ/kg' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('w_{\\text{akış}} = Pv = 250 \\times 0.40 = 100\\text{ kJ/kg}')}.</p>
            <p><strong>(b)</strong> ${tex('h = u + Pv = 240 + 100 = 340\\text{ kJ/kg}')}.</p>
            <p><strong>(c)</strong> ${tex('ke = 100^2 / 2000 = 5\\text{ kJ/kg} \\implies \\theta = h + ke = 340 + 5 = 345\\text{ kJ/kg}')}.</p>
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
