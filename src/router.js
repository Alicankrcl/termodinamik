import { pageHome } from './pages/pageHome.js';
import { page41 } from './pages/page41.js';
import { page42 } from './pages/page42.js';
import { pageNozzle } from './pages/pageNozzle.js';
import { pageTurbine } from './pages/pageTurbine.js';
import { pageCompressor } from './pages/pageCompressor.js';
import { pageThrottling } from './pages/pageThrottling.js';
import { pageMixing } from './pages/pageMixing.js';
import { pageHeatExchanger } from './pages/pageHeatExchanger.js';
import { pagePipeDuct } from './pages/pagePipeDuct.js';
import { page44 } from './pages/page44.js';

const ROUTES = {
  '#/': pageHome,
  '#/4-1': page41,
  '#/4-2': page42,
  '#/lule-yayici': pageNozzle,
  '#/turbin': pageTurbine,
  '#/kompresor': pageCompressor,
  '#/kisilma-vanasi': pageThrottling,
  '#/karisma-odasi': pageMixing,
  '#/isi-degistirici': pageHeatExchanger,
  '#/boru-akisi': pagePipeDuct,
  '#/4-4': page44,
};

export function createRouter(rootEl, onRouteChange) {
  let currentPage = null;

  function resolveRoute() {
    const raw = window.location.hash || '#/';
    const hash = ROUTES[raw] ? raw : '#/';
    const nextPage = ROUTES[hash];

    if (currentPage && currentPage.dispose) {
      currentPage.dispose();
    }

    rootEl.innerHTML = '';
    currentPage = nextPage;
    document.title = `${nextPage.title} · Bölüm 4`;
    nextPage.render(rootEl);

    if (onRouteChange) onRouteChange(hash);
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', resolveRoute);
  resolveRoute();

  return {
    navigate: (hash) => {
      window.location.hash = hash;
    },
  };
}
