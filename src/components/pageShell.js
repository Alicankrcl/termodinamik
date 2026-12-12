import { createStage } from '../three/stage.js';
import { createDerivation } from './derivation.js';
import { createQuiz } from './quiz.js';
import { createProblem } from './problem.js';

/**
 * Her içerik sayfası için ortak editöryel şablon:
 * 1. Başlık ve kısa özet (+ yan notlar)
 * 2. 3B model + kaydırıcılar + canlı sonuçlar
 * 3. Konu anlatımı ve enerji denklemleri (lessonHtml)
 * 4. Adım adım türetme + kitaptan çözümlü örnekler
 * 5. Kavram soruları + sayısal kitap problemleri
 */
export function buildDevicePage(container, config) {
  const disposers = [];

  const header = document.createElement('header');
  header.className = 'page-header';
  header.innerHTML = `
    <span class="section-badge">${config.sectionNum}</span>
    <h1>${config.title}</h1>
    <p class="page-lead">${config.lead}</p>
  `;
  container.append(header);

  const summaryWrap = document.createElement('section');
  summaryWrap.className = 'editorial-flow has-gutter';
  summaryWrap.innerHTML = config.summaryHtml;
  container.append(summaryWrap);

  // 3B Laboratuvar Bloğu
  const lab = document.createElement('section');
  lab.className = 'lab-block';

  const grid = document.createElement('div');
  grid.className = 'lab-grid';

  const stageWrap = document.createElement('div');
  stageWrap.className = 'stage-wrap';
  stageWrap.innerHTML = `
    <div class="stage-legend">
      <span><span class="legend-dot" style="background: var(--cold)"></span>Soğuk / Düşük T</span>
      <span><span class="legend-dot" style="background: var(--hot)"></span>Sıcak / Yüksek T</span>
    </div>
    <div class="stage-hint">Sürükle: döndür · Tekerlek: yakınlaş</div>
  `;

  const controlsPanel = document.createElement('div');
  controlsPanel.className = 'controls-panel';

  grid.append(stageWrap, controlsPanel);
  lab.append(grid);

  if (config.figureCaption) {
    const cap = document.createElement('div');
    cap.className = 'figure-caption';
    cap.innerHTML = config.figureCaption;
    lab.append(cap);
  }

  container.append(lab);

  const stage = createStage(stageWrap, config.stageOptions);
  const modelHandle = config.setupLab(stage, controlsPanel);
  disposers.push(() => {
    modelHandle?.dispose?.();
    stage.dispose();
  });

  if (config.lessonHtml) {
    const lesson = document.createElement('section');
    lesson.className = 'editorial-flow has-gutter lesson-block';
    lesson.innerHTML = config.lessonHtml;
    container.append(lesson);
  }

  if (config.extraSectionHtml) {
    const extra = document.createElement('section');
    extra.className = 'editorial-flow has-gutter';
    extra.innerHTML = config.extraSectionHtml;
    container.append(extra);
    if (config.onExtraMount) {
      const cleanup = config.onExtraMount(extra);
      if (cleanup) disposers.push(cleanup);
    }
  }

  if (config.derivation) {
    container.append(createDerivation(config.derivation));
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
    container.append(exSection);
  }

  if (config.questions && config.questions.length > 0) {
    container.append(createQuiz({ pageId: config.pageId, questions: config.questions }));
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
    container.append(probSec);
  }

  return () => {
    disposers.forEach((fn) => fn());
  };
}
