// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

describe('OpenGraph component (props contract)', () => {
  it('exports a Props interface/type', async () => {
    // resolve the .astro component path relative to this test file
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'OpenGraph.astro');

    const src = await fs.readFile(componentPath, 'utf8');

    // heuristic: match `export interface XProps` or `export type XProps =`
    const regex = /export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/;
    expect(regex.test(src)).toBe(true);
  });
});

describe('OpenGraph and OpenGraphImage (twitter meta attributes)', () => {
  const load = async (name: string) => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    return fs.readFile(path.join(testDir, name), 'utf8');
  };

  it('writes every twitter:* meta tag with name, never property', async () => {
    for (const file of ['OpenGraph.astro', 'OpenGraphImage.astro']) {
      const src = await load(file);
      expect(src, file).toMatch(/name="twitter:/);
      expect(src, file).not.toMatch(/property="twitter:/);
    }
  });

  it('keeps og:* meta tags on property', async () => {
    const src = await load('OpenGraph.astro');
    expect(src).toMatch(/property="og:title"/);
    expect(src).not.toMatch(/name="og:/);
  });
});
