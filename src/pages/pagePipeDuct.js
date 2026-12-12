import { buildDevicePage } from '../components/pageShell.js';
import { createSlider } from '../components/slider.js';
import { createReadoutGrid } from '../components/readout.js';
import { tex, texBlock } from '../components/math.js';
import { cToK, kToC } from '../physics/constants.js';
import { ductHeating } from '../physics/pipeDuct.js';
import { buildDuctModel } from '../three/models/ductModel.js';

let disposeFn = null;

export const pagePipeDuct = {
  title: '4.3.5 Boru ve Kanallarda Akış',
  render(el) {
    disposeFn = buildDevicePage(el, {
      pageId: 'boru-akisi',
      sectionNum: 'Bölüm 4.3.5',
      title: 'Boru ve Kanallarda Akış',
      lead: 'Elektrikli ısıtıcı, fan, pompa, çevre ısı kaybı ve yükseklik değişiminin bir arada görülebildiği mühendislik akışları.',
      journey: {
        cameraPath: {
          posPoints: [
            [-3.45, 0.16, 0.52],
            [-1.15, 0.12, 0.30],
            [0.25, 0.12, 0.30],
            [2.9, 0.32, 0.98],
            [0, 1.35, 5.4],
          ],
          lookPoints: [
            [-1.2, 0, 0],
            [0, 0, 0],
            [1.4, 0, 0],
            [0.2, 0, 0],
            [0, 0, 0],
          ],
          heroPos: [0, 1.35, 5.4],
          heroTarget: [0, 0, 0],
        },
        beats: [
          {
            short: 'Kanal Girişi',
            kicker: '1 · Sabit Kesitli Kanal Akışı',
            title: 'Hızlar düşük, kesit sabit',
            bodyHtml: `Sabit kesitli havalandırma kanallarında hız değişimi küçüktür (${tex('\\Delta ke \\cong 0')}); buna karşın kablolarla giren elektrik işi ve duvar kayıpları hesaba katılır.`,
            eqHtml: texBlock('\\dot{m} = \\frac{\\dot{V}_1}{v_1}, \\qquad v_1 = \\frac{R T_1}{P_1}'),
          },
          {
            short: 'Isıtıcı Sargısı',
            kicker: '2 · Kontrol Yüzeyini Kesen Kablolar',
            title: 'Elektrik işi negatif girer, ısıtma yapar',
            bodyHtml: `Sınırı kesen elektrik telleri kontrol hacmine iş verdiği için ${tex('\\dot{W}_e < 0')} yazılır; denklemdeki eksi işaretiyle havayı ısıtan pozitif katkıya dönüşür:`,
            eqHtml: texBlock('(-\\dot{Q}_{\\text{kayıp}}) - (-\\dot{W}_e) = \\dot{m}\\,c_p(T_2 - T_1)'),
          },
          {
            short: 'Pompalı Yükselme',
            kicker: '3 · Isınan Çıkış ve Kot Farkı',
            title: 'Boruda yükseklik değişimi varsa Δpe eklenir',
            bodyHtml: `Yüksek bir binaya veya depoya su pompalanırken kot farkı (${tex('g\\Delta z')}) diğer tüm terimlere baskın gelir:`,
            eqHtml: texBlock('\\dot{Q} - \\dot{W} = \\dot{m}\\left[c\\Delta T + v\\Delta P + \\frac{\\Delta V^2}{2000} + \\frac{g\\Delta z}{1000}\\right]'),
          },
        ],
      },
      summaryHtml: `
        <aside class="margin-note">
          <strong>Not:</strong> Boru çok uzunsa yalıtılmamış yüzeyden çevreye olan ısı geçişi (${tex('\\dot{Q} \\neq 0')}) büyük değerlere ulaşabilir (Şekil 4-42).
        </aside>
        <p>
          Boru ve kanal akışlarında sabit kesit boyunca hızlar genelde düşüktür (${tex('\\Delta ke \\cong 0')}). Ancak kanal içinde elektrik ısıtma telleri veya fan/pompa bulunuyorsa iş terimi korunur (${tex('\\dot{W} \\neq 0')}); ayrıca sıvı yüksek bir yere basılıyorsa potansiyel enerji terimi (${tex('\\Delta pe = g\\Delta z')}) baskın hale gelir.
        </p>
        ${texBlock('\\dot{Q} - \\dot{W}_e - \\dot{W}_{\\text{mil}} = \\dot{m}\\left[c_p(T_2 - T_1) + v(P_2 - P_1) + g(z_2 - z_1)\\right]')}
      `,
      figureCaption: '<strong>Şekil 4.3-7</strong> İki ucu açık hava kanalı ve kontrol yüzeyinden geçen Ẇ_e elektrik rezistans sargısı.',
      setupLab(stage, panel) {
        const model = buildDuctModel(stage);
        panel.innerHTML = `<p class="panel-heading">Elektrikli Hava Isıtma Kanalı</p>`;

        const state = { mdot: 3.0, T1C: 17, We: 15, Qloss: 0.2 };

        const sMdot = createSlider({
          id: 'dc-m',
          label: 'Hava debisi (ṁ)',
          min: 0.5,
          max: 8.0,
          step: 0.1,
          value: state.mdot,
          unit: 'kg/s',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.mdot = v;
            update();
          },
        });
        const sT1 = createSlider({
          id: 'dc-t1',
          label: 'Giriş sıcaklığı (T₁)',
          min: 0,
          max: 35,
          step: 1,
          value: state.T1C,
          unit: '°C',
          onInput: (v) => {
            state.T1C = v;
            update();
          },
        });
        const sWe = createSlider({
          id: 'dc-we',
          label: 'Elektrik gücü (|Ẇ_e|)',
          min: 0,
          max: 35,
          step: 0.5,
          value: state.We,
          unit: 'kW',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.We = v;
            update();
          },
        });
        const sQl = createSlider({
          id: 'dc-ql',
          label: 'Çevreye ısı kaybı (|Q̇_kayıp|)',
          min: 0,
          max: 5,
          step: 0.1,
          value: state.Qloss,
          unit: 'kW',
          format: (x) => x.toFixed(1),
          onInput: (v) => {
            state.Qloss = v;
            update();
          },
        });

        const readouts = createReadoutGrid([
          { key: 't2', label: 'Çıkış sıcaklığı (T₂)', unit: '°C', tone: 'hot' },
          { key: 'dt', label: 'Sıcaklık artışı (ΔT)', unit: '°C' },
          { key: 'qnet', label: 'Havaya net aktarım', unit: 'kW', tone: 'cold' },
        ]);

        panel.append(sMdot.el, sT1.el, sWe.el, sQl.el, readouts.el);

        function update() {
          const T1 = cToK(state.T1C);
          const res = ductHeating(state.mdot, T1, state.We, state.Qloss);
          readouts.update({ t2: kToC(res.T2).toFixed(1), dt: (res.T2 - T1).toFixed(1), qnet: res.Q_net_kW.toFixed(2) });
          model.setParams({ T1, T2: res.T2, We_kW: state.We, mdot: state.mdot });
        }
        update();
        return model;
      },
      lessonHtml: `
        <h2>Konu Anlatımı ve Boru/Kanal Enerji Denklemleri</h2>
        <p>
          Boru ve kanal problemlerinde tüm enerji biçimleri birden karşımıza çıkabilir; hangi terimin kalacağı probleme göre belirlenir:
        </p>
        <div class="equation-card">
          <div class="equation-card-title">Gaz Kanalı ve Sıkıştırılamaz Sıvı Borusu Denklemleri</div>
          ${texBlock('\\text{Gaz kanalı: } \\dot{Q} - \\dot{W}_e - \\dot{W}_{\\text{fan}} = \\dot{m}\\,c_p(T_2 - T_1)')}
          ${texBlock('\\text{Sıvı borusu (s. 184): } \\dot{Q} - \\dot{W} = \\dot{m}\\left[c(T_2 - T_1) + v(P_2 - P_1) + \\frac{V_2^2 - V_1^2}{2000} + \\frac{g(z_2 - z_1)}{1000}\\right]')}
        </div>
        <ul>
          <li><strong>Elektrik ve fan işi işareti:</strong> Kontrol yüzeyinden elektrik kabloları geçiyorsa verilen elektrik gücü ${tex('\\dot{W}_e < 0')} yazılır; denklemdeki ${tex('-\\dot{W}_e')} ile pozitif ısınma katkısına dönüşür!</li>
          <li><strong>Yüksekliğe su basma:</strong> ${tex('P_1 = P_2 = P_{\\text{atm}}')} ve ${tex('T_1 = T_2')} ise pompa gücü doğrudan ${tex('|\\dot{W}| = \\dot{m}(\\Delta ke + g\\Delta z)')} olur ve burada ${tex('g\\Delta z')} baskındır.</li>
        </ul>
      `,
      derivation: {
        title: 'Formül nereden geliyor? Örnek 4-8 ve Kuyu Pompası (Örnek 4-9)',
        steps: [
          {
            label: 'Kanal ısıtıcı enerji dengesi',
            reason: 'Kontrol yüzeyinden elektrik telleri geçtiği için Ẇ = −Ẇ_e yazılır; çevre ısı kaybı ise Q̇ = −Q̇_kayıp olarak girer.',
            formula: '\\dot{Q} - \\dot{W} = (-\\dot{Q}_{\\text{kayıp}}) - (-\\dot{W}_e) = \\dot{m}\\,c_p(T_2 - T_1)',
            terms: [
              { tex: '\\dot{Q} \\neq 0', status: 'kept', why: 'Kanaldan çevreye ısı kaybı veya ortama ısı kazancı olabilir.' },
              { tex: '\\dot{W}_e \\neq 0', status: 'kept', why: 'Isıtma teli sınırı kesen elektrik işi yapar.' },
              { tex: '\\Delta ke \\cong 0', status: 'cancelled', why: 'Sabit kesitli kanalda hız değişimi küçüktür.' },
            ],
          },
          {
            label: 'Sıvı yükseltme borusu (s. 184)',
            reason: '65 m yüksekliğe 15 kg/s su basan kuyu pompasında sıcaklık ve basınç sabit (P₁=P₂=P_atm), potansiyel enerji baskındır:',
            formula: '\\dot{W} = -\\dot{m}\\left[\\frac{V_2^2 - V_1^2}{2000} + \\frac{g(z_2 - z_1)}{1000}\\right] = -15\\left(-0.0014 + 0.6375\\right) = -9.54\\text{ kW}',
          },
        ],
      },
      bookExamples: [
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-8 Elektrikli Isıtma Kanalı (s. 183)</div>
          <p>
            ${tex('15\\text{ kW}')} elektrikli kanal ısıtıcısına ${tex('150\\text{ m}^3/\\text{dk}')} debiyle (${tex('100\\text{ kPa}, 17^\\circ\\text{C}')}) hava girmekte ve çevreye ${tex('200\\text{ W}')} ısı kaybı olmaktadır.
          </p>
          ${texBlock('v_1 = \\frac{0.287 \\times 290}{100} = 0.832\\text{ m}^3/\\text{kg} \\implies \\dot{m} = \\frac{150/60}{0.832} = 3.0\\text{ kg/s}')}
          ${texBlock('-0.2 - (-15) = 3.0 \\times 1.005(T_2 - 17) \\implies T_2 = 21.9^\\circ\\text{C}')}
        `,
        `
          <div class="book-example-tag">Kitaptan Örnek · Örnek 4-9 Kuyudan Su Pompalama (s. 183–185)</div>
          <p>
            ${tex('60\\text{ m}')} derinlikten yerden ${tex('5\\text{ m}')} yüksekliğe (${tex('\\Delta z = 65\\text{ m}')}) ${tex('15\\text{ L/s}')} (${tex('\\dot{m} = 15\\text{ kg/s}')}) su basılmaktadır. Giriş çapı ${tex('10\\text{ cm}')} (${tex('V_1 = 1.9\\text{ m/s}')}), çıkış çapı ${tex('15\\text{ cm}')} (${tex('V_2 = 0.85\\text{ m/s}')}) alınır.
          </p>
          ${texBlock('\\dot{W} = -15\\left[\\frac{0.85^2 - 1.9^2}{2000} + \\frac{9.807 \\times 65}{1000}\\right] = -15(-0.00144 + 0.63746) = -9.54\\text{ kW}')}
        `,
      ],
      questions: [
        {
          question: 'Kontrol hacmi içindeki 15 kW elektrikli ısıtıcı enerji denkleminde nasıl işaretlenir?',
          options: [
            'Q̇ = +15 kW',
            'Ẇ_e = −15 kW (çünkü elektrik işi kontrol hacmine giren iştir)',
            'Ẇ_e = +15 kW',
            'Δpe = 15 kW',
          ],
          correctIndex: 1,
          explanation: 'Örnek 4-8: Elektrik işi sisteme verildiği için Ẇ_e = −15 kW yazılır ve Q̇ − Ẇ içinde (+15 kW) olarak ısıtmaya dönüşür.',
        },
        {
          question: '−20 ile 70 °C arasındaki hava için Δh = c_p ΔT (c_p = 1.005 kJ/kg·°C) kabulü ne kadar hata yapar?',
          options: ['%10 civarı', '%0.5\'ten az', '%5 civarı', 'Hata yapmaz'],
          correctIndex: 1,
          explanation: 'Şekil 4-45 (s. 183): −20 ile 70 °C aralığında c_p = 1.005 alınması %0.5\'ten az hata verir.',
        },
        {
          question: 'Bir kuyu pompasında suyun 65 m yukarı basılması sırasında hangi enerji terimi baskındır?',
          options: ['Kinetik enerji', 'Potansiyel enerji (gΔz)', 'Akış işi', 'İç enerji'],
          correctIndex: 1,
          explanation: 'Örnek 4-9: 65 m kot farkı 0.637 kJ/kg iken hız değişimi yalnızca −0.0014 kJ/kg\'dır.',
        },
        {
          question: 'Bir sıvı pompalanırken sürtünme kayıpları hesaba katılırsa gereken pompa gücü nasıl değişir?',
          options: ['Azalır', 'Artar', 'Değişmez', 'Sıfır olur'],
          correctIndex: 1,
          explanation: 'Sayfa 185: Gerçek uygulamada boru sürtünme kayıplarını yenmek için daha büyük bir pompa gerekir.',
        },
        {
          question: 'Sabit çaplı, adyabatik ve iş etkileşimi olmayan bir su borusunda iki kesit arasında basınç düşüyorsa, bu basınç düşüşü su sıcaklığını nasıl etkiler?',
          options: [
            'Sürtünmeden dolayı iç enerji ve sıcaklık hafif artar (Δu = −vΔP > 0)',
            'Sıcaklık büyük ölçüde düşer',
            'Basınç hiç düşmez',
            'Kütle debisi azalır',
          ],
          correctIndex: 0,
          explanation: 'q = w = Δke = Δpe = 0 ise cΔT + vΔP = 0; sürtünme nedeniyle basınç düşerken (ΔP < 0) su sıcaklığı çok hafif yükselir (Problem 4-72).',
        },
      ],
      problems: [
        {
          id: 'p-4-65',
          title: 'Problem 4-65 · Fanlı ve Elektrikli Kanal Isıtıcısı',
          statement: `Bir evin ısıtma sistemi, kanal içindeki elektrikli ısıtıcı ve ${tex('300\\text{ W}')} gücünde bir fandan oluşmaktadır. Hava kanaldan ${tex('0.6\\text{ kg/s}')} debiyle geçerken sıcaklığı ${tex('5^\\circ\\text{C}')} artmakta, kanaldan çevreye ${tex('400\\text{ W}')} ısı kaybı olmaktadır. Elektrikli ısıtıcının gücünü hesaplayın.`,
          parts: [
            { label: 'Elektrikli ısıtıcı gücü (|Ẇ_e|)', answer: 3.12, unit: 'kW' },
          ],
          solutionHtml: `
            <p>${tex('\\dot{Q} = -0.40\\text{ kW}')} ve sisteme giren toplam güç ${tex('\\dot{W} = \\dot{W}_{\\text{fan}} + \\dot{W}_e = -0.30 - |\\dot{W}_e|')}. Enerji dengesi: ${tex('-0.40 - (-0.30 - |\\dot{W}_e|) = 0.6 \\times 1.005 \\times 5 = 3.015\\text{ kW}')}. Buradan ${tex('|\\dot{W}_e| = 3.115 \\approx 3.12\\text{ kW}')}.</p>
          `,
        },
        {
          id: 'p-4-66',
          title: 'Problem 4-66 · Saç Kurutma Makinesi (Şekil P4-66)',
          statement: `${tex('1200\\text{ W}')} gücündeki bir saç kurutucusuna hava ${tex('100\\text{ kPa}, 22^\\circ\\text{C}')}'de girip ${tex('47^\\circ\\text{C}')}'de çıkmaktadır. Çıkış kesit alanı ${tex('60\\text{ cm}^2')}'dir. Fan gücünü ve ısı kaybını ihmal ederek (a) giriş hacimsel debisini ve (b) çıkış hızını bulun.`,
          parts: [
            { label: '(a) Giriş hacimsel debisi (V̇₁)', answer: 0.0404, unit: 'm³/s' },
            { label: '(b) Çıkış hızı (V₂)', answer: 7.31, unit: 'm/s' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('\\dot{m} = 1.20 / [1.005(47 - 22)] = 0.04776\\text{ kg/s}')}. ${tex('v_1 = 0.287 \\times 295.15 / 100 = 0.8471\\text{ m}^3/\\text{kg} \\implies \\dot{V}_1 = 0.04776 \\times 0.8471 = 0.04046 \\approx 0.0404\\text{ m}^3/\\text{s}')}. <em>(Not: Kitapta birim dizgi hatasıyla m³/kg yazılmıştır, doğrusu m³/s'dir.)</em></p>
            <p><strong>(b)</strong> ${tex('v_2 = 0.287 \\times 320.15 / 100 = 0.9188\\text{ m}^3/\\text{kg} \\implies V_2 = 0.04776 \\times 0.9188 / 0.0060 = 7.31\\text{ m/s}')}.</p>
          `,
        },
        {
          id: 'p-4-68',
          title: 'Problem 4-68 · İklimlendirme Kanalı',
          statement: `Hava ${tex('105\\text{ kPa}')}, ${tex('12^\\circ\\text{C}')} halinde ${tex('20\\text{ cm}')} çaplı kanala ${tex('12\\text{ m}^3/\\text{dakika}')} hacimsel debiyle girmektedir. Çevre ortamdan kanala ${tex('2\\text{ kJ/s}')} ısı geçişi olmaktadır.`,
          parts: [
            { label: '(a) Giriş hava hızı (V₁)', answer: 6.37, unit: 'm/s' },
            { label: '(b) Çıkış sıcaklığı (T₂)', answer: 19.74, unit: '°C' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('A = \\pi(0.20)^2/4 = 0.03142\\text{ m}^2')}, ${tex('\\dot{V} = 12/60 = 0.20\\text{ m}^3/\\text{s}')}. ${tex('V_1 = 0.20 / 0.03142 = 6.37\\text{ m/s}')}.</p>
            <p><strong>(b)</strong> ${tex('v_1 = 0.287 \\times 285.15 / 105 = 0.7794\\text{ m}^3/\\text{kg}')}, ${tex('\\dot{m} = 0.20 / 0.7794 = 0.2566\\text{ kg/s}')}. ${tex('2 = 0.2566 \\times 1.005(T_2 - 12) \\implies T_2 = 19.74^\\circ\\text{C}')}.</p>
          `,
        },
        {
          id: 'p-4-71',
          title: 'Problem 4-71 · Isı Kayıplı Buhar Borusu',
          statement: `Giriş çapı ${tex('D_1 = 12\\text{ cm}')} yatay boruya su buharı ${tex('1\\text{ MPa}, 250^\\circ\\text{C}')} ve ${tex('2\\text{ m/s}')} hızla girmektedir. Çapın ${tex('D_2 = 10\\text{ cm}')} olduğu çıkışta basınç ${tex('800\\text{ kPa}')} ve sıcaklık ${tex('200^\\circ\\text{C}')}'dir.`,
          tableDataHtml: `Tablo A-6: Giriş (${tex('1\\text{ MPa}, 250^\\circ\\text{C}')}): ${tex('v_1 = 0.2327\\text{ m}^3/\\text{kg}, h_1 = 2942.6\\text{ kJ/kg}')}.<br>Çıkış (${tex('800\\text{ kPa}, 200^\\circ\\text{C}')}): ${tex('v_2 = 0.2608\\text{ m}^3/\\text{kg}, h_2 = 2839.3\\text{ kJ/kg}')}.`,
          parts: [
            { label: '(a) Kütle debisi (ṁ)', answer: 0.0972, unit: 'kg/s' },
            { label: '(b) Birim zamanda ısı geçişi (Q̇)', answer: -10.04, unit: 'kJ/s' },
          ],
          solutionHtml: `
            <p><strong>(a)</strong> ${tex('A_1 = \\pi(0.12)^2/4 = 0.01131\\text{ m}^2 \\implies \\dot{m} = 2 \\times 0.01131 / 0.2327 = 0.0972\\text{ kg/s}')}.</p>
            <p><strong>(b)</strong> ${tex('V_2 = 0.0972 \\times 0.2608 / [\\pi(0.10)^2/4] = 3.23\\text{ m/s}')} (${tex('\\Delta ke \\approx 0')}). ${tex('\\dot{Q} = 0.0972(2839.3 - 2942.6) = -10.04\\text{ kJ/s}')}.</p>
          `,
        },
        {
          id: 'p-4-72',
          title: 'Problem 4-72 · Gölden Su Çeken Pompa (Sürtünme Sıcaklık Artışı)',
          statement: `${tex('5\\text{ kW}')} gücünde bir pompa, göl yüzeyinin ${tex('2\\text{ m}')} altından çektiği suyu göl yüzeyinden ${tex('25\\text{ m}')} yüksekliğe basmaktadır. Sürtünmeden dolayı suyun sıcaklığı ${tex('0.05^\\circ\\text{C}')} yükseldiğine göre (${tex('c = 4.18\\text{ kJ/kg}\\cdot\\text{K}')}) suyun kütle debisini bulun.`,
          parts: [
            { label: 'Su kütle debisi (ṁ)', answer: 11.0, unit: 'kg/s' },
          ],
          solutionHtml: `
            <p>Referans yüzeyi göl yüzeyi (${tex('z_1 = 0, P_1 = P_{\\text{atm}}')}, çıkış ${tex('z_2 = 25\\text{ m}, P_2 = P_{\\text{atm}}')}) seçilirse: ${tex('5 = \\dot{m}[4.18(0.05) + 9.807 \\times 25 / 1000] = \\dot{m}(0.209 + 0.2452) \\implies \\dot{m} = 11.0\\text{ kg/s}')}.</p>
          `,
        },
        {
          id: 'p-4-73',
          title: 'Problem 4-73 · Kuyu Pompası (Şekil P4-73)',
          statement: `Bir kuyuda suyun yüzeyi zeminden ${tex('20\\text{ m}')} aşağıdadır. Sürekli akışla zeminden ${tex('30\\text{ m}')} yüksekliğe ${tex('1.5\\text{ m}^3/\\text{dakika}')} debiyle su basılacaktır. Sürtünme, ısı ve kinetik enerji değişimlerini ihmal ederek pompa gücünü hesaplayın.`,
          parts: [
            { label: 'Gereken pompa gücü (|Ẇ|)', answer: 12.3, unit: 'kW' },
          ],
          solutionHtml: `
            <p>${tex('\\Delta z = 20 + 30 = 50\\text{ m}')}, ${tex('\\dot{m} = 1000 \\times (1.5 / 60) = 25\\text{ kg/s}')}. ${tex('|\\dot{W}| = 25 \\times 9.807 \\times 50 / 1000 = 12.26 \\approx 12.3\\text{ kW}')}.</p>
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
