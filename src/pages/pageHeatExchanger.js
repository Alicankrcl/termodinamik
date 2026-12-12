import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { heatExchanger } from '../physics/heatExchanger.js';
import { buildHeatExchangerModel } from '../three/models/heatExchangerModel.js';

let disposeFn = null;

export const pageHeatExchanger = {
  title: '4.3.4b Isı Değiştiricileri',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'isi-degistirici',
      sectionNum: 'Bölüm 4.3.4b',
      title: 'Isı Değiştiricileri',
      lead: 'İki akışkanın birbirine karışmadan bir boru cidarı üzerinden ısı alışverişi yaptığı düzenekler.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.5, 0.45, 1.3],
            [-1.15, 0.38, 1.12],
            [0.65, 0.22, 1.12],
            [2.85, 0.55, 1.55],
            [0, 1.35, 6.0],
          ],
          lookPoints: [
            [-1.7, 0.1, 0],
            [-0.2, 0.0, 0],
            [0.9, 0.0, 0],
            [0.0, 0.0, 0],
            [0, 0, 0],
          ],
          heroPos: [0, 1.35, 6.0],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Ön Başlık',
            kicker: '1 · Boru Tarafı ve Gövde Tarafı',
            title: 'Karışmayan iki ayrı kütle debisi',
            bodyHtml: `Sıcak akışkan ön kapaktan bakır U-boru demetine, soğuk akışkan alttan dış gövdeye girer. İki akışkan temas etmediği için her birinin debisi ayrı ayrı korunur:`,
            eqHtml: texBlock('\\dot{m}_{h,1} = \\dot{m}_{h,2}, \\qquad \\dot{m}_{c,1} = \\dot{m}_{c,2}'),
          },
          {
            short: 'Boru Demeti',
            kicker: '2 · Şaşırtmalı Perdeler ve Isı Geçişi',
            title: 'Tüm cihaz seçilirse Q̇_KH = 0 olur',
            bodyHtml: `Kontrol hacmi yalıtımlı dış gövdeye oturduğunda ısı transferi içeride iki akışkan arasında kalır; bu yüzden dış sınırdan ısı geçmez:`,
            eqHtml: texBlock('\\dot{m}_h(h_{h,g} - h_{h,ç}) = \\dot{m}_c(h_{c,ç} - h_{c,g})'),
          },
          {
            short: 'Tek Akışkan KH',
            kicker: '3 · Isı Miktarını Bulmak İçin',
            title: 'Sınırı tek akışkanın etrafından geçir',
            bodyHtml: `Aktarılan ${tex('\\dot{Q}')} ısıl gücünü bulmak istediğimizde kontrol hacmini yalnızca soğuk (veya sıcak) akışkanın etrafından seçeriz:`,
            eqHtml: texBlock('\\dot{Q} = \\dot{m}_c(h_{c,ç} - h_{c,g})'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Kritik ayrım (Şekil 4-39):</strong> Kontrol hacmi tüm cihazı kapsarsa sınırlarından dışarı ısı geçmez (${tex('\\dot{Q}_{KH} = 0')}). Kontrol hacmi tek akışkan seçilirse akışkanlar arasındaki ısı geçişi sınırından geçer (${tex('\\dot{Q}_{KH} \\neq 0')}).
        </aside>
        <p>
          Gövde-boru tipi ısı değiştiricilerinde akışkanlar birbirine karışmaz; bu yüzden her iki akışkanın kütlesi ayrı ayrı korunur (${tex('\\dot{m}_{A,1} = \\dot{m}_{A,2}')} ve ${tex('\\dot{m}_{B,1} = \\dot{m}_{B,2}')}). İş yoktur (${tex('\\dot{W} = 0')}) ve dış gövde yalıtımlıdır.
        </p>
        ${texBlock('\\dot{m}_h (h_{h,g} - h_{h,ç}) = \\dot{m}_c (h_{c,ç} - h_{c,g}) = \\dot{Q}')}
      `,
      figureCaption: '<strong>Şekil 4.3-6</strong> U-borulu ve perde plakalı gövde-boru ısı değiştiricisi.',
      setupLab(stage, panel) {
        const model = buildHeatExchangerModel(stage);
        panel.innerHTML = `<p class="panel-heading">Gövde-Boru Isı Değiştiricisi (Su–Su)</p>`;

        const state = { mh: 2.0, ThInC: 85, ThOutC: 45, mc: 3.0, TcInC: 15 };

        const smh = createSlider({
          id: 'hx-mh',
          label: 'Sıcak su debisi (ṁ_h)',
          min: 0.5,
          max: 5.0,
          step: 0.1,
          value: state.mh,
          unit: 'kg/s',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.mh = v;
            update();
          },
        });
        const sThIn = createSlider({
          id: 'hx-thin',
          label: 'Sıcak giriş (T_h,g)',
          min: 50,
          max: 98,
          step: 1,
          value: state.ThInC,
          unit: '°C',
          onInput: (v) => {
            state.ThInC = v;
            update();
          },
        });
        const sThOut = createSlider({
          id: 'hx-thout',
          label: 'Sıcak çıkış (T_h,ç)',
          min: 20,
          max: 85,
          step: 1,
          value: state.ThOutC,
          unit: '°C',
          onInput: (v) => {
            state.ThOutC = v;
            update();
          },
        });
        const smc = createSlider({
          id: 'hx-mc',
          label: 'Soğuk su debisi (ṁ_c)',
          min: 0.5,
          max: 6.0,
          step: 0.1,
          value: state.mc,
          unit: 'kg/s',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.mc = v;
            update();
          },
        });
        const sTcIn = createSlider({
          id: 'hx-tcin',
          label: 'Soğuk giriş (T_c,g)',
          min: 5,
          max: 40,
          step: 1,
          value: state.TcInC,
          unit: '°C',
          onInput: (v) => {
            state.TcInC = v;
            update();
          },
        });

        const warn = document.createElement('div');
        warn.className = 'alert-inline';
        warn.hidden = true;

        const readouts = createReadoutGrid([
          { key: 'tcout', label: 'Soğuk çıkış (T_c,ç)', unit: '°C', tone: 'hot' },
          { key: 'q', label: 'Aktarılan ısı (Q̇)', unit: 'kW', tone: 'cold' },
        ]);

        panel.append(smh.el, sThIn.el, sThOut.el, smc.el, sTcIn.el, warn, readouts.el);

        function update() {
          const ThIn = cToK(state.ThInC);
          const ThOut = cToK(state.ThOutC);
          const TcIn = cToK(state.TcInC);
          const res = heatExchanger(state.mh, ThIn, ThOut, state.mc, TcIn);

          warn.hidden = !res.impossible;
          if (res.impossible) warn.textContent = res.warning;

          readouts.update({ tcout: kToC(res.Tc_out).toFixed(1), q: res.Q_cold.toFixed(1) });

          model.setParams({
            Th_in: ThIn,
            Th_out: ThOut,
            Tc_in: TcIn,
            Tc_out: res.Tc_out,
            mh: state.mh,
            mc: state.mc,
          });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Isı Değiştiricisi Enerji Denklemleri</h2>
        <p>
          Isı değiştiricileri (yoğuşturucular, buharlaştırıcılar, kazanlar, rejeneratörler) kontrol hacminin nasıl seçildiğini anlamak için en öğretici cihazlardır:
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Kontrol Hacmi Seçimine Göre İki Denklem</div>
          ${texBlock('\\text{Tüm cihaz KH (}\\dot{Q}_{KH}=0\\text{): } \\dot{m}_h(h_{h,g} - h_{h,ç}) = \\dot{m}_c(h_{c,ç} - h_{c,g})')}
          ${texBlock('\\text{Tek akışkan KH (}\\dot{Q}_{KH} \\neq 0\\text{): } \\dot{Q} = \\dot{m}_c(h_{c,ç} - h_{c,g})')}
        </div>
        <ul>
          <li><strong>Isı kaybı yoksa:</strong> Sıcak akışkanın verdiği entalpi azalması, soğuk akışkanın aldığı entalpi artışına tam eşittir.</li>
          <li><strong>Sıcaklık kesişmesi (fiziksel sınır):</strong> Termodinamiğin ikinci yasası gereği ısı soğuktan sıcağa akamaz. Bu yüzden soğuk akışkanın çıkış sıcaklığı sıcak akışkanın giriş sıcaklığını (${tex('T_{h,g}')}) geçemez!</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Kontrol Hacmi Seçimine Göre Isı Terimi',
        steps: [
          {
            label: 'Seçim A: Tüm ısı değiştiricisi kontrol hacmi',
            reason: 'Sınır yalıtımlı dış gövdeye oturur; çevreye ısı kaybı yoktur (Q̇ = 0).',
            formula: '0 - 0 = \\dot{m}_h(h_{h,ç} - h_{h,g}) + \\dot{m}_c(h_{c,ç} - h_{c,g})',
            terms: [
              { tex: '\\dot{Q}_{KH} = 0', status: 'cancelled', why: 'Dış gövde yalıtımlı olduğu için çevreyle ısı alışverişi sıfırdır.' },
              { tex: '\\dot{W} = 0', status: 'cancelled', why: 'Mil veya elektrik işi yoktur.' },
              { tex: '\\Delta ke, \\Delta pe \\cong 0', status: 'cancelled', why: 'Hız ve yükseklik değişimleri ihmal edilir.' },
            ],
          },
          {
            label: 'Seçim B: Yalnızca soğuk akışkan kontrol hacmi',
            reason: 'İki akışkan arasındaki ısı transferi Q̇\'yü doğrudan hesaplamak için tek akışkan seçilir.',
            formula: '\\dot{Q} = \\dot{m}_c(h_{c,ç} - h_{c,g}) = \\dot{m}_h(h_{h,g} - h_{h,ç})',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Sabit SA-12 Örneği · Örnek 4-7 (s. 180–182)</div>
          <p>
            Yoğuşturucuda soğutucu akışkan-12 (${tex('6\\text{ kg/dk}, 1\\text{ MPa}, 70^\\circ\\text{C} \\to 35^\\circ\\text{C}')}; ${tex('h_3 = 225.32, h_4 = 69.49\\text{ kJ/kg}')}) suyla soğutulur (${tex('300\\text{ kPa}, 15^\\circ\\text{C} \\to 25^\\circ\\text{C}')}; ${tex('h_1 = 62.99, h_2 = 104.89\\text{ kJ/kg}')}).
          </p>
          ${texBlock('\\dot{m}_{su}(62.99 - 104.89) = 6(69.49 - 225.32) \\implies \\dot{m}_{su} = 22.3\\text{ kg/dk}')}
          ${texBlock('\\dot{Q} = \\dot{m}_{su}(h_2 - h_1) = 22.3(104.89 - 62.99) = 934.4\\text{ kJ/dk}')}
        `,
      ],
      questions: [
        {
          question: 'Bir ısı değiştiricisinin tümü kontrol hacmi seçildiğinde Q̇ terimi neden sıfır alınır?',
          options: [
            'İki akışkan arasında ısı transferi olmadığı için',
            'Isı transferi kontrol hacminin içinde (iki akışkan arasında) kaldığı ve dış gövde yalıtımlı olduğu için',
            'Sıcaklık farkı sıfır olduğu için',
            'Akışkanlar karıştığı için',
          ],
          correctIndex: 1,
          explanation: 'Şekil 4-39: Isı ancak kontrol hacmi sınırından geçerse Q̇ teriminde yer alır.',
        },
        {
          question: 'Sıcak girişi 80 °C olan bir ısı değiştiricisinde soğuk akışkanın çıkış sıcaklığı 85 °C hesaplanırsa ne söylenebilir?',
          options: [
            'Verim çok yüksektir.',
            'Termodinamiğe aykırıdır; ısı soğuktan sıcağa akamayacağından soğuk çıkış sıcak girişi geçemez.',
            'Sadece debi artırılmalıdır.',
            'İç enerji artmıştır.',
          ],
          correctIndex: 1,
          explanation: 'İkinci yasa gereği ısı yüksek sıcaklıktan düşük sıcaklığa akar; soğuk çıkış sıcak girişten yüksek olamaz.',
        },
        {
          question: 'Sürekli akışlı bir ısı değiştiricisinde kütle debileri için hangisi doğrudur?',
          options: [
            'İki akışkanın debisi birbirine eşit olmak zorundadır.',
            'Her akışkanın giriş ve çıkış debileri kendi içinde ayrı ayrı sabittir (ṁ_A1 = ṁ_A2 ve ṁ_B1 = ṁ_B2).',
            'Toplam debi sıfırdır.',
            'Soğuk akışkan debisi her zaman sıcak olandan büyüktür.',
          ],
          correctIndex: 1,
          explanation: 'Akışkanlar karışmadığı için her akışın kütle debisi ayrı ayrı korunur.',
        },
        {
          question: '4-53K: Hangi koşullarda akışkanlardan birinin verdiği enerji diğerinin kazandığı enerjiye eşit olur?',
          options: [
            'Dış gövde iyi yalıtılmışsa (Q̇_çevre = 0) ve Δke ≈ Δpe ≈ 0, Ẇ = 0 ise',
            'Yalnızca iki akışkan aynı madde ise',
            'Yalnızca debi eşitse',
            'Hiçbir zaman eşit olmaz',
          ],
          correctIndex: 0,
          explanation: '4-53K: Çevreye ısı kaybı yoksa ve iş/kinetik/potansiyel değişimler ihmal edilirse birinin verdiği diğerinin aldığına eşittir.',
        },
      ],
      problems: [
        {
          id: 'p-4-59',
          title: 'Problem 4-59 · Hava Soğutmalı SA-12 Yoğuşturucusu (Şekil P4-59)',
          statement: `${tex('1\\text{ MPa}')}, ${tex('80^\\circ\\text{C}')} SA-12 buharı bir yoğuşturucuda ${tex('1\\text{ MPa}')}, ${tex('30^\\circ\\text{C}')} haline soğutulmaktadır. Hava yoğuşturucuya ${tex('100\\text{ kPa}')}, ${tex('27^\\circ\\text{C}')}'de ${tex('800\\text{ m}^3/\\text{dakika}')} debiyle girip ${tex('95\\text{ kPa}')}, ${tex('60^\\circ\\text{C}')}'de çıkmaktadır. SA-12 kütlesel debisini bulun.`,
          tableDataHtml: `SA-12: ${tex('h_1(1\\text{ MPa}, 80^\\circ\\text{C}) = 232.1\\text{ kJ/kg}')}, ${tex('h_2 \\approx h_{f@30^\\circ\\text{C}} = 64.59\\text{ kJ/kg}')}.<br>Hava: ${tex('c_p = 1.005\\text{ kJ/kg}\\cdot\\text{K}, R = 0.287\\text{ kJ/kg}\\cdot\\text{K}')}.`,
          parts: [
            { label: 'SA-12 kütle debisi (ṁ_SA)', answer: 183.1, unit: 'kg/dk' },
          ],
          solutionHtml: `
            <p>Hava debisi: ${tex('v_3 = 0.287 \\times 300.15 / 100 = 0.8614\\text{ m}^3/\\text{kg} \\implies \\dot{m}_{hava} = 800 / 0.8614 = 928.7\\text{ kg/dk}')}.</p>
            <p>${tex('\\dot{m}_{SA}(232.1 - 64.59) = 928.7 \\times 1.005(60 - 27) \\implies \\dot{m}_{SA} = 183.1\\text{ kg/dk}')}.</p>
          `,
        },
        {
          id: 'p-4-60',
          title: 'Problem 4-60 · Klima Buharlaştırıcısı (Hava – SA-12)',
          statement: `${tex('100\\text{ kPa}')}, ${tex('27^\\circ\\text{C}')} hava klima buharlaştırıcısına ${tex('12\\text{ m}^3/\\text{dakika}')} debiyle girmektedir. ${tex('140\\text{ kPa}')}, ${tex('x=0.30')} halinde giren SA-12 (${tex('2\\text{ kg/dk}')}) aynı basınçta doymuş buhar olarak çıkmaktadır.`,
          tableDataHtml: `SA-12 Tablo A-12 (${tex('140\\text{ kPa}')}): ${tex('h_{fg} = 161.82\\text{ kJ/kg}')}.`,
          parts: [
            { label: '(a) Havanın çıkış sıcaklığı (T_çıkış)', answer: 10.8, unit: '°C' },
            { label: '(b) Havadan SA-12\'ye ısı geçişi (Q̇)', answer: 226.5, unit: 'kJ/dk' },
          ],
          solutionHtml: `
            <p><strong>(b)</strong> ${tex('\\dot{Q} = 2 \\times (1 - 0.30) \\times 161.82 = 226.5\\text{ kJ/dk}')}.</p>
            <p><strong>(a)</strong> ${tex('\\dot{m}_{hava} = 12 / (0.287 \\times 300.15 / 100) = 13.93\\text{ kg/dk}')}. ${tex('226.5 = 13.93 \\times 1.005(27 - T_2) \\implies T_2 \\approx 10.8^\\circ\\text{C}')}.</p>
          `,
        },
        {
          id: 'p-4-61',
          title: 'Problem 4-61 · Su Soğutmalı Yoğuşturucu',
          statement: `${tex('800\\text{ kPa}')} basınç ve ${tex('70^\\circ\\text{C}')} sıcaklıktaki SA-12 dakikada ${tex('8\\text{ kg}')} debiyle yoğuşturucuya girmekte ve ${tex('800\\text{ kPa}')}'da doymuş sıvı olarak çıkmaktadır. Soğutma suyu ${tex('15^\\circ\\text{C}')}'den ${tex('30^\\circ\\text{C}')}'ye ısınmaktadır.`,
          tableDataHtml: `SA-12: ${tex('h_1 = 228.1, \\; h_2 = 67.30\\text{ kJ/kg}')}.<br>Su Tablo A-4: ${tex('h_{f@15^\\circ\\text{C}} = 62.99, \\; h_{f@30^\\circ\\text{C}} = 125.79\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Soğutma suyu debisi (ṁ_su)', answer: 20.5, unit: 'kg/dk' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{Q} = 8 \\times (228.1 - 67.30) = 1286.4\\text{ kJ/dk}')} ve ${tex('\\dot{m}_{su} = 1286.4 / (125.79 - 62.99) = 20.5\\text{ kg/dk}')}.</p>
          `,
        },
        {
          id: 'p-4-62',
          title: 'Problem 4-62 · Buharlı Hava Isıtma Sistemi',
          statement: `Su buharı bir ısı değiştiricisine ${tex('200\\text{ kPa}, 200^\\circ\\text{C}')} ve ${tex('8\\text{ kg/dk}')} debiyle girmekte, ${tex('180\\text{ kPa}, 100^\\circ\\text{C}')} halinde çıkmaktadır. Hava ise ${tex('100\\text{ kPa}, 25^\\circ\\text{C}')}'de girip ${tex('47^\\circ\\text{C}')}'de çıkmaktadır. Havanın giriş hacimsel debisini bulun.`,
          tableDataHtml: `Su Buharı Tablo A-6/A-4: ${tex('h_1(200\\text{ kPa}, 200^\\circ\\text{C}) = 2870.5\\text{ kJ/kg}')}; ${tex('h_2(100^\\circ\\text{C}\\text{ sıvı}) = 419.04\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Hava giriş hacimsel debisi (V̇₁)', answer: 758, unit: 'm³/dk' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{Q} = 8(2870.5 - 419.04) = 19611.7\\text{ kJ/dk}')}. ${tex('\\dot{m}_{hava} = 19611.7 / [1.005(47 - 25)] = 887.0\\text{ kg/dk}')}. ${tex('v_1 = 0.287 \\times 298.15 / 100 = 0.8557\\text{ m}^3/\\text{kg} \\implies \\dot{V}_1 = 887.0 \\times 0.8557 = 759 \\approx 758\\text{ m}^3/\\text{dk}')}.</p>
          `,
        },
        {
          id: 'p-4-63',
          title: 'Problem 4-63 · Santral Buhar Yoğuşturucusu (Şekil P4-63)',
          statement: `${tex('20000\\text{ kg/h}')} debisindeki su buharı yoğuşturucuya ${tex('20\\text{ kPa}')}, ${tex('x=0.95')} ile girmekte ve ${tex('20\\text{ kPa}')}'da doymuş sıvı olarak çıkmaktadır. Nehir suyunun sıcaklık artışı ${tex('10^\\circ\\text{C}')} ile sınırlandığına göre soğutma suyu debisi nedir?`,
          tableDataHtml: `Tablo A-5 (${tex('20\\text{ kPa}')}): ${tex('h_{fg} = 2358.3\\text{ kJ/kg}')}. Su: ${tex('c_p = 4.18\\text{ kJ/kg}\\cdot\\text{K}')}.`,
          parts: [
            { label: 'Nehir suyu debisi (ṁ_su)', answer: 17866, unit: 'kg/dk' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{m}_b = 20000/60 = 333.33\\text{ kg/dk}')}. Yoğuşma ısısı ${tex('\\dot{Q} = 333.33 \\times 0.95 \\times 2358.3 = 746800\\text{ kJ/dk}')}. Buradan ${tex('\\dot{m}_{su} = 746800 / (4.18 \\times 10) = 17866\\text{ kg/dk}')}.</p>
          `,
        },
        {
          id: 'p-4-105',
          title: 'Problem 4-105 · Gaz Türbini Rejeneratörü',
          statement: `Rejeneratöre hava ${tex('1\\text{ MPa}, 550\\text{ K}')} ve ${tex('800\\text{ kg/dk}')} debiyle girmektedir. Egzoz gazları ise ${tex('800\\text{ K}')}'den ${tex('600\\text{ K}')}'e soğurken havaya ${tex('3200\\text{ kJ/s}')} ısı aktarmaktadır.`,
          tableDataHtml: `Hava Tablo A-17: ${tex('h_{@550\\text{ K}} = 554.74\\text{ kJ/kg}')}, ${tex('h_{@600\\text{ K}} = 607.02, \\; h_{@800\\text{ K}} = 821.95\\text{ kJ/kg}')}.`,
          parts: [
            { label: '(a) Havanın çıkış sıcaklığı (T_çıkış)', answer: 775, unit: 'K' },
            { label: '(b) Egzoz gazları debisi (ṁ_egzoz)', answer: 14.9, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('\\dot{m}_{hava} = 800/60 = 13.33\\text{ kg/s}')}. ${tex('h_{ç} = 554.74 + 3200/13.33 = 794.7\\text{ kJ/kg} \\xrightarrow{\\text{Tablo A-17}} 775\\text{ K}')}.</p>
            <p><strong>(b)</strong> ${tex('\\dot{m}_{egzoz} = 3200 / (821.95 - 607.02) = 14.9\\text{ kg/s}')}.</p>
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
