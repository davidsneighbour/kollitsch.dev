// @vitest-environment node
import { unified } from '@astrojs/markdown-remark';
import { describe, expect, it } from 'vitest';
import { rehypeFormulas, remarkFormulas } from './markdown-math.ts';

async function render(markdown: string): Promise<string> {
  const renderer = await unified({
    rehypePlugins: [rehypeFormulas],
    remarkPlugins: [remarkFormulas],
  }).createRenderer({});
  return (await renderer.render(markdown)).code;
}

describe('formulas in Markdown', () => {
  it('renders a $$ block as display MathML without KaTeX HTML', async () => {
    const html = await render('$$\n\\cos(nx) - 1\n$$');
    expect(html).toMatch(/<math[^>]* display="block"/);
    expect(html).toContain('<mi>cos</mi>');
    expect(html).not.toContain('katex-html');
  });

  it('renders $$ inside a sentence as inline MathML', async () => {
    const html = await render('The square $$x^2$$ grows.');
    expect(html).toContain('<msup><mi>x</mi><mn>2</mn></msup>');
    expect(html).not.toContain('display="block"');
  });

  it('leaves single dollar signs and code alone', async () => {
    const html = await render('From $5 to $6, or `echo $$`.');
    expect(html).toContain('From $5 to $6');
    expect(html).toContain('<code>echo $$</code>');
    expect(html).not.toContain('<math');
  });
});
