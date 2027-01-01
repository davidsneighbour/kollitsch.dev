import rehypeKatex, { type Options as KatexOptions } from 'rehype-katex';
import remarkMath, { type Options as MathOptions } from 'remark-math';

/**
 * Parses formulas. Only `$$` delimits a formula, so a single `$` in prices and
 * shell variables stays plain text.
 */
export const remarkFormulas: [typeof remarkMath, MathOptions] = [
  remarkMath,
  { singleDollarTextMath: false },
];

/**
 * Renders formulas as native MathML at build time. This output needs no KaTeX
 * stylesheet, web fonts, or client script.
 */
export const rehypeFormulas: [typeof rehypeKatex, KatexOptions] = [
  rehypeKatex,
  { output: 'mathml' },
];
