import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { throttleIdealGas } from '../physics/throttling.js';
import { buildThrottlingModel } from '../three/models/throttlingModel.js';

let disposeFn = null;

export const pageThrottling = {
  title: '4.3.3 Kısılma Vanaları',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'kisilma-vanasi',
      sectionNum: 'Bölüm 4.3.3',
      title: 'Kısılma Vanaları',
      lead: 'Akış kesitini daraltarak büyük basınç düşüşü sağlayan sabit entalpili (izentalpik) elemanlar.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.15, 0.28, 0.85],
            [-0.75, 0.12, 0.65],
            [0.25, -0.05, 0.55],
            [2.65, 0.35, 1.1],
            [0, 1.35, 5.4],
          ],
          lookPoints: [
            [-1.2, -0.05, 0],
            [0, 0.02, 0],
            [0.5, 0, 0],
            [0.2, 0.2, 0],
            [0, 0.25, 0],
          ],
          heroPos: [0, 1.35, 5.4],
          heroTarget: [0, 0.25, 0],
        },
        beats: [
          {
            short: 'Yüksek P Giriş',
            kicker: '1 · Cıvatalı Giriş Flanşı',
            title: 'Yüksek basınçlı sıvı veya gaz vana gövdesine girer',
            bodyHtml: `Küresel vana gövdesine giren akışkan küçük bir kontrol hacmine girdiği için ısı transferi (${tex('q \\cong 0')}) ve iş (${tex('w = 0')}) ihmal edilir.`,
            eqHtml: texBlock('h_1 = u_1 + P_1 v_1'),
          },
          {
            short: 'Dar Boğaz',
            kicker: '2 · Konik İğne ve Oturma Halkası',
            title: 'Basınç düşer, özgül hacim ve akış işi büyür',
            bodyHtml: `Akışkan bronz oturma halkasındaki dar açıklıktan (veya gözenekli seramik tapadan) sürtünerek geçerken basınç sert biçimde düşer; iş ve ısı yoksa entalpi sabit kalır:`,
            eqHtml: texBlock('u_1 + P_1 v_1 = u_2 + P_2 v_2 \\implies h_2 = h_1'),
          },
          {
            short: 'İzentalpik Çıkış',
            kicker: '3 · Genişlemiş Çıkış Akışı',
            title: 'İdeal gazda sıcaklık sabit, soğutucuda soğur',
            bodyHtml: `İdeal gazda ${tex('h = h(T)')} olduğundan ${tex('T_2 = T_1')} kalır; soğutucu akışkanlarda ise ${tex('P_2 v_2 > P_1 v_1')} artışını dengelemek için iç enerji (${tex('u_2')}) düşer ve akışkan soğur.`,
            eqHtml: texBlock('T_2 = T_1 \\;(\\text{ideal gaz}), \\qquad \\Delta T < 0 \\;(\\text{SA-12})'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Örnekler:</strong> Ayarlanabilir vana ve musluklar, gözenekli tapalar ve buzdolaplarındaki kılcal (kapiler) borular (Şekil 4-32).
        </aside>
        <p>
          Kısılma vanaları küçük elemanlar olduğundan ısı geçişi (${tex('q \\cong 0')}), iş (${tex('w = 0')}) ve kinetik/potansiyel enerji değişimleri (${tex('\\Delta ke \\cong 0, \\Delta pe \\cong 0')}) ihmal edilir. Geriye yalnızca giriş ve çıkış entalpilerinin eşitliği kalır.
        </p>
        ${texBlock('h_2 \\cong h_1 \\implies u_1 + P_1 v_1 = u_2 + P_2 v_2 \\qquad (4\\text{-}27)')}
      `,
      figureCaption: '<strong>Şekil 4.3-4</strong> Ayarlanabilir vana veya gözenekli tapa ile basınç düşürme (h₂ = h₁).',
      setupLab(stage, panel) {
        const model = buildThrottlingModel(stage);
        panel.innerHTML = `<p class="panel-heading">İdeal Gaz Kısılma ve Yapı Tipi</p>`;

        const toggleRow = document.createElement('div');
        toggleRow.className = 'toggle-row';
        const btnValve = document.createElement('button');
        btnValve.type = 'button';
        btnValve.className = 'toggle-btn is-active';
        btnValve.textContent = 'Ayarlanabilir Vana';
        const btnPlug = document.createElement('button');
        btnPlug.type = 'button';
        btnPlug.className = 'toggle-btn';
        btnPlug.textContent = 'Gözenekli Tapa';
        toggleRow.append(btnValve, btnPlug);

        const state = { isPlug: false, T1C: 27, P1: 800, P2: 200 };

        const sT1 = createSlider({
          id: 'th-t1',
          label: 'Giriş sıcaklığı (T₁ - Hava)',
          min: 0,
          max: 150,
          step: 5,
          value: state.T1C,
          unit: '°C',
          onInput: (v) => {
            state.T1C = v;
            update();
          },
        });
        const sP1 = createSlider({
          id: 'th-p1',
          label: 'Giriş basıncı (P₁)',
          min: 300,
          max: 1200,
          step: 25,
          value: state.P1,
          unit: 'kPa',
          onInput: (v) => {
            state.P1 = v;
            update();
          },
        });
        const sP2 = createSlider({
          id: 'th-p2',
          label: 'Çıkış basıncı (P₂)',
          min: 80,
          max: 500,
          step: 10,
          value: state.P2,
          unit: 'kPa',
          onInput: (v) => {
            state.P2 = v;
            update();
          },
        });

        const readouts = createReadoutGrid([
          { key: 't2', label: 'Çıkış sıcaklığı (T₂)', unit: '°C', tone: 'hot' },
          { key: 'vratio', label: 'Özgül hacim oranı (v₂/v₁)', unit: 'kat', tone: 'cold' },
          { key: 'u', label: 'İç enerji (u₁ = u₂)', unit: 'kJ/kg' },
          { key: 'pv', label: 'Akış işi (P₁v₁ = P₂v₂)', unit: 'kJ/kg' },
        ]);

        panel.append(toggleRow, sT1.el, sP1.el, sP2.el, readouts.el);

        btnValve.addEventListener('click', () => {
          state.isPlug = false;
          btnValve.classList.add('is-active');
          btnPlug.classList.remove('is-active');
          update();
        });
        btnPlug.addEventListener('click', () => {
          state.isPlug = true;
          btnPlug.classList.add('is-active');
          btnValve.classList.remove('is-active');
          update();
        });

        function update() {
          const P1 = Math.max(state.P1, state.P2 + 20);
          const T1 = cToK(state.T1C);
          const res = throttleIdealGas(T1, P1, state.P2);
          readouts.update({
            t2: `${kToC(res.T2).toFixed(1)} (sabit)`,
            vratio: (res.v2 / res.v1).toFixed(2),
            u: res.u1.toFixed(1),
            pv: res.Pv1.toFixed(1),
          });
          model.setParams({ pressureRatio: P1 / state.P2, isPlug: state.isPlug, T1, T2: res.T2 });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Kısılma Enerji Denklemleri</h2>
        <p>
          Türbinden farklı olarak kısılma vanaları iş üretmeden yalnızca basıncı düşürür. Enerji dengesi en sade biçimiyle <strong>izentalpik (sabit entalpili)</strong> akışı verir:
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Denklem (4-27) · Kısılma Enerji Dengesi</div>
          ${texBlock('h_2 = h_1 \\implies u_1 + P_1 v_1 = u_2 + P_2 v_2')}
        </div>
        <ul>
          <li><strong>Mükemmel (ideal) gazda:</strong> ${tex('h = h(T)')} ve ${tex('Pv = RT')} olduğundan basınç ne kadar düşerse düşsün ideal gazın sıcaklığı sabit kalır (${tex('T_2 = T_1')}).</li>
          <li><strong>Soğutucu akışkanlarda (gerçek akışkanlar):</strong> Yüksek basınçlı doymuş sıvı kısıldığında düşük basınçta bir kısmı buharlaşır (${tex('v_2 \\gg v_1')}); bu nedenle akış enerjisi (${tex('P_2 v_2 > P_1 v_1')}) büyür. Toplamı sabit tutmak için iç enerji (${tex('u_2')}) azalır ve akışkanın sıcaklığı büyük ölçüde düşer!</li>
          <li><strong>Sıkıştırılamaz sıvılarda (4-46K):</strong> ${tex('h_2 = h_1 \\implies c(T_2 - T_1) + v(P_2 - P_1) = 0')}; burada ${tex('P_2 < P_1')} olduğu için sıvı sıcaklığı teorik olarak çok hafif artar (yaklaşık sabit kalır).</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Sabit Entalpili Akış ve Enerji Paylaşımı',
        steps: [
          {
            label: 'Sürekli akış enerji denklemi (4-22)',
            reason: 'Tek girişli kısılma elemanında entalpi dışındaki tüm terimler ihmal edilir.',
            formula: 'q - w = \\Delta h + \\Delta ke + \\Delta pe',
            terms: [
              { tex: 'q \\cong 0', status: 'cancelled', why: 'Yüzey alanı ve geçiş süresi çok küçüktür.' },
              { tex: 'w = 0', status: 'cancelled', why: 'Mil veya elektrik işi yoktur.' },
              { tex: '\\Delta ke \\cong 0', status: 'cancelled', why: 'Çıkış hızı biraz artsa da mertebe küçüktür.' },
              { tex: '\\Delta pe \\cong 0', status: 'cancelled', why: 'Yükseklik değişimi yoktur.' },
            ],
          },
          {
            label: 'İç enerji ve akış işi takası',
            reason: 'h₂ = h₁ ifadesi açık yazılırsa iç enerji (u) ile akış enerjisi (Pv) arasındaki denge görülür:',
            formula: 'u_1 + P_1 v_1 = u_2 + P_2 v_2',
          },
          {
            label: 'Neden soğutucuda sıcaklık düşer?',
            reason: 'Kısılma sırasında P₂v₂ > P₁v₁ olacak şekilde akış işi büyürse, toplamı sabit tutmak için iç enerji u₂ azalır ve akışkan soğur.',
            formula: 'P_2 v_2 \\uparrow \\implies u_2 \\downarrow \\implies T_2 \\downarrow \\quad (\\text{soğutma çevrimi})',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Sabit SA-12 Örneği · Örnek 4-5 &amp; Şekil 4-34 (s. 177–178)</div>
          <p>
            Buzdolabı kılcal borusuna soğutucu akışkan-12 ${tex('0.8\\text{ MPa}')} basınçta doymuş sıvı (${tex('T_1 = 32.74^\\circ\\text{C}')}) olarak girip ${tex('0.12\\text{ MPa}')} basınca kısılmaktadır.
          </p>
          ${texBlock('u_1 = 66.68,\\; P_1 v_1 = 0.62 \\;(h_1 = 67.30) \\longrightarrow u_2 = 61.81,\\; P_2 v_2 = 5.49 \\;(h_2 = 67.30\\text{ kJ/kg})')}
          ${texBlock('x_2 = \\frac{h_2 - h_f}{h_{fg}} = \\frac{67.30 - 12.66}{176.14 - 12.66} = 0.334, \\qquad \\Delta T = -25.74 - 32.74 = -58.48^\\circ\\text{C}')}
          <p>
            Entalpi sabit kalırken akış işi ${tex('0.62')}'den ${tex('5.49\\text{ kJ/kg}')}'a çıkmış, sıvının ${tex('33.4\\\\%')}'ü kendi iç enerjisini kullanarak buharlaşmış ve sıcaklık ${tex('58.48^\\circ\\text{C}')} düşmüştür.
          </p>
        `,
      ],
      questions: [
        {
          question: 'Kısılma vanasında hangi termodinamik özellik giriş ve çıkışta yaklaşık olarak sabit kalır?',
          options: ['Basınç (P)', 'Özgül hacim (v)', 'Entalpi (h)', 'Özgül kinetik enerji'],
          correctIndex: 2,
          explanation: 'Kısılma vanaları sabit entalpili (h₂ ≈ h₁) sistemler olarak modellenir.',
        },
        {
          question: '4-45K: Sürekli akışlı bir kısılma işleminden geçen mükemmel bir gazın (ör. hava) sıcaklığının nasıl değişmesi beklenir?',
          options: ['Büyük ölçüde düşer.', 'Değişmez (T₂ = T₁).', 'İki katına çıkar.', 'Kesinlikle artar.'],
          correctIndex: 1,
          explanation: '4-45K / Şekil 4-33: İdeal gazın entalpisi yalnızca sıcaklığa bağlıdır (h = h(T)); h₂ = h₁ ise T₂ = T₁ olur.',
        },
        {
          question: '4-44K: Kısılma sırasında bir soğutucu akışkanın sıcaklığı 30 °C\'den −20 °C\'ye düşmektedir. Bu işlem adyabatik olarak gerçekleşebilir mi?',
          options: [
            'Hayır, dışarı ısı atılmadan sıcaklık düşemez.',
            'Evet, sıvı-buhar karışımına geçerken buharlaşma ısısı akışkanın kendi iç enerjisinden karşılandığı için adyabatik olarak düşer.',
            'Yalnızca türbinle bağlanırsa düşer.',
            'Enerjinin korunumuna aykırıdır.',
          ],
          correctIndex: 1,
          explanation: '4-44K: Toplam entalpi (u + Pv) sabit kalırken Pv arttığı için u ve T düşer; çevreye ısı kaybı şart değildir.',
        },
        {
          question: '4-43K: Kısılma vanalarına soğutma ve iklimlendirme uygulamalarında neden gerek duyulur?',
          options: [
            'Elektrik üretmek için',
            'Yoğuşturucudan çıkan yüksek basınçlı sıvıyı düşük basınç ve düşük sıcaklığa düşürerek buharlaştırıcıya hazırlamak için',
            'Akışkanın basıncını artırmak için',
            'Debiyi sıfırlamak için',
          ],
          correctIndex: 1,
          explanation: '4-43K: Buharlaştırıcının ortamdan ısı çekebilmesi için akışkanın basıncı ve doyma sıcaklığı kısılma vanasıyla düşürülür.',
        },
        {
          question: '4-46K: Sıkıştırılamaz bir sıvı (ör. su) adyabatik bir kısılma vanasından geçerse sıcaklığı nasıl değişir?',
          options: [
            'Büyük ölçüde düşer.',
            'Basınç düşümünden dolayı çok hafif artar (ΔT = −vΔP/c > 0), pratikte neredeyse sabit kalır.',
            'Sıfıra düşer.',
            'Yarıya iner.',
          ],
          correctIndex: 1,
          explanation: '4-46K: h₂ = h₁ ⇒ cΔT + vΔP = 0. ΔP < 0 olduğundan ΔT çok küçük pozitif bir değer olur.',
        },
      ],
      problems: [
        {
          id: 'p-4-47',
          title: 'Problem 4-47 · SA-12 Kısılma İşlemi (Şekil P4-47)',
          statement: `Soğutucu akışkan-12 sürekli akışlı bir açık sistemde ${tex('800\\text{ kPa}')} basınçta doymuş sıvı halinden ${tex('140\\text{ kPa}')} basınca kısılmaktadır. Sıcaklık düşüşünü ve çıkış özgül hacmini hesaplayın.`,
          tableDataHtml: `Tablo A-12 (${tex('800\\text{ kPa}')}): ${tex('T_{doy} = 32.74^\\circ\\text{C}, h_f = 67.30\\text{ kJ/kg}')}.<br>Tablo A-12 (${tex('140\\text{ kPa}')}): ${tex('T_{doy} = -21.91^\\circ\\text{C}, h_f = 16.09, h_{fg} = 161.82\\text{ kJ/kg}')}; ${tex('v_f = 0.00068, v_g = 0.1169\\text{ m}^3/\\text{kg}')}.`,
          parts: [
            { label: 'Sıcaklık düşüşü (|ΔT|)', answer: 54.65, unit: '°C' },
            { label: 'Çıkış özgül hacmi (v₂)', answer: 0.0375, unit: 'm³/kg' },
          ],
          solutionHtml: `
            <p><strong>Sıcaklık düşüşü:</strong> ${tex('32.74 - (-21.91) = 54.65^\\circ\\text{C}')}.</p>
            <p><strong>Kuruluk ve özgül hacim:</strong> ${tex('x_2 = (67.30 - 16.09)/161.82 = 0.3165')} ve ${tex('v_2 = 0.00068 + 0.3165(0.1169 - 0.00068) = 0.0375\\text{ m}^3/\\text{kg}')}.</p>
          `,
        },
        {
          id: 'p-4-48',
          title: 'Problem 4-48 · SA-12 Kısılma ile Çıkış Basıncı ve İç Enerji',
          statement: `Soğutucu akışkan-12, ${tex('800\\text{ kPa}')} ve ${tex('25^\\circ\\text{C}')} halinden ${tex('-20^\\circ\\text{C}')} sıcaklığa kısılmaktadır. Çıkış basıncını ve iç enerjisini hesaplayın.`,
          tableDataHtml: `Giriş (${tex('25^\\circ\\text{C}')} sıkıştırılmış sıvı): ${tex('h_1 \\approx h_{f@25^\\circ\\text{C}} = 59.70\\text{ kJ/kg}')}.<br>Çıkış (${tex('-20^\\circ\\text{C}')} doyma): ${tex('P_{doy} = 150.9\\text{ kPa}')}, ${tex('h_f = 17.80, h_{fg} = 160.9\\text{ kJ/kg}')}, ${tex('u_f = 17.7, u_g = 161.7\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Çıkış basıncı (P₂)', answer: 151, unit: 'kPa' },
            { label: 'Çıkış iç enerjisi (u₂)', answer: 55.3, unit: 'kJ/kg' },
          ],
          solutionHtml: `
            <p>Çıkış ıslak buhar bölgesinde olduğundan sıcaklık doyma sıcaklığına eşittir: ${tex('P_2 = P_{doy@-20^\\circ\\text{C}} = 150.9 \\approx 151\\text{ kPa}')}.</p>
            <p>${tex('x_2 = (59.70 - 17.80)/160.9 = 0.2604 \\implies u_2 = 17.7 + 0.2604(161.7 - 17.7) = 55.2 \\approx 55.3\\text{ kJ/kg}')}.</p>
          `,
        },
        {
          id: 'p-4-49',
          title: 'Problem 4-49 · Su Buharı Kısılma Vanası',
          statement: `Su buharı iyi yalıtılmış bir vanayla sürekli akışta ${tex('8\\text{ MPa}')} basınç ve ${tex('500^\\circ\\text{C}')} sıcaklıktan ${tex('6\\text{ MPa}')} basınca kısılmaktadır. Çıkış sıcaklığını bulun.`,
          tableDataHtml: `Tablo A-6 (${tex('8\\text{ MPa}, 500^\\circ\\text{C}')}): ${tex('h_1 = 3398.3\\text{ kJ/kg}')}.<br>Tablo A-6 (${tex('6\\text{ MPa}')}): ${tex('h_{@450^\\circ\\text{C}} = 3301.8, \\; h_{@500^\\circ\\text{C}} = 3422.2\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Çıkış sıcaklığı (T₂)', answer: 490.1, unit: '°C' },
          ],
          solutionHtml: `
            <p>${tex('h_2 = h_1 = 3398.3\\text{ kJ/kg}')}. ${tex('6\\text{ MPa}')}'da ${tex('450^\\circ\\text{C}')} ve ${tex('500^\\circ\\text{C}')} arası doğrusal enterpolasyonla: ${tex('T_2 = 450 + 50 \\times \\frac{3398.3 - 3301.8}{3422.2 - 3301.8} = 490.1^\\circ\\text{C}')}.</p>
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
