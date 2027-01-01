// @vitest-environment node

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import reactRenderer from '@astrojs/react/server.js';
import { createDescriptor } from '@utils/code-playground.schema.ts';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import CodePlayground from './CodePlayground.astro';
import CodePlaygroundIsland from './CodePlaygroundIsland.tsx';

// The container test covers the source selector, not Expressive Code rendering.
vi.mock('astro-expressive-code/components', () => ({ Code: 'pre' }));

const here = path.dirname(fileURLToPath(import.meta.url));
const leaf = '2027/draft-halftone-typography-with-css';
const exampleDir = path.resolve('src/content/blog', leaf, 'examples/halftone');
const descriptor = createDescriptor({
  example: 'halftone',
  files: Object.fromEntries(
    readdirSync(exampleDir).map((name) => [
      name,
      readFileSync(path.join(exampleDir, name), 'utf8'),
    ]),
  ),
  leaf,
});

const render = (): string =>
  renderToString(
    createElement(
      CodePlaygroundIsland,
      { descriptor },
      createElement('p', { id: 'static-source' }, 'Static source'),
    ),
  );

describe('CodePlayground component', () => {
  it('renders a labelled source option for each visible file, with only the first checked', async () => {
    const container = await AstroContainer.create();
    container.addServerRenderer({
      name: '@astrojs/react',
      renderer: reactRenderer,
    });
    container.addClientRenderer({
      entrypoint: '@astrojs/react/client.js',
      name: '@astrojs/react',
    });
    const html = await container.renderToString(CodePlayground, {
      props: { example: 'halftone', leaf },
    });
    const { document } = new JSDOM(html).window;
    const options = [
      ...document.querySelectorAll<HTMLInputElement>(
        'details input[type="radio"]',
      ),
    ];
    const visibleFiles = descriptor.files.filter((file) => !file.hidden);
    expect(
      options.map((input) => input.labels?.[0]?.textContent?.trim()),
    ).toEqual(visibleFiles.map((file) => file.path.slice(1)));
    expect(new Set(options.map((input) => input.name)).size).toBe(1);
    expect(options.filter((input) => input.checked)).toEqual([options[0]]);
  });

  it('exports typed props and hydrates the island when visible', () => {
    const src = readFileSync(path.join(here, 'CodePlayground.astro'), 'utf8');
    expect(src).toContain('export interface Props');
    expect(src).toContain('client:visible');
    expect(src).toContain('loadPlayground(leaf, example)');
  });

  it('places opt-in desktop source before the preview and selects the active file', async () => {
    const container = await AstroContainer.create();
    container.addServerRenderer({
      name: '@astrojs/react',
      renderer: reactRenderer,
    });
    container.addClientRenderer({
      entrypoint: '@astrojs/react/client.js',
      name: '@astrojs/react',
    });
    const html = await container.renderToString(CodePlayground, {
      props: {
        desktopSource: true,
        example: 'corner-badges',
        leaf: '2026/css-corner-icons',
      },
    });
    const { document } = new JSDOM(html).window;
    const source = document.querySelector('section[aria-label="Source files"]');
    const preview = document.querySelector('iframe');
    expect(source?.classList).toContain('hidden');
    expect(source?.classList).toContain('lg:block');
    expect(
      source
        ?.querySelector<HTMLInputElement>('input:checked')
        ?.labels?.[0]?.textContent?.trim(),
    ).toBe('styles.css');
    expect(source?.nextElementSibling?.querySelector('iframe')).toBe(preview);
    const cssPanel = source?.querySelector<HTMLElement>(
      '[data-source-panel][aria-label="styles.css"]',
    );
    expect(cssPanel?.classList).toContain('overflow-auto');
    expect(cssPanel?.tabIndex).toBe(0);
    expect(source?.classList).not.toContain('overflow-auto');
    expect(document.querySelector('details')).toBeNull();
  });

  it('loads Sandpack only through a dynamic import', () => {
    const island = readFileSync(
      path.join(here, 'CodePlaygroundIsland.tsx'),
      'utf8',
    );
    expect(island).not.toMatch(/from ['"]@codesandbox/);
    expect(island).toContain("import('./PlaygroundEditor.tsx')");
    expect(island).toMatch(
      /import type \{[^}]*\} from '\.\/PlaygroundEditor\.tsx'/,
    );
  });

  it('server-renders a sandboxed preview without a bridge origin', () => {
    const html = render();
    expect(html).toContain('sandbox="allow-scripts"');
    expect(html).not.toContain('allow-same-origin');
    expect(html).toContain('title="Halftone typography preview"');
    expect(html).toContain('&quot;origin&quot;:null');
  });

  it('uses a fixed preview height unless the preview is fitted', () => {
    const fitted = renderToString(
      createElement(CodePlaygroundIsland, { descriptor, fitPreview: true }),
    );
    expect(render()).toMatch(/<iframe[^>]*class="[^"]*\bh-72\b/);
    expect(fitted).not.toMatch(/<iframe[^>]*class="[^"]*\bh-72\b/);
    expect(fitted).toMatch(/<iframe[^>]*class="[^"]*--preview-height/);
  });

  it('renders disabled controls and the static source before hydration', () => {
    const html = render();
    expect(html).toMatch(/<fieldset disabled=""/);
    expect(html).toContain('Edit code');
    expect(html).toContain('id="static-source"');
    expect(html).toContain('role="status"');
  });
});
