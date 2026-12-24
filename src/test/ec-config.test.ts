// @vitest-environment node
import { ExpressiveCode } from 'astro-expressive-code';
import { select, toHtml } from 'astro-expressive-code/hast';
import { describe, expect, it } from 'vitest';
import ecConfig from '../../ec.config.mjs';

describe('Expressive Code configuration', () => {
  it('renders code blocks focusable without waiting for JavaScript', async () => {
    const { renderedGroupAst } = await new ExpressiveCode({
      plugins: ecConfig.plugins ?? [],
    }).render({ code: 'a { color: red; }', language: 'css' });
    const pre = select('pre', renderedGroupAst);

    expect(pre && toHtml(pre)).toMatch(
      /^<pre(?=[^>]* tabindex="0")(?=[^>]* role="region")/,
    );
  });
});
