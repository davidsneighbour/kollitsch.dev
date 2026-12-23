// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

const testDir = path.dirname(fileURLToPath(import.meta.url));

describe('BlogListing component', () => {
  it('hands the title to the layout in the form that the layout reads', async () => {
    const src = await fs.readFile(
      path.join(testDir, 'BlogListing.astro'),
      'utf8',
    );

    // DefaultPage.astro reads only `post` and `compactHeader`. A `title` prop
    // is dropped without a warning.
    expect(src).toContain('post={{ data: { description, title } }}');
    expect(src).not.toMatch(/<Layout[^>]*\stitle=/);
  });
});
