// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import {
  createResultView,
  type ResultData,
  runSearch,
  type SearchIndex,
} from './site-search-engine.ts';

const texts: Record<string, string> = {
  branch: 'Create a git branch from an issue',
  pi: 'Shutdown a Raspberry Pi via SSH with t options',
  stash: 'A git stash for later work',
  tailwind: 'Tailwind font settings',
};

/** Finds pages with all words, or, as Pagefind does, with their beginning. */
function createIndex(changes: Partial<SearchIndex> = {}): SearchIndex {
  const toData = (content: string, words: string[]): ResultData => ({
    content,
    locations: content
      .split(' ')
      .flatMap((word, at) =>
        words.some((start) => word.toLowerCase().startsWith(start)) ? [at] : [],
      ),
    meta: { title: content },
    url: '/',
  });
  return {
    check: vi.fn(async () => undefined),
    loadWords: async () => ['tailwind', 'branch'],
    search: async (query) => {
      const isExact = query.startsWith('"');
      const words = query.toLowerCase().replaceAll('"', '').split(' ');
      const vocabulary = Object.values(texts)
        .join(' ')
        .toLowerCase()
        .split(' ');
      const starts = words.map((word) => {
        if (isExact) return `${word}`;
        let start = word;
        while (start && !vocabulary.some((known) => known.startsWith(start))) {
          start = start.slice(0, -1);
        }
        return start || '-';
      });
      return Object.entries(texts)
        .filter(([, text]) => {
          const own = text.toLowerCase().split(' ');
          return starts.every((start) =>
            own.some((word) =>
              isExact ? word === start : word.startsWith(start),
            ),
          );
        })
        .map(([id, text]) => ({ data: async () => toData(text, starts), id }));
    },
    ...changes,
  };
}

const run = async (query: string, index = createIndex()) => {
  const { results, status } = await runSearch(index, query);
  return [status, ...results.map(({ id }) => id)];
};

describe('runSearch', () => {
  it('returns pages with all words, without a check of the connection', async () => {
    const index = createIndex();
    expect(await run('git branch', index)).toEqual([
      '1 result for "git branch"',
      'branch',
    ]);
    expect(index.check).not.toHaveBeenCalled();
  });

  it('answers a question with the words that occur together', async () => {
    expect(await run('how to create a git branch from tailwind')).toEqual([
      'No post has all words. 1 result for "create git branch"',
      'branch',
    ]);
  });

  it('corrects a typing error, and shows those results', async () => {
    expect(await run('tailwnd')).toEqual([
      'Did you mean "tailwind"? 1 result',
      'tailwind',
    ]);
  });

  it('names a word that the index does not have', async () => {
    expect(await run('git kubernetes')).toEqual([
      'No match for "kubernetes". 2 results for "git"',
      'branch',
      'stash',
    ]);
  });

  it('never shows a page that shares only a few letters', async () => {
    expect(await run('xqzvk')).toEqual(['No results for "xqzvk".']);
    expect(await run('tkqzvk')).toEqual(['No results for "tkqzvk".']);
  });

  it('works without the word list', async () => {
    const loadWords = async () => {
      throw new Error('offline');
    };
    expect(await run('tailwnd', createIndex({ loadWords }))).toEqual([
      'No exact match for "tailwnd". 1 similar result',
      'tailwind',
    ]);
  });

  it('fails instead of saying "No results" without a connection', async () => {
    const check = async () => {
      throw new Error('offline');
    };
    const search = async () => [];
    await expect(run('git', createIndex({ check, search }))).rejects.toThrow(
      'offline',
    );
  });
});

describe('createResultView', () => {
  const data: ResultData = {
    content: 'Pin npm versions. Use a lockfile for npm.',
    locations: [1, 7],
    meta: {
      description: 'About npm',
      published: '1 May 2026',
      title: 'Pin npm versions',
      type: 'Post',
    },
    url: '/x/',
  };
  const text = (query: string, changes = {}) =>
    createResultView({ ...data, ...changes }, query)
      .text.map((part) => part.text)
      .join('');

  it('shows the description when the title answers the query', () => {
    expect(text('npm')).toBe('About npm');
    expect(createResultView(data, 'npm').meta).toBe('1 May 2026');
  });

  it('shows the passage when only the text matches', () => {
    expect(text('lockfile', { locations: [5] })).toBe(
      'Use a lockfile for npm.',
    );
  });
});
