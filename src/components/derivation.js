import { tex, texBlock } from './math.js';

/**
 * Adım adım formül türetme bileşeni.
 * İhmal edilen terimler üstü çizili + gerekçe ipucuyla gösterilir.
 */
export function createDerivation({ title = 'Formül nereden geliyor?', steps }) {
  const box = document.createElement('section');
  box.className = 'derivation-box';

  let visibleCount = 1;

  const head = document.createElement('div');
  head.className = 'derivation-head';

  const h = document.createElement('h3');
  h.textContent = title;

  const controls = document.createElement('div');
  controls.className = 'derivation-controls';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-primary';
  nextBtn.textContent = 'Sonraki adım';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'btn';
  allBtn.textContent = 'Tümünü göster';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn';
  resetBtn.textContent = 'Başa dön';

  controls.append(nextBtn, allBtn, resetBtn);
  head.append(h, controls);

  const list = document.createElement('div');
  const noteBar = document.createElement('div');
  noteBar.className = 'quiz-feedback';
  noteBar.hidden = true;

  const stepEls = steps.map((step, idx) => {
    const el = document.createElement('div');
    el.className = 'deriv-step';

    const num = document.createElement('div');
    num.className = 'deriv-step-num';
    num.textContent = `Adım ${idx + 1} / ${steps.length}${step.label ? ' · ' + step.label : ''}`;

    const reason = document.createElement('div');
    reason.className = 'deriv-reason';
    reason.innerHTML = step.reason;

    const eq = document.createElement('div');
    eq.innerHTML = texBlock(step.formula);

    el.append(num, reason, eq);

    if (step.terms && step.terms.length > 0) {
      const pills = document.createElement('div');
      pills.className = 'term-pills';

      for (const term of step.terms) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `term-pill ${term.status === 'cancelled' ? 'is-cancelled' : 'is-kept'}`;
        pill.title = term.why;
        pill.innerHTML = tex(term.tex);
        pill.addEventListener('click', () => {
          noteBar.hidden = false;
          noteBar.textContent = `${term.status === 'cancelled' ? 'İhmal / Sıfır: ' : 'Korunur: '}${term.why}`;
        });
        pills.append(pill);
      }

      el.append(pills);
    }

    list.append(el);
    return el;
  });

  function sync() {
    stepEls.forEach((el, idx) => {
      el.hidden = idx >= visibleCount;
      el.classList.toggle('is-current', idx === visibleCount - 1);
    });
    nextBtn.disabled = visibleCount >= steps.length;
    allBtn.disabled = visibleCount >= steps.length;
    resetBtn.disabled = visibleCount <= 1;
  }

  nextBtn.addEventListener('click', () => {
    if (visibleCount < steps.length) {
      visibleCount += 1;
      sync();
    }
  });

  allBtn.addEventListener('click', () => {
    visibleCount = steps.length;
    sync();
  });

  resetBtn.addEventListener('click', () => {
    visibleCount = 1;
    noteBar.hidden = true;
    sync();
  });

  sync();
  box.append(head, list, noteBar);
  return box;
}
