import katex from 'katex';

/**
 * Verilen LaTeX ifadesini HTML dizesine çevirir.
 */
export function tex(latex, displayMode = false) {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: false,
  });
}

export function texBlock(latex) {
  return tex(latex, true);
}
