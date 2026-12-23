// @vitest-environment node

import { globSync, readFileSync } from 'node:fs';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import {
  formatTagIds,
  getCardName,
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
    ['ubuntu', 13],
  ]);
  const pick = (...ids: string[]) => pickCardTag(ids, counts);

  it('names the series first', () => {
    expect(pick('self-improvement', 'laboratory')).toBe('laboratory');
  });

  it('takes the topic with the most posts, in any order', () => {
    expect(pick('bash', 'git', 'how-to', '100-days-to-offload')).toBe('git');
    expect(pick('a-new-tag', 'git')).toBe('git');
  });

  it('shows a version tag as the tag that it belongs to', () => {
    expect(pick('ubuntu-2404', 'bash')).toBe('ubuntu');
  });

  it('prefers the format to a rare topic, and a rare topic to nothing', () => {
    expect(pick('a-new-tag', 'how-to')).toBe('how-to');
    expect(pick('a-new-tag', '100-days-to-offload')).toBe('a-new-tag');
  });

  it('never shows a project or a challenge', () => {
    expect(pick('kdev', 'how-to', '100-days-to-offload')).toBe('how-to');
    expect(pick('kdev', '100-days-to-offload')).toBeUndefined();
  });
});

describe('getCardName', () => {
  it('writes proper names correctly and other tags as words', () => {
    expect(getCardName('vscode')).toBe('VS Code');
    expect(getCardName('gohugo')).toBe('Hugo');
    expect(getCardName('programming-music')).toBe('Programming music');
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
