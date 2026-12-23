// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import ColorGrid from './ColorGrid.astro';

describe('ColorGrid', () => {
  it('renders one labelled swatch for each colour', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ColorGrid, {
      props: {
        colors: ['#ffbe98', 'rgb(255, 190, 152)', 'hsl(22deg, 100%, 80%)'],
      },
    });
    const { document } = new JSDOM(html).window;

    expect(document.querySelectorAll('figure')).toHaveLength(3);
    expect(
      [...document.querySelectorAll('figcaption')].map((caption) =>
        caption.textContent.trim(),
      ),
    ).toEqual(['#ffbe98', 'rgb(255, 190, 152)', 'hsl(22deg, 100%, 80%)']);
  });
});
