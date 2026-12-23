// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  correctWord,
  createPassage,
  describeSearch,
  findMatchingTags,
  findMissingWords,
  hasSymbol,
  isRealMatch,
  isSimilarWord,
  listKnownWords,
  markMatches,
  matchesWholeQuery,
  pickBestWords,
  pickTopicWords,
  type SearchSummary,
  type SearchTag,
  shouldTrack,
  splitWords,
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

  it('keeps the symbols of C# and C++, but splits at others', () => {
    expect(splitWords('C#, (c++) a+b tailwind@4')).toEqual([
      'c#',
      'c++',
      'a',
      'b',
      'tailwind',
      '4',
    ]);
    expect(hasSymbol('c#')).toBe(true);
    expect(hasSymbol('css')).toBe(false);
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
    ['tags', 'tag'],
    ['hug', 'hugo'],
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
    ['cors', 'core'],
    ['c#', 'c'],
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

describe('markMatches', () => {
  it('marks matching words without the punctuation around them', () => {
    expect(markMatches('Pin (npm) versions', 'npm')).toEqual([
      { isMatch: false, text: 'Pin (' },
      { isMatch: true, text: 'npm' },
      { isMatch: false, text: ') versions' },
    ]);
    expect(markMatches('Node.js and C#', 'nodejs c#')).toEqual([
      { isMatch: true, text: 'Node.js' },
      { isMatch: false, text: ' and ' },
      { isMatch: true, text: 'C#' },
    ]);
  });

  it('does not mark one or two letters inside other words', () => {
    expect(
      markMatches('JS in projects', 'js').filter((p) => p.isMatch),
    ).toEqual([{ isMatch: true, text: 'JS' }]);
  });
});

describe('matchesWholeQuery', () => {
  it('needs every word of the query', () => {
    expect(matchesWholeQuery('Pin npm versions', 'npm version')).toBe(true);
    expect(matchesWholeQuery('Pin npm versions', 'npm cache')).toBe(false);
    expect(matchesWholeQuery('Pin npm versions', '')).toBe(false);
  });
});

describe('createPassage', () => {
  const text = (...args: Parameters<typeof createPassage>) =>
    createPassage(...args)
      .map((part) => (part.isMatch ? `[${part.text}]` : part.text))
      .join('');
  const filler = Array.from({ length: 60 }, (_, i) => `w${i}`).join(' ');

  it('starts at a near sentence, and leaves out the title', () => {
    expect(text('My npm title. Use npm here.', [1, 4], 'My npm title')).toBe(
      'Use [npm] here.',
    );
  });

  it('shows where it cuts the text', () => {
    const passage = text(`${filler} (cache), ${filler}`, [60]);
    expect(passage).toMatch(/^… w54 .* w59 \(\[cache\]\), w0 .* …$/);
  });

  it('prefers the place with the most different matches', () => {
    expect(text(`git ${filler}. The git cache works.`, [0, 62, 63])).toBe(
      'The [git] [cache] works.',
    );
  });

  it('returns nothing when only the title or the description matches', () => {
    expect(text('My npm title. Text.', [1], 'My npm title')).toBe('');
    expect(text('Text.', [])).toBe('');
  });
});

describe('pickTopicWords', () => {
  it('drops filler words, but not when nothing else is left', () => {
    expect(pickTopicWords('How to remove a Git submodule?')).toEqual([
      'remove',
      'git',
      'submodule',
    ]);
    expect(pickTopicWords('what to do')).toEqual(['what', 'to', 'do']);
  });
});

describe('correctWord', () => {
  it('corrects one typing error in longer words only', () => {
    const known = ['tailwind', 'core', 'docker'];
    expect(correctWord('tailwnd', known)).toBe('tailwind');
    expect(correctWord('dockre', known)).toBe('docker');
    expect(correctWord('cors', known)).toBeUndefined();
    expect(correctWord('kubernetes', known)).toBeUndefined();
  });
});

describe('listKnownWords', () => {
  it('lists longer words without HTML, the most used first', () => {
    expect(
      listKnownWords(['Git <em class="big">stash</em> 2024', 'Hugo', 'hugo']),
    ).toEqual(['hugo', 'stash']);
  });
});

describe('isSimilarWord', () => {
  it('needs half of the query word', () => {
    expect(isSimilarWord('authentification', 'authentication')).toBe(true);
    expect(isSimilarWord('worktree', 'working')).toBe(false);
    expect(isSimilarWord('kubernetes', 'k')).toBe(false);
  });
});

describe('pickBestWords', () => {
  // A list, because the order of the words matters.
  const pages = (...entries: [string, string[]][]) =>
    new Map(entries.map(([word, ids]) => [word, new Set(ids)]));

  const many = (count: number, prefix: string) =>
    Array.from({ length: count }, (_, id) => `${prefix}${id}`);

  it('chooses words that occur together, and prefers rare ones', () => {
    expect(
      pickBestWords(
        pages(
          ['remove', many(25, 'a')],
          ['git', [...many(40, 'a'), 's']],
          ['submodule', ['s']],
        ),
      ),
    ).toEqual(['git', 'submodule']);
    expect(pickBestWords(new Map())).toEqual([]);
  });

  it('prefers several pages to one that has the words by coincidence', () => {
    expect(
      pickBestWords(
        pages(
          ['rename', [...many(4, 'r'), 'x']],
          ['git', many(45, 'g')],
          ['branch', [...many(6, 'g'), ...many(6, 'b'), 'x']],
        ),
      ),
    ).toEqual(['git', 'branch']);
  });
});

describe('describeSearch', () => {
  const describeIt = (
    typed: string,
    total: number,
    changes: Partial<SearchSummary> = {},
  ) =>
    describeSearch(typed, {
      corrections: [],
      dropped: [],
      isSimilar: false,
      missing: [],
      query: typed,
      total,
      ...changes,
    });

  it('says what the search found, and what it changed', () => {
    expect(describeIt('hugo', 1)).toBe('1 result for "hugo"');
    expect(describeIt('"docker daemon"', 2)).toBe(
      '2 results for "docker daemon"',
    );
    expect(describeIt('xyz', 0)).toBe('No results for "xyz".');
    expect(describeIt('auth', 2, { isSimilar: true })).toBe(
      'No exact match for "auth". 2 similar results',
    );
    expect(describeIt('"git it"', 3, { query: 'git' })).toBe(
      'No exact match for the phrase. 3 results for "git"',
    );
    expect(
      describeIt('gti branhc css', 6, {
        corrections: [['branhc', 'branch']],
        dropped: ['css'],
        missing: ['gti'],
        query: 'branch',
      }),
    ).toBe(
      'No match for "gti". No post has all words. Did you mean "branch"? 6 results',
    );
  });

  it('shortens a very long query', () => {
    expect(describeIt('word '.repeat(80), 0).length).toBeLessThan(90);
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
