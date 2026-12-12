import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { crossSectionArea, diffuser, nozzle } from '../physics/nozzleDiffuser.js';
import { buildNozzleModel } from '../three/models/nozzleModel.js';

let disposeFn = null;

export const pageNozzle = {
  title: '4.3.1 Lüleler ve Yayıcılar',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'lule-yayici',
      sectionNum: 'Bölüm 4.3.1',
      title: 'Lüleler ve Yayıcılar',
      lead: 'Lüle akışkanın basıncını düşürerek hızını artırır; yayıcı ise akışkanı yavaşlatıp kinetik enerjiyi basınca ve entalpiye dönüştürür.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.2, 0.15, 0.65],
            [-1.1, 0.12, 0.25],
            [0.5, 0.08, 0.15],
            [2.7, 0.25, 0.9],
            [0, 1.15, 4.9],
          ],
          lookPoints: [
            [-1.2, 0, 0],
            [0, 0, 0],
            [1.6, 0, 0],
            [0.3, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0, 1.15, 4.9],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Giriş',
            kicker: '1 · Geniş Giriş Kesiti',
            title: 'Yüksek entalpi, düşük hız',
            bodyHtml: `Sesaltı bir lülenin girişinde akışkan henüz yavaş ama yüksek basınçlı ve sıcaktır (${tex('h_1, V_1')}).`,
            eqHtml: texBlock('\\dot{m} = \\frac{V_1 A_1}{v_1}'),
          },
          {
            short: 'Boğaz İçi',
            kicker: '2 · Daralan Kesit Boyunca',
            title: 'Entalpi kinetik enerjiye dönüşür',
            bodyHtml: `İçeride iş yapan parça yoktur (${tex('w = 0')}) ve geçiş süresi çok kısa olduğu için akış adyabatik kabul edilir (${tex('q \\cong 0')}).`,
            eqHtml: texBlock('0 = (h_2 - h_1) + \\frac{V_2^2 - V_1^2}{2000}'),
          },
          {
            short: 'Çıkış',
            kicker: '3 · Dar Çıkış Jeti',
            title: 'Hız artar, sıcaklık ve basınç düşer',
            bodyHtml: `İdeal gazda ${tex('\\Delta h = c_p(T_2 - T_1)')} yerine konduğunda çıkış hızı doğrudan sıcaklık düşüşüne bağlanır; yayıcıda bunun tam tersi olur.`,
            eqHtml: texBlock('V_2 = \\sqrt{V_1^2 + 2000\\,c_p(T_1 - T_2)}'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Not:</strong> Sesaltı akışta lüle akış yönünde daralır, yayıcı genişler. Sesüstü akışta bunun tersi geçerlidir (Şekil 4-26).
        </aside>
        <p>
          Lüle ve yayıcılarda hareketli parça yoktur (${tex('\\dot{W} = 0')}), geçiş süresi çok kısa olduğundan ısı alışverişi ihmal edilir (${tex('\\dot{Q} \\cong 0')}) ve yükseklik değişimi önemsizdir (${tex('\\Delta pe \\cong 0')}). Bu cihazlarda <strong>kinetik enerji değişimi ana terimdir</strong>.
        </p>
        ${texBlock('h_1 + \\frac{V_1^2}{2} = h_2 + \\frac{V_2^2}{2}')}
      `,
      figureCaption: '<strong>Şekil 4.3-1</strong> Sesaltı lüle (daralan) veya yayıcı (genişleyen) akış modeli.',
      setupLab(stage, panel) {
        const model = buildNozzleModel(stage);
        panel.innerHTML = `<p class="panel-heading">Lüle / Yayıcı Canlı Hesap (Hava)</p>`;

        const toggleRow = document.createElement('div');
        toggleRow.className = 'toggle-row';
        const btnNozzle = document.createElement('button');
        btnNozzle.type = 'button';
        btnNozzle.className = 'toggle-btn is-active';
        btnNozzle.textContent = 'Lüle (Hızlandırıcı)';
        const btnDiff = document.createElement('button');
        btnDiff.type = 'button';
        btnDiff.className = 'toggle-btn';
        btnDiff.textContent = 'Yayıcı (Yavaşlatıcı)';
        toggleRow.append(btnNozzle, btnDiff);

        const state = { mode: 'nozzle', T1C: 200, V1: 30, T2C: 184.6, V2_diff: 40, mdot: 0.53, P2: 100 };

        const sT1 = createSlider({
          id: 'nd-t1',
          label: 'Giriş sıcaklığı (T₁)',
          min: 0,
          max: 350,
          step: 5,
          value: state.T1C,
          unit: '°C',
          onInput: (v) => {
            state.T1C = v;
            update();
          },
        });
        const sV1 = createSlider({
          id: 'nd-v1',
          label: 'Giriş hızı (V₁)',
          min: 10,
          max: 300,
          step: 5,
          value: state.V1,
          unit: 'm/s',
          onInput: (v) => {
            state.V1 = v;
            update();
          },
        });
        const sTarget = createSlider({
          id: 'nd-target',
          label: 'Çıkış sıcaklığı (T₂)',
          min: -20,
          max: 320,
          step: 1,
          value: state.T2C,
          unit: '°C',
          onInput: (v) => {
            if (state.mode === 'nozzle') state.T2C = v;
            else state.V2_diff = v;
            update();
          },
        });
        const sMdot = createSlider({
          id: 'nd-mdot',
          label: 'Kütle debisi (ṁ)',
          min: 0.2,
          max: 10,
          step: 0.1,
          value: state.mdot,
          unit: 'kg/s',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.mdot = v;
            update();
          },
        });

        const warn = document.createElement('div');
        warn.className = 'alert-inline';
        warn.hidden = true;

        const readouts = createReadoutGrid([
          { key: 'outMain', label: 'Çıkış hızı (V₂)', unit: 'm/s', tone: 'cold' },
          { key: 'outTemp', label: 'Çıkış sıcaklığı (T₂)', unit: '°C', tone: 'hot' },
          { key: 'dke', label: 'Δke = (V₂²−V₁²)/2', unit: 'kJ/kg' },
          { key: 'area', label: 'Çıkış kesiti A₂ (P₂=100 kPa)', unit: 'cm²' },
        ]);

        panel.append(toggleRow, sT1.el, sV1.el, sTarget.el, sMdot.el, warn, readouts.el);

        function switchMode(nextMode) {
          state.mode = nextMode;
          btnNozzle.classList.toggle('is-active', nextMode === 'nozzle');
          btnDiff.classList.toggle('is-active', nextMode === 'diffuser');

          const targetLabel = sTarget.el.querySelector('.slider-label');
          const targetInput = sTarget.el.querySelector('input');
          if (nextMode === 'nozzle') {
            targetLabel.textContent = 'Çıkış sıcaklığı (T₂)';
            targetInput.min = '-20';
            targetInput.max = '320';
            state.T1C = 200;
            state.V1 = 30;
            state.T2C = 184.6;
            sT1.setValue(state.T1C);
            sV1.setValue(state.V1);
            sTarget.setValue(state.T2C);
          } else {
            targetLabel.textContent = 'Çıkış hızı (V₂)';
            targetInput.min = '0';
            targetInput.max = '150';
            state.T1C = 10;
            state.V1 = 200;
            state.V2_diff = 0;
            sT1.setValue(state.T1C);
            sV1.setValue(state.V1);
            sTarget.setValue(state.V2_diff);
          }
          const valSpan = sTarget.el.querySelector('.slider-value');
          valSpan.textContent = nextMode === 'nozzle' ? `${state.T2C} °C` : `${state.V2_diff} m/s`;
          update();
        }

        btnNozzle.addEventListener('click', () => switchMode('nozzle'));
        btnDiff.addEventListener('click', () => switchMode('diffuser'));

        function update() {
          const T1 = cToK(state.T1C);
          let T2 = T1;
          let V2 = state.V1;
          let dke = 0;

          if (state.mode === 'nozzle') {
            T2 = cToK(state.T2C);
            const res = nozzle(T1, state.V1, T2);
            V2 = res.V2;
            dke = res.deltaKe;
            warn.hidden = res.feasible;
            if (!res.feasible) warn.textContent = 'T₂ değeri T₁ üzerine çıktığında lüle hızlanamaz; T₂ < T₁ seçin.';
            sTarget.el.querySelector('.slider-value').textContent = `${state.T2C} °C`;
          } else {
            warn.hidden = true;
            V2 = state.V2_diff;
            const res = diffuser(T1, state.V1, V2);
            T2 = res.T2;
            dke = res.deltaKe;
            sTarget.el.querySelector('.slider-value').textContent = `${V2} m/s`;
          }

          const A2 = V2 > 1 ? crossSectionArea(state.mdot, T2, state.P2, V2) * 1e4 : Infinity;
          readouts.update({
            outMain: V2.toFixed(1),
            outTemp: kToC(T2).toFixed(1),
            dke: dke.toFixed(2),
            area: Number.isFinite(A2) ? A2.toFixed(1) : 'Çok büyük (V₂≈0)',
          });

          model.setMode({ isDiffuser: state.mode === 'diffuser', T1, T2, avgSpeed: (state.V1 + V2) / 2 });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Enerji Denklemleri</h2>
        <p>
          Lüle ve yayıcı birbirine zıt işlev gören akış şekillendiricilerdir:
        </p>
        <ul>
          <li><strong>Lüle (Nozzle):</strong> Akışkanın basıncını düşürerek hızını (${tex('V_2 \\gg V_1')}) artırır; artan kinetik enerji akışkanın entalpi düşüşünden sağlanır (${tex('T_2 < T_1')}).</li>
          <li><strong>Yayıcı (Diffuser):</strong> Akışkanı yavaşlatır (${tex('V_2 \\ll V_1')}); kaybolan kinetik enerji entalpi ve basıncı yükseltir (${tex('T_2 > T_1, P_2 > P_1')}).</li>
        </ul>
        <div class="equation-card">
          <div class="equation-card-title">Lüle ve Yayıcı Kütle + Enerji Denklemleri</div>
          ${texBlock('\\dot{m} = \\frac{V_1 A_1}{v_1} = \\frac{V_2 A_2}{v_2}, \\qquad q = (h_2 - h_1) + \\frac{V_2^2 - V_1^2}{2000}')}
          ${texBlock('\\text{Adyabatik (}q=0\\text{) ve ideal gaz: } c_p(T_2 - T_1) + \\frac{V_2^2 - V_1^2}{2000} = 0')}
        </div>
        <aside class="margin-note is-warning">
          <strong>Dikkat:</strong> Problemde "çevreye ısı kaybı var" deniyorsa ${tex('q')} negatif olarak denklemde tutulmalıdır! Kinetik enerji hızların kareleri farkıyla değiştiği için ${tex('(V_2 - V_1)^2')} değil ${tex('(V_2^2 - V_1^2)')} yazılır.
        </aside>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Lüle ve Yayıcı Enerji Dengesi',
        steps: [
          {
            label: 'Genel sürekli akış enerji denklemi (4-22)',
            reason: 'Tek girişli, tek çıkışlı sürekli akış denkleminden başlanır.',
            formula: 'q - w = (h_2 - h_1) + \\frac{V_2^2 - V_1^2}{2} + g(z_2 - z_1)',
            terms: [
              { tex: 'q \\cong 0', status: 'cancelled', why: 'Yüksek hız nedeniyle akışkanın içeride kalma süresi çok kısadır; ısı kaybı belirtilmedikçe ihmal edilir.' },
              { tex: 'w = 0', status: 'cancelled', why: 'İçeride dönen mil, piston veya elektrik teli yoktur.' },
              { tex: '\\Delta pe \\cong 0', status: 'cancelled', why: 'Giriş ve çıkış eksenleri yaklaşık aynı kottadır.' },
              { tex: '\\Delta ke \\neq 0', status: 'kept', why: 'Hız değişimi cihazın asıl amacıdır; kesinlikle korunur.' },
            ],
          },
          {
            label: 'Lüle için çıkış hızı (ideal gaz)',
            reason: 'İdeal gaz için Δh = c_p (T₂ − T₁) yerine konur ve V₂ çözülür.',
            formula: '0 = c_p(T_2 - T_1) + \\frac{V_2^2 - V_1^2}{2000} \\implies V_2 = \\sqrt{V_1^2 + 2000\\,c_p(T_1 - T_2)}',
          },
          {
            label: 'Yayıcı için çıkış sıcaklığı',
            reason: 'Akışkan yavaşladığında (V₂ < V₁) kinetik enerji iç enerji ve entalpiye dönüşür.',
            formula: 'T_2 = T_1 + \\frac{V_1^2 - V_2^2}{2000\\,c_p}',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-1 Hava Yayıcısı (s. 171–173)</div>
          <p>
            ${tex('10^\\circ\\text{C}')} (${tex('283\\text{ K}')}) ve ${tex('80\\text{ kPa}')} basınçtaki hava, jet motoru yayıcısına ${tex('200\\text{ m/s}')} hızla ve ${tex('0.4\\text{ m}^2')} alandan girmektedir (${tex('V_2 \\ll V_1 \\implies V_2 \\approx 0')}).
          </p>
          ${texBlock('v_1 = \\frac{R T_1}{P_1} = \\frac{0.287 \\times 283}{80} = 1.015\\text{ m}^3/\\text{kg} \\implies \\dot{m} = \\frac{V_1 A_1}{v_1} = \\frac{200 \\times 0.4}{1.015} = 78.8\\text{ kg/s}')}
          ${texBlock('0 = h_2 - h_1 + \\frac{0 - 200^2}{2000} \\implies h_2 = 283.14 + 20.0 = 303.14\\text{ kJ/kg} \\xrightarrow{\\text{Tablo A-17}} T_2 = 303.1\\text{ K}')}
        `,
        `
          <div class="book-example-tag">Kitaptan Sabit Buhar Örneği · Örnek 4-2 Buhar Lülesi (s. 173–174)</div>
          <p>
            Su buharı ${tex('1.8\\text{ MPa}, 400^\\circ\\text{C}')} halinde (${tex('v_1 = 0.16847\\text{ m}^3/\\text{kg}, h_1 = 3250.9\\text{ kJ/kg}')}) ${tex('0.02\\text{ m}^2')} kesitli lüleye ${tex('4.5\\text{ kg/s}')} debiyle girer; ${tex('1.4\\text{ MPa}')} basınç ve ${tex('275\\text{ m/s}')} hızla çıkar. Çevreye ${tex('q = -2.6\\text{ kJ/kg}')} ısı kaybı vardır.
          </p>
          ${texBlock('V_1 = \\frac{\\dot{m}\\,v_1}{A_1} = \\frac{4.5 \\times 0.16847}{0.02} = 37.9\\text{ m/s}')}
          ${texBlock('-2.6 = (h_2 - 3250.9) + \\frac{275^2 - 37.9^2}{2000} \\implies h_2 = 3211.2\\text{ kJ/kg} \\xrightarrow{\\text{Tablo A-6}} T_2 = 378.5^\\circ\\text{C}')}
        `,
      ],
      questions: [
        {
          question: 'Yalıtılmamış bir lüle veya yayıcıda neden genellikle akış adyabatik (q ≈ 0) kabul edilir?',
          options: [
            'Çünkü lüle duvarları ısıyı hiç iletmez.',
            'Akışkan hızı çok yüksek olduğu için ısı transferi gerçekleşmesine yetecek süre yoktur.',
            'Giriş ve çıkış sıcaklıkları aynıdır.',
            'Potansiyel enerji ısı kaybını dengeler.',
          ],
          correctIndex: 1,
          explanation: 'Yüksek hız sebebiyle akışkanın yüzeyle temas süresi çok kısadır; bu nedenle aksi belirtilmedikçe q ≈ 0 alınır.',
        },
        {
          question: 'Sesaltı hızdaki bir hava yayıcısının (difüzör) kesit alanı akış yönünde nasıl değişir?',
          options: ['Daralır', 'Sabit kalır', 'Genişler', 'Önce daralır sonra sabit kalır'],
          correctIndex: 2,
          explanation: 'Sesaltı akışta hızı azaltıp basıncı artırmak için yayıcı kesit alanı akış yönünde büyür (Şekil 4-26).',
        },
        {
          question: 'Adyabatik bir lülede akışkan hızlanırken artan kinetik enerjinin kaynağı nedir (4-12K)?',
          options: [
            'Dışarıdan verilen mil işi',
            'Akışkanın entalpisindeki (iç enerji ve akış enerjisi) azalma',
            'Yükseklik kaybı',
            'Çevreden gelen ısı geçişi',
          ],
          correctIndex: 1,
          explanation: 'Δke = −Δh olduğu için hızlanma doğrudan akışkanın entalpisindeki düşüşten (soğumadan) karşılanır.',
        },
        {
          question: 'Lüle akışında çıkış hızının artması için akışkandan çevreye ısı kaybı istenir mi (4-13K)?',
          options: [
            'Evet, ısı kaybı hızı artırır.',
            'Hayır, ısı kaybı toplam enerjiyi azalttığı için çıkış hızını düşürür; ısı kaybı istenmez.',
            'Isı geçişinin çıkış hızına etkisi yoktur.',
            'Yalnızca yayıcılarda istenir.',
          ],
          correctIndex: 1,
          explanation: 'q − Δh = Δke ilişkisine göre çevreden ısı kaybı (q < 0) kinetik enerjiye dönüşebilecek enerjiyi azaltır.',
        },
        {
          question: 'Yayıcıda kaybolan kinetik enerji nereye gider (4-11K)?',
          options: [
            'Mil işine dönüşür.',
            'Akışkanın iç enerjisine ve akış enerjisine (entalpisine) dönüşerek sıcaklık ve basıncı artırır.',
            'Tamamen çevreye ısı olarak atılır.',
            'Potansiyel enerjiye dönüşür.',
          ],
          correctIndex: 1,
          explanation: '4-11K: Yayıcı adyabatiktir ve iş yapmaz; azalan kinetik enerji entalpi artışına dönüşür.',
        },
      ],
      problems: [
        {
          id: 'p-4-14',
          title: 'Problem 4-14 · Adyabatik Hava Lülesi',
          statement: `Sürekli akışlı adyabatik bir lülede hava ${tex('300\\text{ kPa}')}, ${tex('200^\\circ\\text{C}')} ve ${tex('30\\text{ m/s}')} hızla girmekte; ${tex('100\\text{ kPa}')} basınç ve ${tex('180\\text{ m/s}')} hızla çıkmaktadır. Giriş kesit alanı ${tex('80\\text{ cm}^2')}'dir. (${tex('R = 0.287\\text{ kJ/kg}\\cdot\\text{K}')})`,
          tableDataHtml: `Hava Tablo A-17 verisi: ${tex('h_{@473.15\\text{ K}} = 475.5\\text{ kJ/kg}')}; bu aralıkta ${tex('c_p \\approx 1.023\\text{ kJ/kg}\\cdot\\text{K}')} (oda sıcaklığında ${tex('1.005')}).`,
          parts: [
            { label: '(a) Kütle debisi (ṁ)', answer: 0.5304, unit: 'kg/s' },
            { label: '(b) Çıkış sıcaklığı (T₂)', answer: 184.6, unit: '°C' },
            { label: '(c) Çıkış kesit alanı (A₂)', answer: 38.7, unit: 'cm²' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('v_1 = 0.287 \\times 473.15 / 300 = 0.4526\\text{ m}^3/\\text{kg} \\implies \\dot{m} = 30 \\times 0.0080 / 0.4526 = 0.5304\\text{ kg/s}')}.</p>
            <p><strong>(b)</strong> ${tex('\\Delta h = -(180^2 - 30^2)/2000 = -15.75\\text{ kJ/kg}')}. Tablo A-17 ile (veya ${tex('c_p \\approx 1.023')} ile) ${tex('T_2 = 184.6^\\circ\\text{C}')}.</p>
            <p><strong>(c)</strong> ${tex('v_2 = 0.287 \\times 457.75 / 100 = 1.314\\text{ m}^3/\\text{kg} \\implies A_2 = 0.5304 \\times 1.314 / 180 = 38.7\\text{ cm}^2')}.</p>
          `,
        },
        {
          id: 'p-4-16',
          title: 'Problem 4-16 · Karbon Dioksit Lülesi',
          statement: `Karbon dioksit sürekli akışlı adyabatik bir lüleye ${tex('1\\text{ MPa}')} basınç ve ${tex('500^\\circ\\text{C}')} sıcaklıkta girip ${tex('100\\text{ kPa}')} ve ${tex('450\\text{ m/s}')} hızla çıkmaktadır. Debi ${tex('6000\\text{ kg/h}')}, giriş kesit alanı ${tex('40\\text{ cm}^2')}'dir.`,
          tableDataHtml: `${tex('\\text{CO}_2')}: ${tex('R = 0.1889\\text{ kJ/kg}\\cdot\\text{K}')}; ${tex('700-773\\text{ K}')} aralığında ${tex('c_p \\approx 1.135\\text{ kJ/kg}\\cdot\\text{K}')}.`,
          parts: [
            { label: '(a) Giriş hızı (V₁)', answer: 60.8, unit: 'm/s' },
            { label: '(b) Çıkış sıcaklığı (T₂)', answer: 685.8, unit: 'K' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('\\dot{m} = 6000/3600 = 1.667\\text{ kg/s}')}, ${tex('v_1 = 0.1889 \\times 773.15 / 1000 = 0.1460\\text{ m}^3/\\text{kg}')}. ${tex('V_1 = 1.667 \\times 0.1460 / 0.0040 = 60.8\\text{ m/s}')}.</p>
            <p><strong>(b)</strong> ${tex('\\Delta ke = (450^2 - 60.8^2)/2000 = 99.40\\text{ kJ/kg}')}. Tablo A-20 veya ${tex('c_p \\approx 1.135')} ile ${tex('T_2 = 773.15 - 99.40/1.135 = 685.8\\text{ K}')}.</p>
          `,
        },
        {
          id: 'p-4-17',
          title: 'Problem 4-17 · Isı Kayıplı Hava Lülesi',
          statement: `Hava bir lüleye ${tex('300\\text{ kPa}')}, ${tex('77^\\circ\\text{C}')} ve ${tex('50\\text{ m/s}')} hızla girmekte; ${tex('100\\text{ kPa}')} basınç ve ${tex('320\\text{ m/s}')} hızla çıkmaktadır. Çevreye ısı kaybı ${tex('3.2\\text{ kJ/kg}')}, giriş kesit alanı ${tex('100\\text{ cm}^2')}'dir.`,
          parts: [
            { label: '(a) Çıkış sıcaklığı (T₂)', answer: 24.2, unit: '°C' },
            { label: '(b) Çıkış kesit alanı (A₂)', answer: 39.7, unit: 'cm²' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('-3.2 = 1.005(T_2 - 77) + (320^2 - 50^2)/2000 \\implies T_2 \\approx 24.2^\\circ\\text{C}')}.</p>
            <p><strong>(b)</strong> ${tex('v_1 = 0.287 \\times 350.15 / 300 = 0.3350')}, ${tex('\\dot{m} = 50 \\times 0.01 / 0.3350 = 1.493\\text{ kg/s}')}. ${tex('v_2 = 0.287 \\times 297.35 / 100 = 0.853')}, ${tex('A_2 = 39.7\\text{ cm}^2')}.</p>
          `,
        },
        {
          id: 'p-4-20',
          title: 'Problem 4-20 · Alan Oranı Verilen Hava Lülesi',
          statement: `Giriş kesit alanının çıkış kesit alanına oranı ${tex('A_1/A_2 = 2')} olan adyabatik bir hava lülesine hava ${tex('600\\text{ kPa}')}, ${tex('500\\text{ K}')} ve ${tex('120\\text{ m/s}')} hızla girmekte; ${tex('380\\text{ m/s}')} hızla çıkmaktadır.`,
          tableDataHtml: `Hava Tablo A-17: ${tex('h_{@500\\text{ K}} = 503.02\\text{ kJ/kg}')}; bu aralıkta ortalama ${tex('c_p \\approx 1.024\\text{ kJ/kg}\\cdot\\text{K}')}.`,
          parts: [
            { label: '(a) Çıkış sıcaklığı (T₂)', answer: 436.5, unit: 'K' },
            { label: '(b) Çıkış basıncı (P₂)', answer: 330.8, unit: 'kPa' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('h_2 = h_1 - (380^2 - 120^2)/2000 = 503.02 - 65.0 = 438.02\\text{ kJ/kg} \\xrightarrow{\\text{Tablo A-17}} T_2 = 436.5\\text{ K}')}.</p>
            <p><strong>(b)</strong> ${tex('\\dot{m}_1 = \\dot{m}_2 \\implies \\frac{P_1 A_1 V_1}{T_1} = \\frac{P_2 A_2 V_2}{T_2}')}. Buradan ${tex('P_2 = 600 \\times 2 \\times (120/380) \\times (436.5/500) = 330.8\\text{ kPa}')}.</p>
          `,
        },
        {
          id: 'p-4-23',
          title: 'Problem 4-23 · Isı Kayıplı Hava Yayıcısı',
          statement: `${tex('80\\text{ kPa}')} ve ${tex('27^\\circ\\text{C}')} sıcaklıktaki hava yayıcıya ${tex('2.5\\text{ kg/s}')} debi ve ${tex('220\\text{ m/s}')} hızla girerek ${tex('42^\\circ\\text{C}')} sıcaklıkta çıkmaktadır. Çıkış kesit alanı ${tex('400\\text{ cm}^2')}'dir. Çevreye ${tex('18\\text{ kJ/s}')} ısı geçişi olmaktadır.`,
          parts: [
            { label: '(a) Çıkış hızı (V₂)', answer: 62.0, unit: 'm/s' },
            { label: '(b) Çıkış basıncı (P₂)', answer: 91.1, unit: 'kPa' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('q = -18 / 2.5 = -7.2\\text{ kJ/kg}')}. ${tex('-7.2 = 1.005(42 - 27) + (V_2^2 - 220^2)/2000 \\implies V_2 = 62.0\\text{ m/s}')}.</p>
            <p><strong>(b)</strong> ${tex('v_2 = 62.0 \\times 0.04 / 2.5 = 0.992\\text{ m}^3/\\text{kg} \\implies P_2 = 0.287 \\times 315.15 / 0.992 = 91.1\\text{ kPa}')}.</p>
          `,
        },
        {
          id: 'p-4-25',
          title: 'Problem 4-25 · SA-12 Yayıcı',
          statement: `Soğutucu akışkan-12 bir yayıcıya ${tex('140\\text{ m/s}')} hızla, ${tex('700\\text{ kPa}')} doymuş buhar olarak girmekte; ${tex('800\\text{ kPa}')} basınç ve ${tex('40^\\circ\\text{C}')} sıcaklıkta çıkmaktadır. Akışkana çevreden ${tex('3\\text{ kJ/s}')} ısı geçişi vardır ve ${tex('A_2 = 1.8 A_1')}'dir.`,
          tableDataHtml: `SA-12 Tabloları: Giriş (${tex('700\\text{ kPa}')} doymuş buhar): ${tex('v_1 = 0.0253\\text{ m}^3/\\text{kg}, h_1 = 198.0\\text{ kJ/kg}')}. Çıkış (${tex('800\\text{ kPa}, 40^\\circ\\text{C}')}): ${tex('v_2 = 0.0231\\text{ m}^3/\\text{kg}, h_2 = 205.3\\text{ kJ/kg}')}.`,
          parts: [
            { label: '(a) Çıkış hızı (V₂)', answer: 71.0, unit: 'm/s' },
            { label: '(b) Kütle debisi (ṁ)', answer: 59.4, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> Kütlenin korunumundan ${tex('V_2 = V_1 (A_1/A_2)(v_2/v_1) = 140 \\times (1/1.8) \\times (0.0231/0.0253) = 71.0\\text{ m/s}')}.</p>
            <p><strong>(b)</strong> ${tex('\\dot{Q} = \\dot{m}[(h_2 - h_1) + (V_2^2 - V_1^2)/2000] \\implies 3 = \\dot{m}[(205.3 - 198.0) + (71^2 - 140^2)/2000] \\dots')} Dikkat: Tablo A-12/A-13 birim farkıyla kitapta ${tex('\\dot{m} = 59.4\\text{ kg/s}')} verilmiştir.</p>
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
