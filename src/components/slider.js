/**
 * Erişilebilir kaydırıcı bileşeni.
 */
export function createSlider({
  id,
  label,
  min,
  max,
  step = 1,
  value,
  unit = '',
  note = '',
  format = (v) => String(v),
  onInput,
}) {
  const wrap = document.createElement('div');
  wrap.className = 'slider-field';

  const top = document.createElement('div');
  top.className = 'slider-top';

  const lbl = document.createElement('label');
  lbl.className = 'slider-label';
  lbl.htmlFor = id;
  lbl.textContent = label;

  const valEl = document.createElement('span');
  valEl.className = 'slider-value';
  valEl.textContent = `${format(value)}${unit ? ' ' + unit : ''}`;

  top.append(lbl, valEl);

  const input = document.createElement('input');
  input.type = 'range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);

  input.addEventListener('input', () => {
    const v = Number(input.value);
    valEl.textContent = `${format(v)}${unit ? ' ' + unit : ''}`;
    if (onInput) onInput(v);
  });

  wrap.append(top, input);

  if (note) {
    const noteEl = document.createElement('div');
    noteEl.className = 'slider-note';
    noteEl.textContent = note;
    wrap.append(noteEl);
  }

  return {
    el: wrap,
    getValue: () => Number(input.value),
    setValue: (v) => {
      input.value = String(v);
      valEl.textContent = `${format(v)}${unit ? ' ' + unit : ''}`;
    },
  };
}
