// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { formatTagIds, getTagGroup, seriesTagIds } from './tag-groups.ts';

describe('getTagGroup', () => {
  it('treats unlisted tags as topics', () => {
    expect(getTagGroup('astro')).toBe('topic');
    expect(getTagGroup('a-brand-new-tag')).toBe('topic');
  });

  it('separates formats from series and projects', () => {
    expect(getTagGroup('how-to')).toBe('format');
    expect(getTagGroup('kurzschnitte')).toBe('series');
    expect(getTagGroup('davidsneighbour')).toBe('series');
  });

  it('lists canonical ids, each in one group only', () => {
    const ids = [...formatTagIds, ...seriesTagIds];
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
});
