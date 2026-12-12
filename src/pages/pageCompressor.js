import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { compressorGas, pump } from '../physics/turbomachinery.js';
import { buildCompressorModel } from '../three/models/compressorModel.js';

let disposeFn = null;

export const pageCompressor = {
  title: '4.3.2b Kompresörler ve Pompalar',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'kompresor',
      sectionNum: 'Bölüm 4.3.2b',
      title: 'Kompresörler, Fanlar ve Pompalar',
      lead: 'Akışkanın basıncını yükseltmek için dışarıdan mil işi verilen makineler.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.2, 0.58, 0.95],
            [-0.95, 0.54, 0.36],
            [0.45, 0.34, 0.28],
            [2.65, 0.42, 0.95],
            [0.2, 1.4, 5.4],
          ],
          lookPoints: [
            [-1.3, 0.1, 0],
            [0.0, 0.1, 0],
            [1.1, 0.05, 0],
            [0.2, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0.2, 1.4, 5.4],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Geniş Emiş',
            kicker: '1 · Düşük Basınçlı Emiş Ağzı',
            title: 'Büyük özgül hacimli hava içeri çekilir',
            bodyHtml: `Kompresör girişinde gazın yoğunluğu düşüktür; bu yüzden giriş kademesinin kesit alanı ve kanat boyları geniştir.`,
            eqHtml: texBlock('\\dot{V}_1 = \\dot{m}\\,v_1'),
          },
          {
            short: 'Sıkıştırma',
            kicker: '2 · Daralan Kademeler',
            title: 'Dışarıdan mil işi verilir (W < 0)',
            bodyHtml: `Dönen rotor kademeleri gazı daralan gövdeye iter; sıkışan gazın hem basıncı hem de sıcaklığı (${tex('h_2 > h_1')}) yükselir.`,
            eqHtml: texBlock('\\dot{Q} - \\dot{W} = \\dot{m}(h_2 - h_1), \\qquad \\dot{W} < 0'),
          },
          {
            short: 'Yüksek P Çıkış',
            kicker: '3 · Basınçlı Çıkış ve Sıvı Pompası',
            title: 'Gaz sıkıştırma vs sıvı pompalama',
            bodyHtml: `Sıvılarda özgül hacim (${tex('v = 0.001\\text{ m}^3/\\text{kg}')}) çok küçük olduğundan aynı basınç artışında pompa gücü gaz kompresöründen yüzlerce kat azdır:`,
            eqHtml: texBlock('\\dot{W}_{\\text{giren, gaz}} = \\dot{m}\\,c_p(T_2 - T_1), \\qquad \\dot{W}_{\\text{giren, pompa}} = \\dot{m}\\,v(P_2 - P_1)'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Ayırım:</strong> Fanlar düşük basınç artışıyla gaz hareketi sağlar, kompresörler gazı yüksek basınca sıkıştırır, pompalar ise sıvıları basar.
        </aside>
        <p>
          Türbinin tersine kompresör, fan ve pompalar dışarıdan dönen bir mil aracılığıyla güç alırlar; bu yüzden enerji denkleminde iş terimi negatiftir (${tex('\\dot{W} < 0')}). Gaz sıkıştırılırken yoğunluk arttığı için kompresör gövdesi çıkışa doğru daralır.
        </p>
        ${texBlock('\\dot{W}_{\\text{giren}} = -\\dot{W} = \\dot{m}(h_2 - h_1) \\quad (\\text{kW})')}
      `,
      figureCaption: '<strong>Şekil 4.3-3</strong> Eksenel gaz kompresörü (soldan sağa daralan gövde) veya santrifüj sıvı pompası modeli.',
      setupLab(stage, panel) {
        const model = buildCompressorModel(stage);
        panel.innerHTML = `<p class="panel-heading">Kompresör (Hava) / Pompa (Su) Hesabı</p>`;

        const toggleRow = document.createElement('div');
        toggleRow.className = 'toggle-row';
        const btnComp = document.createElement('button');
        btnComp.type = 'button';
        btnComp.className = 'toggle-btn is-active';
        btnComp.textContent = 'Hava Kompresörü';
        const btnPump = document.createElement('button');
        btnPump.type = 'button';
        btnPump.className = 'toggle-btn';
        btnPump.textContent = 'Su Pompası';
        toggleRow.append(btnComp, btnPump);

        const state = { mode: 'comp', T1C: 27, P1: 100, P2: 800, mdot: 1.5, eta: 1.0 };

        const sT1 = createSlider({
          id: 'cmp-t1',
          label: 'Giriş sıcaklığı (T₁)',
          min: -10,
          max: 80,
          step: 2,
          value: state.T1C,
          unit: '°C',
          onInput: (v) => {
            state.T1C = v;
            update();
          },
        });
        const sP2 = createSlider({
          id: 'cmp-p2',
          label: 'Çıkış basıncı (P₂, P₁=100 kPa)',
          min: 150,
          max: 1200,
          step: 25,
          value: state.P2,
          unit: 'kPa',
          onInput: (v) => {
            state.P2 = v;
            update();
          },
        });
        const sMdot = createSlider({
          id: 'cmp-mdot',
          label: 'Kütle debisi (ṁ)',
          min: 0.2,
          max: 10,
          step: 0.2,
          value: state.mdot,
          unit: 'kg/s',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.mdot = v;
            update();
          },
        });
        const sEta = createSlider({
          id: 'cmp-eta',
          label: 'Kayıp parametresi / İzentropik verim (η)',
          min: 0.65,
          max: 1.0,
          step: 0.01,
          value: state.eta,
          unit: '',
          note: 'İsteğe bağlı ek parametre (Bölüm 4 dışı; kayıpsız = 1.00).',
          format: (x) => x.toFixed(2),
          onInput: (v) => {
            state.eta = v;
            update();
          },
        });

        const readouts = createReadoutGrid([
          { key: 't2', label: 'Çıkış sıcaklığı (T₂)', unit: '°C', tone: 'hot' },
          { key: 'win', label: 'Gereken güç (Ẇ_giren)', unit: 'kW', tone: 'hot' },
          { key: 'wsign', label: 'İşaretli güç (Ẇ)', unit: 'kW' },
          { key: 'wspec', label: 'Özgül iş (w)', unit: 'kJ/kg' },
        ]);

        panel.append(toggleRow, sT1.el, sP2.el, sMdot.el, sEta.el, readouts.el);

        function setMode(m) {
          state.mode = m;
          btnComp.classList.toggle('is-active', m === 'comp');
          btnPump.classList.toggle('is-active', m === 'pump');
          sT1.el.hidden = m === 'pump';
          sEta.el.hidden = m === 'pump';
          update();
        }
        btnComp.addEventListener('click', () => setMode('comp'));
        btnPump.addEventListener('click', () => setMode('pump'));

        function update() {
          const T1 = cToK(state.T1C);
          if (state.mode === 'comp') {
            const res = compressorGas(T1, state.P1, state.P2, state.eta, state.mdot);
            readouts.update({
              t2: `${kToC(res.T2).toFixed(1)} (${res.T2.toFixed(1)} K)`,
              win: res.W_in_kW.toFixed(1),
              wsign: res.W_kW.toFixed(1),
              wspec: res.w.toFixed(1),
            });
            model.setParams({ T1, T2: res.T2, powerInKw: res.W_in_kW, isPump: false });
          } else {
            const res = pump(state.P2 - state.P1, state.mdot);
            readouts.update({
              t2: `${state.T1C.toFixed(1)} (sabit)`,
              win: res.W_in_kW.toFixed(2),
              wsign: res.W_kW.toFixed(2),
              wspec: res.w.toFixed(2),
            });
            model.setParams({ T1, T2: T1, powerInKw: res.W_in_kW * 40, isPump: true });
          }
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Kompresör / Pompa Enerji Denklemleri</h2>
        <p>
          <strong>1. Gaz Kompresörleri:</strong> Adyabatik kompresörde verilen mekanik iş gazın entalpisini yükseltir (${tex('T_2 > T_1')}). Eğer kompresör gövdesi soğutuluyorsa çevreye ısı geçişi (${tex('\\dot{Q} < 0')}) denklemde mutlaka tutulur:
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Kompresör ve Pompa Enerji Denklemleri</div>
          ${texBlock('\\dot{Q} - \\dot{W} = \\dot{m}(h_2 - h_1) \\implies \\dot{W}_{\\text{giren}} = \\dot{m}(h_2 - h_1) - \\dot{Q} \\quad (\\text{kW})')}
          ${texBlock('\\text{Sıkıştırılamaz sıvı pompası (}T_2 = T_1, q = 0\\text{): } \\dot{W}_{\\text{giren}} = \\dot{m}\\,v(P_2 - P_1)')}
        </div>
        <p>
          <strong>2. Neden sıvı pompalamak gaz sıkıştırmaktan çok daha az iş ister?</strong> Çünkü pompa gücü ${tex('v \\Delta P')} ile orantılıdır. Suyun özgül hacmi (${tex('0.001\\text{ m}^3/\\text{kg}')}) havanınkinin yaklaşık binde biri olduğundan aynı basınç artışı için sıvı pompası çok daha az güç tüketir!
        </p>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Kompresör ve Sıvı Pompası',
        steps: [
          {
            label: 'Sürekli akış enerji dengesi (4-22)',
            reason: 'Adyabatik ve Δke ≈ 0, Δpe ≈ 0 kabulleriyle enerji dengesi yazılır.',
            formula: 'q - w = \\Delta h + \\Delta ke + \\Delta pe \\implies -w = h_2 - h_1',
            terms: [
              { tex: 'q \\cong 0', status: 'cancelled', why: 'Soğutma ceketli özel kompresörler dışında adyabatik kabul edilir.' },
              { tex: 'w < 0', status: 'kept', why: 'Sisteme dışarıdan iş verildiği için w negatiftir; −w pozitiftir.' },
              { tex: '\\Delta ke, \\Delta pe \\cong 0', status: 'cancelled', why: 'Entalpi artışının yanında ihmal edilir.' },
            ],
          },
          {
            label: 'İdeal gaz ve sıkıştırılamaz sıvı farkı',
            reason: 'Gazda Δh = c_p(T₂−T₁), izotermal sıvı pompasında ise Δh = v(P₂−P₁) olur.',
            formula: '\\dot{W}_{\\text{giren, gaz}} = \\dot{m}\\,c_p(T_2 - T_1), \\qquad \\dot{W}_{\\text{giren, pompa}} = \\dot{m}\\,v(P_2 - P_1)',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-3 Hava Kompresörü (s. 175)</div>
          <p>
            ${tex('100\\text{ kPa}, 280\\text{ K}')} sıcaklıktaki hava sürekli akışlı kompresörde ${tex('600\\text{ kPa}, 400\\text{ K}')} haline sıkıştırılmaktadır. Debi ${tex('0.02\\text{ kg/s}')} ve çevreye ısı geçişi ${tex('q = -16\\text{ kJ/kg}')}'dır.
          </p>
          ${texBlock('-16 - w = h_2 - h_1 = 400.98 - 280.13 \\implies w = -136.85\\text{ kJ/kg}')}
          ${texBlock('\\dot{W} = \\dot{m}\\,w = (0.02)(-136.85) = -2.74\\text{ kW}')}
        `,
        `
          <div class="book-example-tag">Uygulama Örneği · Sıvı Pompası Güç Hesabı</div>
          <p>
            Bir pompa ${tex('20^\\circ\\text{C}')} sıcaklıktaki suyu (${tex('v = 0.001\\text{ m}^3/\\text{kg}')}) ${tex('100\\text{ kPa}')}'dan ${tex('700\\text{ kPa}')} basınca ${tex('5\\text{ kg/s}')} debiyle basmaktadır:
          </p>
          ${texBlock('\\dot{W}_{\\text{giren}} = \\dot{m}\\,v(P_2 - P_1) = 5 \\times 0.001 \\times (700 - 100) = 3.0\\text{ kW}')}
        `,
      ],
      questions: [
        {
          question: '4-30K: Adyabatik bir kompresörde hava sıkıştırılırken sıcaklığı neden artar?',
          options: [
            'Çünkü çevre havası kompresörü ısıtır.',
            'Sisteme verilen mekanik iş akışkanın iç enerjisini ve entalpisini artırdığı için',
            'Havanın yoğunluğu azaldığı için',
            'Kinetik enerji ısıya dönüştüğü için',
          ],
          correctIndex: 1,
          explanation: '4-30K: Dışarıdan verilen mil işi doğrudan gazın iç enerjisine ve dolayısıyla sıcaklığına eklenir.',
        },
        {
          question: '4-28K / 4-29K: Sürekli akışlı bir hava kompresörünün giriş ve çıkışı karşılaştırıldığında hangisi doğrudur?',
          options: [
            'Hava yoğunluğu ve hacimsel debisi giriş-çıkışta eşittir.',
            'Çıkışta hava yoğunluğu artar, bu yüzden kütle debisi sabit kalsa da çıkış hacimsel debisi girişten küçüktür.',
            'Kütle debisi çıkışta azalır.',
            'Hacimsel debi çıkışta artar.',
          ],
          correctIndex: 1,
          explanation: 'Basınç artışı yoğunluğu artırır; V̇ = ṁ/ρ olduğundan çıkış hacimsel debisi daha küçüktür.',
        },
        {
          question: 'Sıcaklık değişimi olmayan bir su pompasında Δh terimi hangi ifadeye indirgenir?',
          options: ['c_p ΔT', 'v(P₂ − P₁)', 'V²/2', 'R ΔT'],
          correctIndex: 1,
          explanation: 'Sıvılar sıkıştırılamaz olduğundan Δh = c(T₂ − T₁) + v(P₂ − P₁) ifadesinden T₂ = T₁ iken vΔP kalır (s. 184).',
        },
        {
          question: 'Kompresör için hesaplanan güç Ẇ = −500 kW bulunmuşsa eksi işareti ne anlama gelir?',
          options: [
            'Hesapta hata vardır.',
            'Kompresör güç tüketmektedir (çevreden kontrol hacmine 500 kW iş verilmektedir).',
            'Hava geri akmaktadır.',
            'Çevreye 500 kW ısı kaybı vardır.',
          ],
          correctIndex: 1,
          explanation: 'Kontrol hacmine giren iş negatif (−) işaretlidir.',
        },
      ],
      problems: [
        {
          id: 'p-4-39',
          title: 'Problem 4-39 · Gaz Türbinli Santral Kompresörü',
          statement: `Kompresöre ${tex('100\\text{ kPa}')}, ${tex('25^\\circ\\text{C}')} hava düşük hızla girmekte; ${tex('1\\text{ MPa}')}, ${tex('347^\\circ\\text{C}')} ve ${tex('90\\text{ m/s}')} hızla çıkmaktadır. Soğutma nedeniyle havadan dakikada ${tex('1500\\text{ kJ}')} ısı çekilmekte ve kompresör gücü ${tex('250\\text{ kW}')} olmaktadır. Hava debisini bulun.`,
          tableDataHtml: `Hava Tablo A-17: ${tex('h_{@298.15\\text{ K}} = 298.18\\text{ kJ/kg}')}, ${tex('h_{@620.15\\text{ K}} = 628.07\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Hava kütle debisi (ṁ)', answer: 0.680, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{Q} = -1500/60 = -25\\text{ kW}')}, ${tex('\\dot{W} = -250\\text{ kW}')}. Enerji dengesi: ${tex('-25 - (-250) = \\dot{m}\\left[(628.07 - 298.18) + \\frac{90^2 - 0}{2000}\\right] \\implies 225 = \\dot{m}(329.89 + 4.05)')}.</p>
            <p>Buradan ${tex('\\dot{m} = 225 / 333.94 = 0.674 \\dots 0.680\\text{ kg/s}')} (tablo veya sabit ${tex('c_p')} yuvarlamasına göre ±%1 içinde).</p>
          `,
        },
        {
          id: 'p-4-40',
          title: 'Problem 4-40 · Soğutmalı Hava Kompresörü',
          statement: `Sürekli akışlı bir kompresöre ${tex('100\\text{ kPa}')}, ${tex('22^\\circ\\text{C}')} hava ${tex('150\\text{ m}^3/\\text{dakika}')} hacimsel debiyle girmekte ve ${tex('1\\text{ MPa}')} basınca sıkıştırılmaktadır. Gövdedeki soğutma suyuyla havadan ${tex('16\\text{ kJ/kg}')} ısı çekilmekte, kompresör gücü ${tex('500\\text{ kW}')} olmaktadır.`,
          parts: [
            { label: '(a) Kütle debisi (ṁ)', answer: 2.95, unit: 'kg/s' },
            { label: '(b) Çıkış sıcaklığı (T₂)', answer: 174, unit: '°C' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('v_1 = 0.287 \\times 295.15 / 100 = 0.8471\\text{ m}^3/\\text{kg}')}. ${tex('\\dot{V}_1 = 150 / 60 = 2.5\\text{ m}^3/\\text{s} \\implies \\dot{m} = 2.5 / 0.8471 = 2.95\\text{ kg/s}')}.</p>
            <p><strong>(b)</strong> ${tex('w = -500 / 2.95 = -169.49\\text{ kJ/kg}')}. ${tex('-16 - (-169.49) = 1.005(T_2 - 22) \\implies T_2 \\approx 174^\\circ\\text{C}')}.</p>
          `,
        },
        {
          id: 'p-4-42',
          title: 'Problem 4-42 · Karbon Dioksit Kompresörü',
          statement: `Karbon dioksit (${tex('R = 0.1889\\text{ kJ/kg}\\cdot\\text{K}')}) adyabatik bir kompresöre ${tex('100\\text{ kPa}')}, ${tex('300\\text{ K}')} ve ${tex('0.5\\text{ kg/s}')} debiyle girerek ${tex('600\\text{ kPa}')}, ${tex('450\\text{ K}')} haline sıkıştırılmaktadır.`,
          tableDataHtml: `${tex('\\text{CO}_2')} Tablo A-2b/A-20: ${tex('300-450\\text{ K}')} arasında ${tex('\\Delta h = 137.6\\text{ kJ/kg}')} (ortalama ${tex('c_p \\approx 0.917\\text{ kJ/kg}\\cdot\\text{K}')}).`,
          parts: [
            { label: '(a) Giriş hacimsel debisi (V̇₁)', answer: 0.28, unit: 'm³/s' },
            { label: '(b) Gereken güç (|Ẇ|)', answer: 68.8, unit: 'kW' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('v_1 = 0.1889 \\times 300 / 100 = 0.5667\\text{ m}^3/\\text{kg}')}. ${tex('\\dot{V}_1 = 0.5 \\times 0.5667 = 0.283 \\approx 0.28\\text{ m}^3/\\text{s}')}.</p>
            <p><strong>(b)</strong> ${tex('|\\dot{W}| = 0.5 \\times 137.6 = 68.8\\text{ kW}')}.</p>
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
