import { markPageDone } from '../progress.js';

/**
 * Sayfa sonu çoktan seçmeli kavram soruları.
 */
export function createQuiz({ pageId, questions }) {
  const section = document.createElement('section');
  section.className = 'quiz-section';

  const heading = document.createElement('h2');
  heading.textContent = 'Kavram Soruları';
  section.append(heading);

  const answeredCorrect = new Set();

  questions.forEach((q, qIdx) => {
    const card = document.createElement('div');
    card.className = 'quiz-card';

    const prompt = document.createElement('div');
    prompt.className = 'quiz-q';
    prompt.innerHTML = `${qIdx + 1}. ${q.question}`;

    const opts = document.createElement('div');
    opts.className = 'quiz-options';

    const feedback = document.createElement('div');
    feedback.className = 'quiz-feedback';
    feedback.hidden = true;

    const buttons = q.options.map((optText, oIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      btn.innerHTML = optText;

      btn.addEventListener('click', () => {
        const isCorrect = oIdx === q.correctIndex;
        buttons.forEach((b, idx) => {
          b.disabled = true;
          if (idx === q.correctIndex) b.classList.add('is-correct');
          else if (idx === oIdx && !isCorrect) b.classList.add('is-wrong');
        });

        feedback.hidden = false;
        feedback.textContent = `${isCorrect ? 'Doğru. ' : 'Yanlış. '}${q.explanation}`;

        answeredCorrect.add(qIdx);
        if (answeredCorrect.size === questions.length) {
          markPageDone(pageId);
        }
      });

      opts.append(btn);
      return btn;
    });

    card.append(prompt, opts, feedback);
    section.append(card);
  });

  return section;
}
