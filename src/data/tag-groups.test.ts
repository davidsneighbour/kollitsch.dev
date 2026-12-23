// @vitest-environment node

import { globSync, readFileSync } from 'node:fs';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import {
  formatTagIds,
  getTagGroup,
  pickCardTag,
  seriesTagIds,
} from './tag-groups.ts';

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

describe('pickCardTag', () => {
  const counts = new Map([
    ['100-days-to-offload', 144],
    ['how-to', 31],
    ['self-improvement', 19],
    ['git', 16],
    ['bash', 12],
  ]);
  const pick = (...ids: string[]) =>
    pickCardTag(
      ids.map((id) => ({ id })),
      counts,
    )?.id;

  it('names the series first', () => {
    expect(pick('self-improvement', 'laboratory')).toBe('laboratory');
  });

  it('takes the topic with the most posts, in any order', () => {
    expect(pick('bash', 'git', 'how-to', '100-days-to-offload')).toBe('git');
    expect(pick('a-new-tag', 'git')).toBe('git');
  });

  it('falls back to the format, but never to a project or challenge', () => {
    expect(pick('kdev', 'how-to', '100-days-to-offload')).toBe('how-to');
    expect(pick('kdev', '100-days-to-offload')).toBeUndefined();
  });
});

describe('redirected tags', () => {
  const redirects = [
    ...readFileSync('public/_redirects', 'utf8').matchAll(
      /^\/tags\/([^/\s]+)\/\s+\/tags\/([^/\s]+)\/\s+301$/gm,
    ),
  ].map(([, from = '', to = '']) => ({ from, to }));
  const usedTags = new Set(
    globSync('src/content/blog/**/*.{md,mdx}').flatMap((file) => {
      const data = matter(readFileSync(file, 'utf8')).data as {
        tags?: string[];
      };
      return data.tags ?? [];
    }),
  );

  it('are no longer used by a post or a tag group', () => {
    expect(redirects.length).toBeGreaterThan(0);
    const inUse = [...usedTags, ...formatTagIds, ...seriesTagIds];
    const returned = redirects.filter(({ from }) => inUse.includes(from));
    expect(returned).toEqual([]);
  });

  it('point to a tag that posts use', () => {
    const missing = redirects.filter(({ to }) => !usedTags.has(to));
    expect(missing).toEqual([]);
  });
});
