/**
 * Canlı sayısal sonuç ızgarası.
 */
export function createReadoutGrid(items) {
  const grid = document.createElement('div');
  grid.className = 'readout-grid';

  const valueEls = new Map();
  const subEls = new Map();

  for (const item of items) {
    const card = document.createElement('div');
    card.className = `readout-card${item.tone ? ' is-' + item.tone : ''}`;

    const lbl = document.createElement('div');
    lbl.className = 'readout-label';
    lbl.textContent = item.label;

    const val = document.createElement('div');
    val.className = 'readout-val';
    val.textContent = '—';

    card.append(lbl, val);

    if (item.hasSub) {
      const sub = document.createElement('div');
      sub.className = 'readout-sub';
      card.append(sub);
      subEls.set(item.key, sub);
    }

    grid.append(card);
    valueEls.set(item.key, { val, unit: item.unit || '' });
  }

  return {
    el: grid,
    update(values) {
      for (const [key, entry] of valueEls.entries()) {
        if (values[key] !== undefined) {
          const v = values[key];
          if (typeof v === 'object' && v !== null) {
            entry.val.textContent = `${v.text}${entry.unit ? ' ' + entry.unit : ''}`;
            const subEl = subEls.get(key);
            if (subEl && v.sub !== undefined) subEl.textContent = v.sub;
          } else {
            entry.val.textContent = `${v}${entry.unit ? ' ' + entry.unit : ''}`;
          }
        }
      }
    },
  };
}
