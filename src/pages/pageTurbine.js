import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { turbineGas } from '../physics/turbomachinery.js';
import { buildTurbineModel } from '../three/models/turbineModel.js';

let disposeFn = null;

export const pageTurbine = {
  title: '4.3.2a Türbinler',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'turbin',
      sectionNum: 'Bölüm 4.3.2a',
      title: 'Türbinler',
      lead: 'Akışkanın entalpi düşüşünü mil işine dönüştüren güç üretim makinesi.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.2, 0.35, 0.6],
            [-1.05, 0.38, 0.28],
            [0.25, 0.56, 0.36],
            [2.75, 0.78, 1.15],
            [0.2, 1.4, 5.4],
          ],
          lookPoints: [
            [-1.3, 0.1, 0],
            [-0.2, 0.12, 0],
            [0.95, 0.15, 0],
            [0.3, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0.2, 1.4, 5.4],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Yüksek P Giriş',
            kicker: '1 · Dar Giriş Kademesi',
            title: 'Yüksek basınçlı ve yoğun gaz içeri girer',
            bodyHtml: `İlk kademede basınç ve sıcaklık maksimumdadır (${tex('P_1, T_1, h_1')}); özgül hacim küçük olduğu için ilk çarklar kısadır.`,
            eqHtml: texBlock('q - w = \\Delta h + \\cancel{\\Delta ke} + \\cancel{\\Delta pe}'),
          },
          {
            short: 'Kanatçıklar',
            kicker: '2 · Genişleyen Rotor Kademeleri',
            title: 'Basınç düşerken kanatçıklar büyür ve mil döner',
            bodyHtml: `Akışkan kanatçıkları itip genleştikçe özgül hacmi büyür; her kademede daha uzun kanatlar mil üzerinde pozitif iş üretir (${tex('q \\cong 0, w > 0')}).`,
            eqHtml: texBlock('w = h_1 - h_2 \\quad (\\text{kJ/kg})'),
          },
          {
            short: 'Çıkış Gücü',
            kicker: '3 · Geniş Çıkış Difüzyonu',
            title: 'Toplam üretilen mil gücü',
            bodyHtml: `Entalpideki düşüş kütle debisi ile çarpılarak santral jeneratörüne aktarılan toplam mekanik güç elde edilir:`,
            eqHtml: texBlock('\\dot{W} = \\dot{m}(h_1 - h_2) = \\dot{m}\\,c_p(T_1 - T_2) \\quad (\\text{kW})'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>İşaret kuralı:</strong> Akışkan tarafından yapılan iş pozitif olduğundan türbinde ${tex('\\dot{W} > 0')}'dır.
        </aside>
        <p>
          Güç santrallerinde elektrik jeneratörünü döndüren makinedir. Yüksek basınç ve sıcaklıktaki gaz veya buhar girişten dar kesitli ilk kademeye girer, basıncı düşerken özgül hacmi büyüdüğü için <strong>çıkışa doğru genişleyen</strong> sonraki kademelerden geçerek dışarı mil işi verir.
        </p>
        ${texBlock('\\dot{W} = \\dot{m}(h_1 - h_2) \\quad (\\text{kW})')}
      `,
      figureCaption: '<strong>Şekil 4.3-2</strong> Girişte dar, çıkışta geniş kademeli türbin; kanatçıklar gövde içinde kalır ve güç arttıkça dönüş hızlanır.',
      setupLab(stage, panel) {
        const model = buildTurbineModel(stage);
        panel.innerHTML = `<p class="panel-heading">Gaz Türbini Simülatörü (Hava)</p>`;

        const state = { T1C: 750, P1: 800, P2: 100, mdot: 2.5, eta: 1.0 };

        const sT1 = createSlider({
          id: 'tb-t1',
          label: 'Giriş sıcaklığı (T₁)',
          min: 300,
          max: 1100,
          step: 10,
          value: state.T1C,
          unit: '°C',
          onInput: (v) => {
            state.T1C = v;
            update();
          },
        });
        const sP1 = createSlider({
          id: 'tb-p1',
          label: 'Giriş basıncı (P₁)',
          min: 200,
          max: 1600,
          step: 20,
          value: state.P1,
          unit: 'kPa',
          onInput: (v) => {
            state.P1 = v;
            update();
          },
        });
        const sP2 = createSlider({
          id: 'tb-p2',
          label: 'Çıkış basıncı (P₂)',
          min: 80,
          max: 300,
          step: 10,
          value: state.P2,
          unit: 'kPa',
          onInput: (v) => {
            state.P2 = v;
            update();
          },
        });
        const sMdot = createSlider({
          id: 'tb-mdot',
          label: 'Kütle debisi (ṁ)',
          min: 0.5,
          max: 15,
          step: 0.5,
          value: state.mdot,
          unit: 'kg/s',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.mdot = v;
            update();
          },
        });
        const sEta = createSlider({
          id: 'tb-eta',
          label: 'Kayıp parametresi / İzentropik verim (η)',
          min: 0.65,
          max: 1.0,
          step: 0.01,
          value: state.eta,
          unit: '',
          note: 'İsteğe bağlı ek parametre (Bölüm 4 dışında tanımlanır; kayıpsız = 1.00).',
          format: (x) => x.toFixed(2),
          onInput: (v) => {
            state.eta = v;
            update();
          },
        });

        const readouts = createReadoutGrid([
          { key: 't2', label: 'Çıkış sıcaklığı (T₂)', unit: '°C', tone: 'cold' },
          { key: 'w', label: 'Özgül iş (w)', unit: 'kJ/kg', tone: 'hot' },
          { key: 'W', label: 'Üretilen güç (Ẇ)', unit: 'kW', tone: 'hot' },
          { key: 'ratio', label: 'Basınç oranı (P₁/P₂)', unit: '' },
        ]);

        panel.append(sT1.el, sP1.el, sP2.el, sMdot.el, sEta.el, readouts.el);

        function update() {
          const P1eff = Math.max(state.P1, state.P2 + 10);
          const T1 = cToK(state.T1C);
          const res = turbineGas(T1, P1eff, state.P2, state.eta, state.mdot);
          readouts.update({
            t2: kToC(res.T2).toFixed(1),
            w: `+${res.w.toFixed(1)}`,
            W: `+${res.W_kW.toFixed(0)}`,
            ratio: (P1eff / state.P2).toFixed(2),
          });
          model.setParams({ T1, T2: res.T2, powerKw: res.W_kW });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Türbin Enerji Denklemleri</h2>
        <p>
          <strong>1. Geometri neden soldan sağa büyür?</strong> Türbin girişinde akışkan yüksek basınçlı ve yoğun olduğu için küçük bir akış alanı yeterlidir. Her kademede basınç düştükçe akışkan genleşir (${tex('v_2 \\gg v_1')}); bu nedenle kütleyi geçirebilmek için çark çapları ve gövde çıkışa doğru büyür.
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Türbin İçin Tam ve Sadeleşmiş Enerji Denklemi</div>
          ${texBlock('\\dot{Q} - \\dot{W} = \\dot{m}\\left[(h_2 - h_1) + \\frac{V_2^2 - V_1^2}{2000} + \\frac{g(z_2 - z_1)}{1000}\\right]')}
          ${texBlock('\\text{Adyabatik (}\\dot{Q}=0\\text{) ve } \\Delta ke, \\Delta pe \\cong 0: \\quad \\dot{W} = \\dot{m}(h_1 - h_2) \\quad (\\text{kW})')}
        </div>
        <ul>
          <li><strong>Buhar türbininde çıkış entalpisi:</strong> Çıkış çoğu zaman ıslak buhar bölgesindedir (${tex('x_2')} kuruluk derecesi verilir). Bu durumda ${tex('h_2 = h_f + x_2 h_{fg}')} hesaplanır.</li>
          <li><strong>Isı kaybı varsa:</strong> Türbinden çevreye ısı kaybı (${tex('\\dot{Q} < 0')}) verilmişse ${tex('\\dot{W} = \\dot{Q} + \\dot{m}(h_1 - h_2)')} olur; yani kaybedilen ısı üretilecek işten düşer!</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Adyabatik Türbin Dengesi',
        steps: [
          {
            label: 'Genel sürekli akış enerji denklemi (4-22)',
            reason: 'Tek girişli, tek çıkışlı sürekli akış denkleminden başlanır.',
            formula: 'q - w = (h_2 - h_1) + \\Delta ke + \\Delta pe',
            terms: [
              { tex: 'q \\cong 0', status: 'cancelled', why: 'Gövde yalıtımlıdır ve ısı kaybı mil gücünün yanında önemsizdir.' },
              { tex: 'w \\neq 0', status: 'kept', why: 'Türbin dönen mil üzerinden dışarıya güç üretir (w > 0).' },
              { tex: '\\Delta ke \\cong 0', status: 'cancelled', why: 'Çıkışta hız artsa bile entalpi değişiminin genelde %2\'si kadardır (Örnek 4-4).' },
              { tex: '\\Delta pe \\cong 0', status: 'cancelled', why: 'Giriş-çıkış yükseklik farkı birkaç metreyi geçmez.' },
            ],
          },
          {
            label: 'Birim kütle işi ve toplam güç',
            reason: 'Negatif işaret sadeleştirildiğinde iş, giriş-çıkış entalpi farkına eşit olur.',
            formula: '-w = h_2 - h_1 \\implies w = h_1 - h_2 \\implies \\dot{W} = \\dot{m}(h_1 - h_2)',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Sabit Buhar Örneği · Örnek 4-4 (s. 175–176)</div>
          <p>
            ${tex('5\\text{ MW}')} üreten adyabatik buhar türbinine buhar ${tex('2\\text{ MPa}, 400^\\circ\\text{C}')}, ${tex('50\\text{ m/s}')}, ${tex('z_1=10\\text{ m}')} halinde girer (${tex('h_1 = 3247.6\\text{ kJ/kg}')}); ${tex('15\\text{ kPa}, x_2 = 0.90')}, ${tex('180\\text{ m/s}')}, ${tex('z_2=6\\text{ m}')} halinde çıkar (${tex('h_2 = 225.94 + 0.9\\times 2373.1 = 2361.73\\text{ kJ/kg}')}).
          </p>
          ${texBlock('\\Delta h = -885.87\\text{ kJ/kg}, \\quad \\Delta ke = +14.95\\text{ kJ/kg} \\;(\\text{\\%2 altı}), \\quad \\Delta pe = -0.04\\text{ kJ/kg}')}
          ${texBlock('w = -(-885.87 + 14.95 - 0.04) = 870.96\\text{ kJ/kg} \\implies \\dot{m} = \\frac{5000}{870.96} = 5.74\\text{ kg/s}')}
        `,
      ],
      questions: [
        {
          question: 'Buhar türbininde çıkış buharı hızı yüksek olmasına rağmen kinetik enerji değişimi neden sıkça ihmal edilir?',
          options: [
            'Çünkü çıkış hızı her zaman giriş hızına eşittir.',
            'Kinetik enerji değişimi entalpi değişiminin genellikle yalnızca %1–2\'si mertebesindedir.',
            'Buharın yoğunluğu sonsuzdur.',
            'Çünkü türbin içinde hız ölçülemez.',
          ],
          correctIndex: 1,
          explanation: 'Örnek 4-4\'te Δh = −885.87 kJ/kg iken Δke = +14.95 kJ/kg (~%1.7) çıkmıştır.',
        },
        {
          question: '4-26K: Sürekli akışlı adyabatik bir türbinin ürettiği işin, içinden geçen buharın toplam enerjisindeki azalmaya eşit olması gerekir mi?',
          options: [
            'Hayır, her zaman daha küçüktür.',
            'Evet; q = 0 olduğu için buharın kaybettiği toplam akan enerji (θ₁ − θ₂) doğrudan mil işine dönüşür.',
            'Yalnızca ideal gazlarda eşittir.',
            'Yalnızca debi 1 kg/s ise eşittir.',
          ],
          correctIndex: 1,
          explanation: '4-26K: q = 0 ise w = θ₁ − θ₂ = (h₁ − h₂) + (ke₁ − ke₂) + (pe₁ − pe₂) olur.',
        },
        {
          question: '4-27K: Sürekli akışlı bir buhar türbininin girişindeki ve çıkışındaki buhar sıcaklıkları eşit midir?',
          options: [
            'Evet, sürekli akışta sıcaklık sabittir.',
            'Hayır; türbin iş üretirken buharın entalpisi, basıncı ve sıcaklığı büyük ölçüde düşer.',
            'Çıkış sıcaklığı girişten yüksektir.',
            'Sadece basınç değişir, sıcaklık değişmez.',
          ],
          correctIndex: 1,
          explanation: '4-27K: İş üretimi buharın enerjisinden karşılandığı için T₂ < T₁ olur.',
        },
        {
          question: 'Termodinamiğin işaret kabulüne göre bir türbinde güç (Ẇ) hangi işareti alır?',
          options: ['Negatif (−)', 'Pozitif (+)', 'Her zaman sıfır', 'Debiye göre değişir'],
          correctIndex: 1,
          explanation: 'Sistem tarafından yapılan iş pozitif (+), sisteme verilen iş negatiftir (−).',
        },
        {
          question: '4-31K: Yazın dış havayı sıkıştırıp dış sıcaklığa soğuttuktan sonra türbinde genişleterek evi serinletme fikri termodinamik açıdan mantıklı mıdır?',
          options: [
            'Evet, türbinde soğuyup serin hava verir (ters Brayton hava soğutma çevrimi mantığıdır).',
            'Hayır, türbinde hava ısınır.',
            'Kompresör ısıyı düşürdüğü için olmaz.',
            'Birinci yasaya aykırıdır.',
          ],
          correctIndex: 0,
          explanation: '4-31K: Hava kompresörde ısınıp dışarıya ısı attıktan sonra türbinde genişlerken iş üretir ve dış sıcaklığın altına soğur.',
        },
      ],
      problems: [
        {
          id: 'p-4-32',
          title: 'Problem 4-32 · Buhar Türbini (Şekil P4-32)',
          statement: `Su buharı sürekli akışlı adyabatik bir türbine ${tex('10\\text{ MPa}')}, ${tex('450^\\circ\\text{C}')} ve ${tex('80\\text{ m/s}')} hızla girmekte; ${tex('10\\text{ kPa}')}, ${tex('x_2 = 0.92')} kuruluk ve ${tex('50\\text{ m/s}')} hızla çıkmaktadır. Kütle debisi ${tex('12\\text{ kg/s}')}'dir.`,
          tableDataHtml: `Tablo A-6 (${tex('10\\text{ MPa}, 450^\\circ\\text{C}')}): ${tex('h_1 = 3240.9\\text{ kJ/kg}')}, ${tex('v_1 = 0.02979\\text{ m}^3/\\text{kg}')}.<br>Tablo A-5 (${tex('10\\text{ kPa}')}): ${tex('h_f = 191.83\\text{ kJ/kg}')}, ${tex('h_{fg} = 2392.8\\text{ kJ/kg}')}.`,
          parts: [
            { label: '(a) Kinetik enerji değişimi (Δke)', answer: -1.95, unit: 'kJ/kg' },
            { label: '(b) Üretilen güç (Ẇ)', answer: 10.2, unit: 'MW' },
            { label: '(c) Giriş kesit alanı (A₁)', answer: 0.00446, unit: 'm²' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('\\Delta ke = (50^2 - 80^2)/2000 = -1.95\\text{ kJ/kg}')}.</p>
            <p><strong>(b)</strong> ${tex('h_2 = 191.83 + 0.92 \\times 2392.8 = 2393.2\\text{ kJ/kg}')}. ${tex('\\dot{W} = 12 \\times [(3240.9 - 2393.2) - (-1.95)] = 10196\\text{ kW} \\approx 10.2\\text{ MW}')}.</p>
            <p><strong>(c)</strong> ${tex('A_1 = \\dot{m} v_1 / V_1 = 12 \\times 0.02979 / 80 \\approx 0.00446\\text{ m}^2')}.</p>
          `,
        },
        {
          id: 'p-4-33',
          title: 'Problem 4-33 · 5 MW Adyabatik Buhar Türbini',
          statement: `Su buharı sürekli akışlı adyabatik bir türbine ${tex('10\\text{ MPa}')} ve ${tex('400^\\circ\\text{C}')} sıcaklıkta girmekte; ${tex('20\\text{ kPa}')} basınç ve ${tex('x_2 = 0.90')} kuruluk derecesiyle çıkmaktadır. Kinetik ve potansiyel enerji değişimlerini ihmal ederek ${tex('5\\text{ MW}')} güç üretimi için gereken kütle debisini bulun.`,
          tableDataHtml: `Tablo A-6 (${tex('10\\text{ MPa}, 400^\\circ\\text{C}')}): ${tex('h_1 = 3096.5\\text{ kJ/kg}')}.<br>Tablo A-5 (${tex('20\\text{ kPa}')}): ${tex('h_f = 251.40\\text{ kJ/kg}')}, ${tex('h_{fg} = 2358.3\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Gereken kütle debisi (ṁ)', answer: 6.919, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p>${tex('h_2 = 251.40 + 0.90 \\times 2358.3 = 2373.87\\text{ kJ/kg}')}. Buradan ${tex('\\dot{m} = \\frac{5000}{3096.5 - 2373.87} = 6.919\\text{ kg/s}')}.</p>
          `,
        },
        {
          id: 'p-4-34',
          title: 'Problem 4-34 · Isı Kayıplı Buhar Türbini',
          statement: `Su buharı sürekli akışlı bir türbine ${tex('8\\text{ MPa}')}, ${tex('450^\\circ\\text{C}')} ve ${tex('25000\\text{ kg/h}')} debiyle girmekte; ${tex('30\\text{ kPa}')} basınçta doymuş buhar olarak çıkmaktadır. Türbin ${tex('4\\text{ MW}')} güç ürettiğine göre çevreye olan ısı kaybını (büyüklük olarak) hesaplayın.`,
          tableDataHtml: `Tablo A-6 (${tex('8\\text{ MPa}, 450^\\circ\\text{C}')}): ${tex('h_1 = 3272.0\\text{ kJ/kg}')}.<br>Tablo A-5 (${tex('30\\text{ kPa}')} doymuş buhar): ${tex('h_2 = h_g = 2625.3\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Çevreye ısı geçişi (|Q̇|)', answer: 491, unit: 'kW' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{m} = 25000 / 3600 = 6.944\\text{ kg/s}')}. ${tex('\\dot{Q} - \\dot{W} = \\dot{m}(h_2 - h_1) \\implies \\dot{Q} - 4000 = 6.944(2625.3 - 3272.0) = -4491\\text{ kW} \\implies |\\dot{Q}| = 491\\text{ kW}')}.</p>
          `,
        },
        {
          id: 'p-4-35',
          title: 'Problem 4-35 · Kızgın Çıkışlı Buhar Türbini',
          statement: `Su buharı adyabatik türbine ${tex('10\\text{ MPa}')}, ${tex('500^\\circ\\text{C}')} ve ${tex('3\\text{ kg/s}')} debiyle girmekte; ${tex('20\\text{ kPa}')} basınçta çıkmaktadır. Üretilen güç ${tex('2\\text{ MW}')} olduğuna göre çıkış sıcaklığını bulun.`,
          tableDataHtml: `Tablo A-6 (${tex('10\\text{ MPa}, 500^\\circ\\text{C}')}): ${tex('h_1 = 3373.7\\text{ kJ/kg}')}.<br>Tablo A-6 (${tex('20\\text{ kPa}')} kızgın buhar): ${tex('h = 2686.2\\text{ kJ/kg} \\to 100^\\circ\\text{C}')}, ${tex('h = 2782.3\\text{ kJ/kg} \\to 150^\\circ\\text{C}')} (doğrusal enterpolasyon ile bulunabilir).`,
          parts: [
            { label: 'Türbin çıkış sıcaklığı (T₂)', answer: 110.8, unit: '°C' },
          ],
          solutionHtml: `
            <p>${tex('h_2 = h_1 - \\dot{W}/\\dot{m} = 3373.7 - 2000/3 = 2707.0\\text{ kJ/kg}')}. ${tex('20\\text{ kPa}')}'da ${tex('100^\\circ\\text{C}')} ile ${tex('150^\\circ\\text{C}')} arası enterpolasyondan ${tex('T_2 = 110.8^\\circ\\text{C}')}.</p>
          `,
        },
        {
          id: 'p-4-36',
          title: 'Problem 4-36 · Argon Gazı Türbini (Şekil P4-36)',
          statement: `Argon gazı (${tex('c_p = 0.5203\\text{ kJ/kg}\\cdot\\text{K}, R = 0.2081\\text{ kJ/kg}\\cdot\\text{K}')}) sürekli akışlı adyabatik bir türbine ${tex('900\\text{ kPa}')}, ${tex('450^\\circ\\text{C}')}, ${tex('80\\text{ m/s}')} hızla ve ${tex('60\\text{ cm}^2')} giriş alanından girer; ${tex('150\\text{ kPa}')} ve ${tex('150\\text{ m/s}')} hızla çıkar. Türbin gücü ${tex('250\\text{ kW}')}'dır.`,
          parts: [
            { label: 'Argonun çıkış sıcaklığı (T₂)', answer: 267, unit: '°C' },
          ],
          solutionHtml: `
            <p>${tex('v_1 = 0.2081 \\times 723.15 / 900 = 0.1672\\text{ m}^3/\\text{kg}')} ve ${tex('\\dot{m} = 80 \\times 0.006 / 0.1672 = 2.871\\text{ kg/s}')}.</p>
            <p>${tex('-250 = 2.871 \\times [0.5203(T_2 - 450) + (150^2 - 80^2)/2000] \\implies T_2 \\approx 267^\\circ\\text{C}')}.</p>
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
