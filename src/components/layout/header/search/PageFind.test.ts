// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';
import PageFind from './PageFind.astro';

describe('PageFind component', () => {
  it('passes the page with all results to the browser', async () => {
    const container = await AstroContainer.create();
    const page = async (props = {}) =>
      load(await container.renderToString(PageFind, { props }))(
        'pagefind-searchbox',
      ).attr('data-results-page');
    expect(await page()).toBe('/find/');
    expect(await page({ resultsPage: '/search/' })).toBe('/search/');
  });
});
