// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

describe('TagIntro component (props contract)', () => {
  it('exports a Props interface/type', async () => {
    // resolve the .astro component path relative to this test file
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'TagIntro.astro');

    const src = await fs.readFile(componentPath, 'utf8');

    // heuristic: match `export interface XProps` or `export type XProps =`
    const regex = /export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/;
    expect(regex.test(src)).toBe(true);
  });

  it('renders the Markdown of a description', async () => {
    const src = await fs.readFile(
      path.join(
        process.cwd(),
        'src/components/content/taxonomy/TagIntro.astro',
      ),
      'utf8',
    );
    expect(src).toContain('set:html={renderInlineMarkdown(description)}');
  });

  it('heads every page of a tag and links back to all tags', async () => {
    const root = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../../../..',
    );
    const read = (file: string) => fs.readFile(path.join(root, file), 'utf8');

    expect(
      await read('src/components/content/taxonomy/TagIntro.astro'),
    ).toContain('href="/tags/"');
    expect(await read('src/pages/tags/[tag]/index.astro')).toContain(
      '<TagIntro',
    );
    expect(await read('src/pages/tags/[tag]/page/[page].astro')).toContain(
      '<TagIntro title={`#${label}, page ${currentPage}`} />',
    );
  });
});
