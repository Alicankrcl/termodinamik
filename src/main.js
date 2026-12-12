import '@fontsource/source-serif-4/400.css';
import '@fontsource/source-serif-4/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import 'katex/dist/katex.min.css';

import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';

import { createRouter } from './router.js';
import { getProgressStats, isPageDone, onProgressChange, PAGE_ORDER } from './progress.js';

const tocEl = document.getElementById('toc-nav');
const pageRoot = document.getElementById('page-root');
const progressCountEl = document.getElementById('progress-count');
const progressFillEl = document.getElementById('progress-fill');

const sidebarEl = document.getElementById('sidebar-nav');
const navToggleBtn = document.getElementById('nav-toggle');
const navBackdrop = document.getElementById('nav-backdrop');

function closeMobileNav() {
  sidebarEl.classList.remove('is-open');
  navToggleBtn.setAttribute('aria-expanded', 'false');
  navBackdrop.hidden = true;
}

function openMobileNav() {
  sidebarEl.classList.add('is-open');
  navToggleBtn.setAttribute('aria-expanded', 'true');
  navBackdrop.hidden = false;
}

navToggleBtn.addEventListener('click', () => {
  if (sidebarEl.classList.contains('is-open')) closeMobileNav();
  else openMobileNav();
});
navBackdrop.addEventListener('click', closeMobileNav);

function renderToc(activeHash) {
  let lastGroup = '';
  const items = [
    `<a href="#/" class="toc-link ${activeHash === '#/' ? 'is-active' : ''}">
      <span class="toc-num">Özet</span>
      <span>Bölüm Haritası</span>
    </a>`,
  ];

  for (const p of PAGE_ORDER) {
    if (p.group !== lastGroup) {
      lastGroup = p.group;
      items.push(`<div class="toc-group-label">${p.group}</div>`);
    }
    const done = isPageDone(p.id);
    items.push(`
      <a href="${p.hash}" class="toc-link ${activeHash === p.hash ? 'is-active' : ''}">
        <span class="toc-num">${p.num}</span>
        <span>${p.title}</span>
        ${done ? '<span class="toc-done" title="Tamamlandı">✓</span>' : ''}
      </a>
    `);
  }

  tocEl.innerHTML = items.join('');

  // Mobilde linke basınca menüyü kapat
  tocEl.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', closeMobileNav);
  });
}

function updateProgressUi() {
  const { done, total } = getProgressStats();
  progressCountEl.textContent = `${done} / ${total}`;
  progressFillEl.style.width = `${(done / total) * 100}%`;
}

let currentHash = window.location.hash || '#/';

createRouter(pageRoot, (hash) => {
  currentHash = hash;
  renderToc(hash);
  updateProgressUi();
});

onProgressChange(() => {
  renderToc(currentHash);
  updateProgressUi();
});

// Scroll-driven animations desteklemeyen tarayıcılar için ilerleme çubuğu yedeği
if (typeof CSS === 'undefined' || !CSS.supports('animation-timeline', 'scroll()')) {
  const progressBar = document.getElementById('scroll-progress');
  const syncScrollProgress = () => {
    if (!progressBar) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    progressBar.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', syncScrollProgress, { passive: true });
  syncScrollProgress();
}
