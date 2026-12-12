import { createStage } from '../three/stage.js';
import { createDerivation } from './derivation.js';
import { createQuiz } from './quiz.js';
import { createProblem } from './problem.js';

/**
 * Her içerik sayfası için ortak tam ekran scrollytelling + editöryel şablon:
 * 1. Tam ekran yapışkan 3B yolculuk (Giriş -> Cihaz İçi -> Çıkış -> Canlı Laboratuvar)
 * 2. Kısa özet, konu anlatımı ve enerji denklemleri
 * 3. Adım adım türetme + kitaptan çözümlü örnekler
 * 4. Kavram soruları + sayısal kitap problemleri
 */
export function buildDevicePage(container, config) {
  const disposers = [];
  let stage = null;
  let controlsPanel = null;
  let modelHandle = null;

  if (config.journey) {
    const { cameraPath, beats } = config.journey;

    const theater = document.createElement('section');
    theater.className = 'story-theater';

    const sticky = document.createElement('div');
    sticky.className = 'story-sticky-stage';

    const canvasHost = document.createElement('div');
    canvasHost.className = 'story-canvas-host';

    const hudTop = document.createElement('div');
    hudTop.className = 'story-hud-top';

    const titleBox = document.createElement('div');
    titleBox.className = 'story-title-box';
    titleBox.innerHTML = `
      <span class="section-badge">${config.sectionNum}</span>
      <h1>${config.title}</h1>
      <p class="page-lead">${config.lead}</p>
      <div class="story-step-rail" role="navigation" aria-label="3B akış adımları"></div>
    `;

    const rail = titleBox.querySelector('.story-step-rail');
    const hudRight = document.createElement('div');
    hudRight.className = 'story-hud-right';
    hudRight.innerHTML = `
      <div class="story-hud-actions">
        <button type="button" class="story-hud-btn" id="btn-pause-anim">Duraklat</button>
        <button type="button" class="story-hud-btn" id="btn-cam-mode">Serbest Kamera</button>
      </div>
      <div class="story-hud-legend">
        <span><span class="legend-dot" style="background: var(--cold)"></span>Soğuk / Düşük T</span>
        <span><span class="legend-dot" style="background: var(--hot)"></span>Sıcak / Yüksek T</span>
      </div>
    `;

    hudTop.append(titleBox, hudRight);

    const hudBottom = document.createElement('div');
    hudBottom.className = 'story-hud-bottom';
    hudBottom.innerHTML = `
      <div class="story-scroll-cue" id="story-scroll-cue">Aşağı kaydırarak akışkanla içeri gir ↓</div>
      <div id="story-orbit-hint" hidden>Sürükle: döndür · Tekerlek: yakınlaş</div>
    `;

    sticky.append(canvasHost, hudTop, hudBottom);

    const track = document.createElement('div');
    track.className = 'story-track';

    const beatEls = beats.map((b, idx) => {
      const beatEl = document.createElement('div');
      beatEl.className = `story-beat ${idx % 2 === 0 ? 'is-left' : 'is-right'}`;
      beatEl.innerHTML = `
        <article class="story-card">
          <div class="story-card-kicker">${b.kicker || `Adım ${idx + 1}`}</div>
          <h2>${b.title}</h2>
          <p>${b.bodyHtml}</p>
          ${b.eqHtml ? `<div class="story-eq">${b.eqHtml}</div>` : ''}
        </article>
      `;
      track.append(beatEl);
      return beatEl;
    });

    // 4. Durak: Canlı simülatör ve serbest kamera
    const labBeat = document.createElement('div');
    labBeat.className = 'story-beat is-right is-lab';
    const labCard = document.createElement('div');
    labCard.className = 'story-lab-card';
    controlsPanel = document.createElement('div');
    controlsPanel.className = 'controls-panel';
    labCard.append(controlsPanel);
    if (config.figureCaption) {
      const cap = document.createElement('div');
      cap.className = 'figure-caption';
      cap.innerHTML = config.figureCaption;
      labCard.append(cap);
    }
    labBeat.append(labCard);
    track.append(labBeat);

    const allBeatEls = [...beatEls, labBeat];
    const stepLabels = [...beats.map((b, i) => b.short || `Adım ${i + 1}`), 'Laboratuvar'];
    const pillEls = stepLabels.map((lbl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `story-step-pill${idx === 0 ? ' is-active' : ''}`;
      btn.textContent = `${idx + 1} · ${lbl}`;
      btn.addEventListener('click', () => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        allBeatEls[idx].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      });
      rail.append(btn);
      return btn;
    });

    theater.append(sticky, track);
    container.append(theater);

    stage = createStage(canvasHost, config.stageOptions);
    if (cameraPath) {
      stage.setCameraPath(cameraPath);
    }
    modelHandle = config.setupLab(stage, controlsPanel);

    const pauseBtn = hudRight.querySelector('#btn-pause-anim');
    const camBtn = hudRight.querySelector('#btn-cam-mode');
    const scrollCue = hudBottom.querySelector('#story-scroll-cue');
    const orbitHint = hudBottom.querySelector('#story-orbit-hint');

    let userPinnedFreeOrbit = false;

    function syncHudState(activeIdx, p) {
      pillEls.forEach((pEl, i) => pEl.classList.toggle('is-active', i === activeIdx));
      const freeNow = stage.isFreeOrbit();
      camBtn.classList.toggle('is-active', freeNow);
      camBtn.textContent = freeNow ? 'Yolculuk Modu' : 'Serbest Kamera';
      orbitHint.hidden = !freeNow;
      scrollCue.hidden = freeNow || p > 0.72;
    }

    pauseBtn.addEventListener('click', () => {
      const next = !stage.isPaused();
      stage.setPaused(next);
      pauseBtn.textContent = next ? 'Oynat' : 'Duraklat';
    });

    camBtn.addEventListener('click', () => {
      userPinnedFreeOrbit = !stage.isFreeOrbit();
      stage.setFreeOrbit(userPinnedFreeOrbit, userPinnedFreeOrbit);
      syncHudState(pillEls.findIndex((x) => x.classList.contains('is-active')), 0);
    });

    const onScroll = () => {
      const rect = theater.getBoundingClientRect();
      const totalTravel = Math.max(1, theater.offsetHeight - window.innerHeight);
      const rawP = -rect.top / totalTravel;
      const p = Math.min(1, Math.max(0, rawP));
      stage.setScrollProgress(p);

      // En yakın durak belirle
      const midY = window.innerHeight * 0.5;
      let activeIdx = 0;
      let bestDist = Infinity;
      allBeatEls.forEach((el, idx) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height * 0.5 - midY);
        if (d < bestDist) {
          bestDist = d;
          activeIdx = idx;
        }
      });

      const inLabBeat = activeIdx === allBeatEls.length - 1;
      if (!userPinnedFreeOrbit) {
        stage.setFreeOrbit(inLabBeat, false);
      }
      syncHudState(activeIdx, p);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    disposers.push(() => {
      window.removeEventListener('scroll', onScroll);
      modelHandle?.dispose?.();
      stage.dispose();
    });
  }

  // Tiyatro altındaki editöryel ders + türetme + örnekler + sorular alanı
  const bodyWrap = document.createElement('div');
  bodyWrap.className = 'page-content-body';

  if (!config.journey) {
    const header = document.createElement('header');
    header.className = 'page-header';
    header.innerHTML = `
      <span class="section-badge">${config.sectionNum}</span>
      <h1>${config.title}</h1>
      <p class="page-lead">${config.lead}</p>
    `;
    bodyWrap.append(header);
  }

  const summaryWrap = document.createElement('section');
  summaryWrap.className = 'editorial-flow has-gutter';
  summaryWrap.innerHTML = config.summaryHtml;
  bodyWrap.append(summaryWrap);

  if (!config.journey) {
    const lab = document.createElement('section');
    lab.className = 'lab-block';
    const grid = document.createElement('div');
    grid.className = 'lab-grid';
    const stageWrap = document.createElement('div');
    stageWrap.className = 'stage-wrap';
    controlsPanel = document.createElement('div');
    controlsPanel.className = 'controls-panel';
    grid.append(stageWrap, controlsPanel);
    lab.append(grid);
    bodyWrap.append(lab);
    stage = createStage(stageWrap, config.stageOptions);
    modelHandle = config.setupLab(stage, controlsPanel);
    disposers.push(() => {
      modelHandle?.dispose?.();
      stage.dispose();
    });
  }

  if (config.lessonHtml) {
    const lesson = document.createElement('section');
    lesson.className = 'editorial-flow has-gutter lesson-block';
    lesson.innerHTML = config.lessonHtml;
    bodyWrap.append(lesson);
  }

  if (config.extraSectionHtml) {
    const extra = document.createElement('section');
    extra.className = 'editorial-flow has-gutter';
    extra.innerHTML = config.extraSectionHtml;
    bodyWrap.append(extra);
    if (config.onExtraMount) {
      const cleanup = config.onExtraMount(extra);
      if (cleanup) disposers.push(cleanup);
    }
  }

  if (config.derivation) {
    bodyWrap.append(createDerivation(config.derivation));
  }

  const examples = config.bookExamples || (config.bookExampleHtml ? [config.bookExampleHtml] : []);
  if (examples.length > 0) {
    const exSection = document.createElement('section');
    exSection.className = 'examples-section';
    if (examples.length > 1) {
      const h = document.createElement('h2');
      h.textContent = 'Kitaptan Çözümlü Örnekler';
      exSection.append(h);
    }
    for (const html of examples) {
      const ex = document.createElement('aside');
      ex.className = 'book-example';
      ex.innerHTML = html;
      exSection.append(ex);
    }
    bodyWrap.append(exSection);
  }

  if (config.questions && config.questions.length > 0) {
    bodyWrap.append(createQuiz({ pageId: config.pageId, questions: config.questions }));
  }

  if (config.problems && config.problems.length > 0) {
    const probSec = document.createElement('section');
    probSec.className = 'problems-section';
    const h = document.createElement('h2');
    h.textContent = 'Kitaptan Sayısal Problemler';
    probSec.append(h);
    for (const prob of config.problems) {
      probSec.append(createProblem(prob));
    }
    bodyWrap.append(probSec);
  }

  container.append(bodyWrap);

  return () => {
    disposers.forEach((fn) => fn());
  };
}
