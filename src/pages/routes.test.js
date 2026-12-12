import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { pageHome } from './pageHome.js';
import { page41 } from './page41.js';
import { page42 } from './page42.js';
import { pageNozzle } from './pageNozzle.js';
import { pageTurbine } from './pageTurbine.js';
import { pageCompressor } from './pageCompressor.js';
import { pageThrottling } from './pageThrottling.js';
import { pageMixing } from './pageMixing.js';
import { pageHeatExchanger } from './pageHeatExchanger.js';
import { pagePipeDuct } from './pagePipeDuct.js';
import { page44 } from './page44.js';

const ALL_PAGES = [
  pageHome,
  page41,
  page42,
  pageNozzle,
  pageTurbine,
  pageCompressor,
  pageThrottling,
  pageMixing,
  pageHeatExchanger,
  pagePipeDuct,
  page44,
];

function unescapeJsSingle(s) {
  return Function('"use strict"; return (\'' + s + '\');')();
}

describe('Sayfa modülü ve KaTeX bütünlüğü', () => {
  it('11 sayfanın tamamı title, render ve dispose dışa aktarır', () => {
    expect(ALL_PAGES).toHaveLength(11);
    for (const p of ALL_PAGES) {
      expect(typeof p.title).toBe('string');
      expect(p.title.length).toBeGreaterThan(3);
      expect(typeof p.render).toBe('function');
      expect(typeof p.dispose).toBe('function');
    }
  });

  it('tüm sayfalardaki KaTeX ifadeleri hatasız ayrıştırılır ve kaçışsız % içermez', () => {
    const pagesDir = path.resolve(__dirname);
    const files = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'));
    let checked = 0;

    for (const file of files) {
      const src = fs.readFileSync(path.join(pagesDir, file), 'utf8');
      const patterns = [
        { name: 'tex', re: /\b(tex|texBlock)\(\s*'((?:\\.|[^'\\])*)'/g, group: 2 },
        { name: 'formula', re: /\bformula:\s*'((?:\\.|[^'\\])*)'/g, group: 1 },
        { name: 'term.tex', re: /\btex:\s*'((?:\\.|[^'\\])*)'/g, group: 1 },
      ];

      for (const pat of patterns) {
        let m;
        while ((m = pat.re.exec(src))) {
          checked++;
          const expr = unescapeJsSingle(m[pat.group]);
          expect(
            () =>
              katex.renderToString(expr, {
                displayMode: pat.name === 'formula' || m[1] === 'texBlock',
                throwOnError: true,
                strict: false,
              }),
            `${file} içindeki ifade hatalı: ${expr}`
          ).not.toThrow();

          // LaTeX'te kaçışsız % satırı yorum yapar
          expect(expr, `${file} içinde kaçışsız %: ${expr}`).not.toMatch(/(?<!\\)%/);
        }
      }
    }

    expect(checked).toBeGreaterThan(200);
  });
});
