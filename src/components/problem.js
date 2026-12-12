/**
 * Kitap sayısal problemi bileşeni.
 * ±%2 toleransla yanıt kontrolü, açılır tablo verisi ve adım adım çözüm sunar.
 */
export function createProblem({ id, title, statement, tableDataHtml, parts, solutionHtml }) {
  const card = document.createElement('article');
  card.className = 'problem-card';

  const h = document.createElement('h3');
  h.textContent = title;

  const p = document.createElement('p');
  p.innerHTML = statement;

  card.append(h, p);

  if (tableDataHtml) {
    const tableBox = document.createElement('details');
    tableBox.className = 'table-hint';
    tableBox.innerHTML = `<summary>Gerekli tablo verileri (kitaba bakmadan çözmek için)</summary><div class="table-hint-body">${tableDataHtml}</div>`;
    card.append(tableBox);
  }

  const partsBox = document.createElement('div');
  partsBox.className = 'problem-parts';

  const rows = parts.map((part, idx) => {
    const row = document.createElement('div');
    row.className = 'problem-part-row';

    const lbl = document.createElement('label');
    lbl.className = 'problem-part-label';
    const inputId = `${id}-part-${idx}`;
    lbl.htmlFor = inputId;
    lbl.textContent = part.label;

    const input = document.createElement('input');
    input.type = 'number';
    input.step = 'any';
    input.id = inputId;
    input.className = 'problem-input';
    input.placeholder = 'Değer';

    const unit = document.createElement('span');
    unit.className = 'problem-unit';
    unit.textContent = part.unit;

    const status = document.createElement('span');
    status.className = 'problem-status';

    row.append(lbl, input, unit, status);
    partsBox.append(row);

    return { input, status, part };
  });

  const actions = document.createElement('div');
  actions.className = 'problem-actions';

  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'btn btn-primary';
  checkBtn.textContent = 'Kontrol et';

  const toggleSolBtn = document.createElement('button');
  toggleSolBtn.type = 'button';
  toggleSolBtn.className = 'btn';
  toggleSolBtn.textContent = 'Çözümü göster';

  const solEl = document.createElement('div');
  solEl.className = 'problem-solution';
  solEl.hidden = true;
  solEl.innerHTML = solutionHtml;

  checkBtn.addEventListener('click', () => {
    for (const { input, status, part } of rows) {
      const raw = input.value.trim();
      if (raw === '') {
        status.className = 'problem-status is-bad';
        status.textContent = 'Sayı girin';
        continue;
      }
      const val = Number(raw);
      if (Number.isNaN(val)) {
        status.className = 'problem-status is-bad';
        status.textContent = 'Geçersiz değer';
        continue;
      }
      const ans = part.answer;
      const tol = part.tolerance ?? 0.02;
      const ok =
        ans === 0
          ? Math.abs(val) <= 0.05
          : Math.abs(val - ans) / Math.abs(ans) <= tol;

      if (ok) {
        status.className = 'problem-status is-ok';
        status.textContent = `Doğru (kitap yanıtı: ${ans} ${part.unit})`;
      } else {
        status.className = 'problem-status is-bad';
        status.textContent = '±%2 aralığı dışında, birimleri kontrol edin';
      }
    }
  });

  toggleSolBtn.addEventListener('click', () => {
    solEl.hidden = !solEl.hidden;
    toggleSolBtn.textContent = solEl.hidden ? 'Çözümü göster' : 'Çözümü gizle';
  });

  actions.append(checkBtn, toggleSolBtn);
  card.append(partsBox, actions, solEl);
  return card;
}
