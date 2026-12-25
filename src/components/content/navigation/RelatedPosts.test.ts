// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { relatedPostIds } from '../../../data/related-posts.ts';

const directory = path.dirname(fileURLToPath(import.meta.url));

describe('RelatedPosts', () => {
  it('exports its props and hides drafts', () => {
    const source = fs.readFileSync(
      path.join(directory, 'RelatedPosts.astro'),
      'utf8',
    );
    expect(source).toMatch(/export interface Props\b/);
    expect(source).toContain('filterDraftEntries(');
  });

  it('has data with one to three other posts for each post', () => {
    const entries = Object.entries(relatedPostIds);
    expect(entries.length).toBeGreaterThan(0);
    for (const [id, related = []] of entries) {
      expect(related.length, id).toBeGreaterThanOrEqual(1);
      expect(related.length, id).toBeLessThanOrEqual(3);
      expect(related, id).not.toContain(id);
      expect(new Set(related).size, id).toBe(related.length);
    }
  });
});
