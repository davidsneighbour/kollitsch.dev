// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  describeResults,
  findMatchingTags,
  findMissingWords,
  findSimilarTags,
  isRealMatch,
  type SearchTag,
  shouldTrack,
  splitWords,
  suggestShorterQueries,
  withQuery,
} from './site-search.pure.ts';

const tag = (label: string, aliases?: string[]): SearchTag => ({
  count: 1,
  label,
  url: `/tags/${label}/`,
  ...(aliases && { aliases }),
});

describe('splitWords', () => {
  it('returns lowercase words without punctuation', () => {
    expect(splitWords('Git "worktree", .gitignore!')).toEqual([
      'git',
      'worktree',
      'gitignore',
    ]);
    expect(splitWords('  ')).toEqual([]);
  });
});

describe('isRealMatch', () => {
  it.each([
    ['hugo', 'hugo'],
    ['script', 'typescript'],
    ['type', 'typescript'],
    ['running', 'run'],
    ['run', 'running'],
    ['reloading', 'reload'],
    ['reload', 'reloaded'],
    ['caching', 'cache'],
    ['cache', 'caching'],
    ['libraries', 'library'],
    ['styles', 'style'],
  ])('accepts %s for %s', (query, found) => {
    expect(isRealMatch(query, found)).toBe(true);
  });

  it.each([
    ['worktree', 'work'],
    ['worktree', 'working'],
    ['typescript', 'types'],
    ['typscript', 'typ'],
    ['xqzvkjw', 'x'],
    ['foobarbaz', 'foo'],
  ])('rejects %s for %s', (query, found) => {
    expect(isRealMatch(query, found)).toBe(false);
  });
});

describe('findMissingWords', () => {
  it('names only the words without a real match', () => {
    expect(findMissingWords('git worktree', ['Git', 'work', 'git,'])).toEqual([
      'worktree',
    ]);
    expect(findMissingWords('git tags', ['Git', 'tag'])).toEqual([]);
  });

  it('finds names that contain punctuation', () => {
    expect(findMissingWords('nodejs', ['Node.js'])).toEqual([]);
    expect(findMissingWords('node.js', ['Node.js'])).toEqual([]);
  });
});

describe('describeResults', () => {
  it('describes good, similar, and missing results', () => {
    expect(describeResults('hugo', 1)).toBe('1 result for "hugo"');
    expect(describeResults('hugo', 12)).toBe('12 results for "hugo"');
    expect(describeResults('"docker daemon"', 1)).toBe(
      '1 result for "docker daemon"',
    );
    expect(describeResults('xyz', 0)).toBe('No results for "xyz".');
    expect(describeResults('worktree', 9, ['worktree'])).toBe(
      'No exact match for "worktree". 9 similar results',
    );
    expect(describeResults('git worktree', 1, ['worktree'])).toBe(
      'No exact match for "worktree". 1 similar result',
    );
  });
});

describe('findMatchingTags', () => {
  const tags = [
    tag('astro'),
    tag('javascript', ['js']),
    tag('alpine-js'),
    tag('git'),
    tag('github'),
  ];
  const labels = (query: string, limit?: number) =>
    findMatchingTags(tags, query, limit).map((item) => item.label);

  it('matches labels and aliases with the whole query', () => {
    expect(labels('js')).toEqual(['javascript', 'alpine-js']);
    expect(labels('git', 1)).toEqual(['git']);
  });

  it('falls back to the single words, but not to similar tags', () => {
    expect(labels('git worktree')).toEqual(['git']);
    expect(labels('asto')).toEqual([]);
    expect(labels('')).toEqual([]);
  });
});

describe('findSimilarTags', () => {
  const tags = [tag('typescript', ['ts']), tag('git')];

  it('offers tags after a typing error, but not beside real matches', () => {
    expect(findSimilarTags(tags, 'typscript')).toEqual([tags[0]]);
    expect(findSimilarTags(tags, 'typescript')).toEqual([]);
    expect(findSimilarTags(tags, 'xqzvkjw')).toEqual([]);
  });
});

describe('suggestShorterQueries', () => {
  it('offers words only for a query of several words', () => {
    expect(suggestShorterQueries('reload my astro astro')).toEqual([
      'reload',
      'astro',
    ]);
    expect(suggestShorterQueries('astro')).toEqual([]);
  });
});

describe('withQuery', () => {
  it('sets and removes the query, and keeps the rest', () => {
    const page = 'https://example.com/find/';
    expect(withQuery(page, 'q', 'a & b')).toBe(`${page}?q=a+%26+b`);
    expect(withQuery(`${page}?q=a&x=1#top`, 'q', '')).toBe(`${page}?x=1#top`);
  });
});

describe('shouldTrack', () => {
  it('skips short and repeated queries', () => {
    expect(shouldTrack('hu', '')).toBe(false);
    expect(shouldTrack('hugo', 'hugo')).toBe(false);
    expect(shouldTrack('hugo', 'hug')).toBe(true);
  });
});
