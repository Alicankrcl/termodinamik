import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { mixingWater } from '../physics/mixing.js';
import { buildMixingModel } from '../three/models/mixingModel.js';

let disposeFn = null;

export const pageMixing = {
  title: '4.3.4a Karışma Odaları',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'karisma-odasi',
      sectionNum: 'Bölüm 4.3.4a',
      title: 'Karışma Odaları',
      lead: 'İki veya daha fazla akışkanın doğrudan temas ederek tek bir akışa dönüştüğü T-bağlantıları ve besleme suyu ısıtıcıları.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.15, 0.25, 0.9],
            [-0.85, 0.05, 0.8],
            [0.45, 0.18, 0.72],
            [2.65, 0.35, 1.15],
            [-0.1, 0.85, 5.5],
          ],
          lookPoints: [
            [-1.3, 0, 0],
            [-0.35, -0.2, 0],
            [0.6, 0, 0],
            [0.3, -0.1, 0],
            [0, -0.35, 0],
          ],
          heroPos: [-0.1, 0.85, 5.5],
          heroTarget: [0, -0.35, 0],
        },
        beats: [
          {
            short: 'İki Giriş',
            kicker: '1 · Sıcak Akış ve Soğuk Sparger',
            title: 'İki ayrı akış tamburda buluşur',
            bodyHtml: `Soldan sıcak su (${tex('\\dot{m}_1, h_1')}), alttaki delikli sparger başlığından ise soğuk su (${tex('\\dot{m}_2, h_2')}) tambura püskürtülür.`,
            eqHtml: texBlock('\\dot{m}_1 + \\dot{m}_2 = \\dot{m}_3'),
          },
          {
            short: 'Karışma Bölgesi',
            kicker: '2 · Sarmal Statik Karıştırıcı',
            title: 'Isı alışverişi kontrol hacminin içinde kalır',
            bodyHtml: `Sarmal kanatçıklar iki akışkanı homojen karıştırır. Gövde yalıtımlı (${tex('\\dot{Q} \\cong 0')}) ve iş sıfır (${tex('\\dot{W} = 0')}) olduğundan giren enerji çıkana eşittir:`,
            eqHtml: texBlock('\\dot{m}_1 h_1 + \\dot{m}_2 h_2 = \\dot{m}_3 h_3'),
          },
          {
            short: 'Denge Çıkışı',
            kicker: '3 · Homojen Karışım Çıkışı',
            title: 'Çıkış sıcaklığı ağırlıklı ortalamadır',
            bodyHtml: `Sabit özgül ısılı sıvılarda çıkış sıcaklığı mutlaka soğuk ve sıcak giriş sıcaklıklarının arasında bir denge değerine oturur:`,
            eqHtml: texBlock('T_3 = \\frac{\\dot{m}_1 T_1 + \\dot{m}_2 T_2}{\\dot{m}_1 + \\dot{m}_2}'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Not:</strong> Karışma odasının ayrı bir kazan gibi görünmesi şart değildir; duştaki basit bir T veya Y boru bağlantısı da karışma odasıdır (Şekil 4-35).
        </aside>
        <p>
          Karışma odaları iyi yalıtılmıştır (${tex('\\dot{Q} \\cong 0')}), mekanik iş yoktur (${tex('\\dot{W} = 0')}) ve hız/yükseklik değişimleri ihmal edilir. Hem kütle hem de enerji korunumu birlikte yazılır:
        </p>
        ${texBlock('\\dot{m}_1 + \\dot{m}_2 = \\dot{m}_3, \\qquad \\dot{m}_1 h_1 + \\dot{m}_2 h_2 = \\dot{m}_3 h_3')}
      `,
      figureCaption: '<strong>Şekil 4.3-5</strong> Sıcak ve soğuk su akışlarının birleştiği T-bağlantısı.',
      setupLab(stage, panel) {
        const model = buildMixingModel(stage);
        panel.innerHTML = `<p class="panel-heading">Su Karışma Odası Simülatörü</p>`;

        const state = { m1: 0.5, T1C: 80, m2: 0.86, T2C: 20 };

        const sm1 = createSlider({
          id: 'mx-m1',
          label: 'Sıcak su debisi (ṁ₁)',
          min: 0.1,
          max: 3.0,
          step: 0.05,
          value: state.m1,
          unit: 'kg/s',
          format: (x) => x.toFixed(2),
          onInput: (v) => {
            state.m1 = v;
            update();
          },
        });
        const sT1 = createSlider({
          id: 'mx-t1',
          label: 'Sıcak su sıcaklığı (T₁)',
          min: 35,
          max: 95,
          step: 1,
          value: state.T1C,
          unit: '°C',
          onInput: (v) => {
            state.T1C = v;
            update();
          },
        });
        const sm2 = createSlider({
          id: 'mx-m2',
          label: 'Soğuk su debisi (ṁ₂)',
          min: 0.1,
          max: 3.0,
          step: 0.05,
          value: state.m2,
          unit: 'kg/s',
          format: (x) => x.toFixed(2),
          onInput: (v) => {
            state.m2 = v;
            update();
          },
        });
        const sT2 = createSlider({
          id: 'mx-t2',
          label: 'Soğuk su sıcaklığı (T₂)',
          min: 5,
          max: 35,
          step: 1,
          value: state.T2C,
          unit: '°C',
          onInput: (v) => {
            state.T2C = v;
            update();
          },
        });

        const readouts = createReadoutGrid([
          { key: 't3', label: 'Çıkış sıcaklığı (T₃)', unit: '°C', tone: 'hot' },
          { key: 'm3', label: 'Toplam debi (ṁ₃)', unit: 'kg/s', tone: 'cold' },
          { key: 'ratio', label: 'Debi oranı (ṁ₁/ṁ₂)', unit: '' },
          { key: 'qswap', label: 'Aktarılan ısıl güç', unit: 'kW' },
        ]);

        panel.append(sm1.el, sT1.el, sm2.el, sT2.el, readouts.el);

        function update() {
          const T1 = cToK(state.T1C);
          const T2 = cToK(state.T2C);
          const res = mixingWater(state.m1, T1, state.m2, T2);
          readouts.update({
            t3: kToC(res.T3).toFixed(1),
            m3: res.m3.toFixed(2),
            ratio: (state.m1 / state.m2).toFixed(2),
            qswap: res.Q_hot.toFixed(1),
          });
          model.setParams({ m1: state.m1, T1, m2: state.m2, T2, T3: res.T3 });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Karışma Odası Enerji Denklemleri</h2>
        <p>
          Birden fazla akış doğrudan tek boruda buluştuğunda hem kütle debileri hem de taşınan toplam enerjiler toplanır:
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Kütle ve Enerji Korunumu (Çok Akışlı, Q̇ ≈ 0, Ẇ = 0)</div>
          ${texBlock('\\sum \\dot{m}_g = \\sum \\dot{m}_ç \\implies \\dot{m}_1 + \\dot{m}_2 = \\dot{m}_3')}
          ${texBlock('\\sum \\dot{m}_g h_g = \\sum \\dot{m}_ç h_ç \\implies \\dot{m}_1 h_1 + \\dot{m}_2 h_2 = (\\dot{m}_1 + \\dot{m}_2) h_3')}
        </div>
        <ul>
          <li><strong>Sıkıştırılmış sıvı kuralı (Şekil 4-37):</strong> Su gibi sıvılar belirli basınçtaki doyma sıcaklığının altındaysa sıkıştırılmış sıvıdır; entalpisi basınca çok zayıf bağlı olduğu için aynı sıcaklıktaki doymuş sıvı entalpisine eşit alınır (${tex('h \\cong h_{f@T}')}).</li>
          <li><strong>Buhar + Su karışımı:</strong> Santrallerdeki <em>açık besleme suyu ısıtıcılarında</em> buhar doğrudan suya karıştırılır (Problem 4-55, 4-56). Burada faz değişimi olduğu için sabit ${tex('c_p')} kullanılamaz; doğrudan tablo entalpileri (${tex('h_1, h_2, h_3')}) yerine konur!</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Çok Girişli Sürekli Akış',
        steps: [
          {
            label: 'Kütlenin korunumu (4-14)',
            reason: 'Giren akışların kütle debileri toplamı tek çıkış debisine eşittir.',
            formula: '\\dot{m}_1 + \\dot{m}_2 = \\dot{m}_3',
          },
          {
            label: 'Enerjinin korunumu (4-19)',
            reason: 'İki giriş bir çıkış için genel enerji dengesi yazılır ve ihmal edilen terimler atılır.',
            formula: '\\dot{Q} - \\dot{W} = \\dot{m}_3\\theta_3 - (\\dot{m}_1\\theta_1 + \\dot{m}_2\\theta_2)',
            terms: [
              { tex: '\\dot{Q} \\cong 0', status: 'cancelled', why: 'Karışma odası yalıtımlıdır.' },
              { tex: '\\dot{W} = 0', status: 'cancelled', why: 'Mil veya elektrik işi yoktur.' },
              { tex: '\\Delta ke, \\Delta pe \\cong 0', status: 'cancelled', why: 'Kinetik ve potansiyel enerji değişimleri küçüktür.' },
            ],
          },
          {
            label: 'Sabit özgül ısılı sıvılar için ağırlıklı ortalama',
            reason: 'Aynı sıvı için h ≈ c_p T yazıldığında c_p sadeleşir:',
            formula: '\\dot{m}_1 T_1 + \\dot{m}_2 T_2 = (\\dot{m}_1 + \\dot{m}_2) T_3 \\implies T_3 = \\frac{\\dot{m}_1 T_1 + \\dot{m}_2 T_2}{\\dot{m}_1 + \\dot{m}_2}',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-6 Banyo Duşu T-Bağlantısı (s. 178–179)</div>
          <p>
            Duş T-bağlantısında ${tex('60^\\circ\\text{C}')} sıcak su (${tex('h_1 = 251.13\\text{ kJ/kg}')}) ile ${tex('10^\\circ\\text{C}')} soğuk su (${tex('h_2 = 42.01\\text{ kJ/kg}')}) ${tex('150\\text{ kPa}')}'da karıştırılarak ${tex('40^\\circ\\text{C}')} su (${tex('h_3 = 167.57\\text{ kJ/kg}')}) elde edilmek isteniyor:
          </p>
          ${texBlock('y = \\frac{\\dot{m}_1}{\\dot{m}_2} = \\frac{h_3 - h_2}{h_1 - h_3} = \\frac{167.57 - 42.01}{251.13 - 167.57} = 1.5')}
        `,
      ],
      questions: [
        {
          question: '4-51K: Adyabatik bir karışma odasında iki akış karıştırıldığında çıkan akışın sıcaklığı girenlerin ikisinden de düşük olabilir mi?',
          options: [
            'Evet, basınç artarsa düşebilir.',
            'Hayır, enerjinin korunumu gereği çıkan entalpi girenlerin ağırlıklı ortalamasıdır; ikisinin arasında kalır.',
            'Yalnızca gazlarda düşebilir.',
            'Debi oranına bağlı olarak her değer olabilir.',
          ],
          correctIndex: 1,
          explanation: '4-51K: Çevreye ısı kaybı yoksa T₃ mutlaka soğuk giriş ile sıcak giriş sıcaklıkları arasındadır.',
        },
        {
          question: 'Eşit kütle debilerinde 20 °C ve 80 °C su adyabatik karıştırılırsa çıkış sıcaklığı ne olur?',
          options: ['40 °C', '50 °C', '60 °C', '100 °C'],
          correctIndex: 1,
          explanation: 'Eşit debide c_p sabitken ortalama sıcaklık (20 + 80)/2 = 50 °C olur.',
        },
        {
          question: 'Karışma odalarında sıkıştırılmış sıvı haldeki suyun entalpisi pratikte nasıl alınır?',
          options: [
            'Aynı basınçtaki doymuş buhar entalpisi',
            'Aynı sıcaklıktaki doymuş sıvı entalpisi (h ≈ h_f @ T)',
            'R·T çarpımı',
            'Sıfır kabul edilir',
          ],
          correctIndex: 1,
          explanation: 'Şekil 4-37 / s. 179: Sıkıştırılmış sıvı entalpisi basınca çok az bağlıdır, bu nedenle h ≈ h_f @ T alınır.',
        },
        {
          question: '4-52K: Hangi koşullar altında kontrol hacmine giren akışkanların taşıdığı enerji, çıkan akışkanın taşıdığı enerjiye eşit olur?',
          options: [
            'Sürekli akış olup sınırlardan ısı geçişi ve iş yoksa (Q̇ = 0, Ẇ = 0)',
            'Sadece basınç sabitse',
            'Sadece sıcaklıklar eşitse',
            'Yalnızca ideal gazlarda',
          ],
          correctIndex: 0,
          explanation: '4-52K: Sürekli akışta Q̇ − Ẇ = ΣĖ_ç − ΣĖ_g olduğundan Q̇ = 0 ve Ẇ = 0 iken giren enerji çıkan enerjiye eşit olur.',
        },
      ],
      problems: [
        {
          id: 'p-4-54',
          title: 'Problem 4-54 · Sıcak ve Soğuk Su Karışımı (Şekil P4-54)',
          statement: `${tex('0.5\\text{ kg/s}')} debisinde ve ${tex('80^\\circ\\text{C}')} sıcaklıktaki sıcak su ile ${tex('20^\\circ\\text{C}')} sıcaklıktaki soğuk su sürekli akışlı bir karışma odasında karıştırılmaktadır. Çıkan suyun ${tex('42^\\circ\\text{C}')} olması için soğuk su debisi ne olmalıdır? (${tex('P=250\\text{ kPa}')})`,
          tableDataHtml: `Tablo A-4 (${tex('h \\approx h_{f@T}')}): ${tex('h_1 = 334.9, \\; h_2 = 83.96, \\; h_3 = 175.8\\text{ kJ/kg}')} (veya sabit ${tex('c_p = 4.18')}).`,
          parts: [
            { label: 'Soğuk su kütle debisi (ṁ₂)', answer: 0.864, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p>${tex('0.5(334.9 - 175.8) = \\dot{m}_2(175.8 - 83.96) \\implies \\dot{m}_2 = 0.864\\text{ kg/s}')}.</p>
          `,
        },
        {
          id: 'p-4-55',
          title: 'Problem 4-55 · Su ve Kızgın Buhar Karışımı',
          statement: `${tex('300\\text{ kPa}')} basınç ve ${tex('20^\\circ\\text{C}')} sıcaklıktaki su, sürekli akışlı bir karışma odasında ${tex('300\\text{ kPa}')} basınç ve ${tex('300^\\circ\\text{C}')} kızgın buharla ısıtılmaktadır. Soğuk su debisi ${tex('1.8\\text{ kg/s}')}, çıkan akış sıcaklığı ${tex('60^\\circ\\text{C}')} ise kızgın buhar debisi ne olmalıdır?`,
          tableDataHtml: `Tablo A-4/A-6: ${tex('h_{su,20^\\circ\\text{C}} = 83.96')}, ${tex('h_{ç,60^\\circ\\text{C}} = 251.13')}, ${tex('h_{buhar}(300\\text{ kPa}, 300^\\circ\\text{C}) = 3069.3\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Kızgın buhar debisi (ṁ_buhar)', answer: 0.107, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p>${tex('1.8(251.13 - 83.96) = \\dot{m}_b(3069.3 - 251.13) \\implies \\dot{m}_b = 0.107\\text{ kg/s}')}.</p>
          `,
        },
        {
          id: 'p-4-56',
          title: 'Problem 4-56 · Kazan Besleme Suyu Isıtıcısı (Şekil P4-56)',
          statement: `${tex('800\\text{ kPa}')} basınçta çalışan bir besleme suyu ısıtıcısında ${tex('50^\\circ\\text{C}')} sıcaklıktaki besleme suyu (${tex('\\dot{m}_1')}), ${tex('200^\\circ\\text{C}')} ve ${tex('800\\text{ kPa}')} basınçta kızgın su buharıyla (${tex('\\dot{m}_2')}) karıştırılmaktadır. Çıkan akış ${tex('800\\text{ kPa}')}'da doymuş sıvıdır. Kütle debilerinin oranını (${tex('\\dot{m}_1 / \\dot{m}_2')}) hesaplayın.`,
          tableDataHtml: `Tablo A-4 (${tex('50^\\circ\\text{C}')}): ${tex('h_1 \\approx h_f = 209.33\\text{ kJ/kg}')}.<br>Tablo A-6 (${tex('800\\text{ kPa}, 200^\\circ\\text{C}')}): ${tex('h_2 = 2839.3\\text{ kJ/kg}')}.<br>Tablo A-5 (${tex('800\\text{ kPa}')} doymuş sıvı): ${tex('h_3 = h_f = 721.11\\text{ kJ/kg}')}.`,
          parts: [
            { label: 'Debi oranı (ṁ₁ / ṁ₂)', answer: 4.14, unit: '' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{m}_1 h_1 + \\dot{m}_2 h_2 = (\\dot{m}_1 + \\dot{m}_2) h_3 \\implies \\frac{\\dot{m}_1}{\\dot{m}_2} = \\frac{h_2 - h_3}{h_3 - h_1} = \\frac{2839.3 - 721.11}{721.11 - 209.33} = 4.14')}.</p>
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
