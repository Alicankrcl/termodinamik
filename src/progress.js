const STORAGE_KEY = 'kh_b4_progress_v1';

export const PAGE_ORDER = [
  { id: '4-1', num: '4.1', title: 'Kütle ve Enerji Korunumu', hash: '#/4-1', group: 'Temel İlkeler' },
  { id: '4-2', num: '4.2', title: 'Sürekli Akışlı Açık Sistem', hash: '#/4-2', group: 'Temel İlkeler' },
  { id: 'lule-yayici', num: '4.3.1', title: 'Lüleler ve Yayıcılar', hash: '#/lule-yayici', group: 'Sürekli Akış Cihazları' },
  { id: 'turbin', num: '4.3.2a', title: 'Türbinler', hash: '#/turbin', group: 'Sürekli Akış Cihazları' },
  { id: 'kompresor', num: '4.3.2b', title: 'Kompresörler ve Pompalar', hash: '#/kompresor', group: 'Sürekli Akış Cihazları' },
  { id: 'kisilma-vanasi', num: '4.3.3', title: 'Kısılma Vanaları', hash: '#/kisilma-vanasi', group: 'Sürekli Akış Cihazları' },
  { id: 'karisma-odasi', num: '4.3.4a', title: 'Karışma Odaları', hash: '#/karisma-odasi', group: 'Sürekli Akış Cihazları' },
  { id: 'isi-degistirici', num: '4.3.4b', title: 'Isı Değiştiricileri', hash: '#/isi-degistirici', group: 'Sürekli Akış Cihazları' },
  { id: 'boru-akisi', num: '4.3.5', title: 'Boru ve Kanallarda Akış', hash: '#/boru-akisi', group: 'Sürekli Akış Cihazları' },
  { id: '4-4', num: '4.4', title: 'Zamanla Değişen Açık Sistemler', hash: '#/4-4', group: 'Geçici Rejim' },
];

const listeners = new Set();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { completed: {} };
  } catch {
    return { completed: {} };
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Depolama devre dışıysa sessizce devam et
  }
  listeners.forEach((fn) => fn());
}

export function markPageDone(pageId) {
  const state = loadState();
  if (!state.completed[pageId]) {
    state.completed[pageId] = true;
    saveState(state);
  }
}

export function isPageDone(pageId) {
  return Boolean(loadState().completed[pageId]);
}

export function getProgressStats() {
  const state = loadState();
  const done = PAGE_ORDER.filter((p) => state.completed[p.id]).length;
  return { done, total: PAGE_ORDER.length };
}

export function onProgressChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
