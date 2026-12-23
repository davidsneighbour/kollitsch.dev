// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import PageFind from './PageFind.astro';

const render = async (props = {}) => {
  const container = await AstroContainer.create();
  return new JSDOM(await container.renderToString(PageFind, { props })).window
    .document;
};

describe('PageFind component', () => {
  it('opens the page with all results on Enter, as a normal form', async () => {
    const document = await render();
    expect(document.querySelector('form')?.getAttribute('action')).toBe(
      '/find/',
    );
    expect(document.querySelector('form input')?.getAttribute('name')).toBe(
      'q',
    );
    const other = await render({ resultsPage: '/search/' });
    expect(other.querySelector('form')?.getAttribute('action')).toBe(
      '/search/',
    );
  });

  // Site owner decision, 23 December 2026 (issue #2311), see DESIGN.md. The
  // browser test `src/test/layout/header/HeaderSearch.spec.ts` checks the same
  // on phones.
  it('always has the link to all results, at every width', async () => {
    const document = await render();
    const links = document.querySelectorAll(
      '[data-header-search-panel] > [data-header-search-all]',
    );
    expect(links).toHaveLength(1);
    const link = links[0];
    expect(link?.getAttribute('href')).toBe('/find/');
    expect(link?.hasAttribute('hidden')).toBe(false);
    expect(link?.hasAttribute('aria-hidden')).toBe(false);
    const classes = [...(link?.classList ?? [])];
    // It keeps its height, and no breakpoint hides it.
    expect(classes).toContain('shrink-0');
    expect(classes).toContain('min-h-11');
    expect(
      classes.filter((name) =>
        /(?:^|:)(?:hidden|invisible|sr-only)$/.test(name),
      ),
    ).toEqual([]);
  });

  it('connects the field with the list for screen readers', async () => {
    const document = await render();
    const input = document.querySelector('form input');
    expect(input?.getAttribute('role')).toBe('combobox');
    expect(input?.getAttribute('aria-label')).toBe('Search posts and pages');
    expect(
      document
        .querySelector(`#${input?.getAttribute('aria-controls')}`)
        ?.getAttribute('role'),
    ).toBe('listbox');
    expect(
      document
        .querySelector('[data-header-search-announcer]')
        ?.getAttribute('role'),
    ).toBe('status');
  });
});
