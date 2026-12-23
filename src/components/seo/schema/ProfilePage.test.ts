// @vitest-environment node

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const srcDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
);
const read = (file: string): Promise<string> =>
  fs.readFile(path.join(srcDir, file), 'utf8');

describe('ProfilePage component (props contract)', () => {
  it('exports a Props interface/type and emits ProfilePage JSON-LD', async () => {
    const src = await read('components/seo/schema/ProfilePage.astro');

    expect(src).toMatch(/export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/);
    expect(src).toContain("'@type': 'ProfilePage'");
    expect(src).toContain("'@type': 'Person'");
    expect(src).toContain('type="application/ld+json"');
  });

  it('never publishes an email address or a telephone number', async () => {
    const src = await read('components/seo/schema/ProfilePage.astro');

    expect(src).not.toMatch(/email|telephone/i);
  });

  it('is rendered by the about page layout', async () => {
    expect(await read('layouts/ContentPageAbout.astro')).toContain(
      '<ProfilePageSchema',
    );
  });
});
