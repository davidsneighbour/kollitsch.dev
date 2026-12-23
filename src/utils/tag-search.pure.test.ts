// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  describeTagCount,
  isWithinOneEdit,
  normaliseTagLabel,
  normaliseTagQuery,
  searchTagLabels,
  wordStartIndex,
} from './tag-search.pure.ts';

const labels = [
  'code-playground',
  'css',
  'exploding-kittens',
  'floating-points',
  'git',
  'github',
  'Lab Notes',
  'static-websites',
  'tailwind-css',
  'typescript',
];

function found(query: string): string[] {
  const { matches } = searchTagLabels(labels, query);
  return [...matches.keys()].map((index) => labels[index] ?? '');
}

describe('normaliseTagQuery', () => {
  it('ignores leading hash marks, outer spaces, and letter case', () => {
    expect(normaliseTagQuery('  #CSS ')).toBe('css');
    expect(normaliseTagQuery('# css')).toBe('css');
  });

  it('treats runs of spaces, underscores, and dashes as one dash', () => {
    expect(normaliseTagQuery('code  playground')).toBe('code-playground');
    expect(normaliseTagQuery('code_playground')).toBe('code-playground');
    expect(normaliseTagQuery('code-')).toBe('code');
  });

  it('is empty when nothing searchable was typed', () => {
    expect(normaliseTagQuery(' # ')).toBe('');
  });
});

describe('normaliseTagLabel', () => {
  it('keeps the length, so match positions stay valid', () => {
    expect(normaliseTagLabel('Lab  Notes')).toBe('lab--notes');
  });
});

describe('wordStartIndex', () => {
  it('finds the query only at the start of a word', () => {
    expect(wordStartIndex('os/ubuntu', 'ubuntu')).toBe(3);
    expect(wordStartIndex('fonts-ts', 'ts')).toBe(6);
    expect(wordStartIndex('fonts', 'ts')).toBe(-1);
  });
});

describe('isWithinOneEdit', () => {
  it('accepts one wrong, missing, extra, or swapped letter', () => {
    for (const typo of ['githib', 'githb', 'gitthub', 'gihtub', 'github']) {
      expect(isWithinOneEdit(typo, 'github')).toBe(true);
    }
  });

  it('rejects two errors', () => {
    expect(isWithinOneEdit('gthb', 'github')).toBe(false);
    expect(isWithinOneEdit('gihtbu', 'github')).toBe(false);
  });
});

describe('describeTagCount', () => {
  it('names the total only when tags are hidden', () => {
    expect(describeTagCount(88, 253)).toBe('Showing 88 of 253 tags');
    expect(describeTagCount(3, 3)).toBe('3 tags');
  });
});

describe('searchTagLabels', () => {
  it('finds tags typed with a hash mark or with spaces', () => {
    expect(found('#css')).toEqual(['css', 'tailwind-css']);
    expect(found('code playground')).toEqual(['code-playground']);
    expect(found('lab-notes')).toEqual(['Lab Notes']);
  });

  it('prefers a word that starts with the query', () => {
    const tags = ['alpine-js', 'fonts', 'quicklink', 'links', 'OS/Ubuntu'];
    const names = (query: string) =>
      [...searchTagLabels(tags, query).matches.keys()].map((i) => tags[i]);
    expect(names('link')).toEqual(['links']);
    expect(names('ubuntu')).toEqual(['OS/Ubuntu']);
  });

  it('finds aliases, and marks nothing that the label does not contain', () => {
    const tags = ['alpine-js', 'node', 'javascript', 'typescript'];
    const aliases = [[], ['node.js'], ['js'], ['ts']];
    const ts = searchTagLabels(tags, 'ts', aliases);
    expect(ts).toEqual({ kind: 'literal', matches: new Map([[3, []]]) });
    expect([...searchTagLabels(tags, 'js', aliases).matches.keys()]).toEqual([
      0, 2,
    ]);
  });

  it('calls a hit inside a word similar, together with typing errors', () => {
    const tags = ['astro', 'mastodon', 'trusted-publishing'];
    const asto = searchTagLabels(tags, 'asto');
    expect(asto.kind).toBe('fuzzy');
    expect([...asto.matches.keys()]).toEqual([0, 1]);
    expect(searchTagLabels(tags, 'rust').kind).toBe('fuzzy');
  });

  it('does not guess from one or two letters', () => {
    expect(searchTagLabels(['fonts', 'build'], 'ts').kind).toBe('none');
    expect(searchTagLabels(['fonts', 'build'], 'ui').kind).toBe('none');
  });

  it('leaves out weaker matches when a word starts with the query', () => {
    expect(found('git')).toEqual(['git', 'github']);
    expect(searchTagLabels(labels, 'git').kind).toBe('literal');
  });

  it('falls back to fuzzy matches when nothing better is found', () => {
    const result = searchTagLabels(labels, 'gthb');
    expect(result.kind).toBe('fuzzy');
    expect([...result.matches.values()]).toEqual([[0, 2, 3, 5]]);
  });

  it('forgives one typing error in a tag or in one of its words', () => {
    expect(found('tyepscript')).toEqual(['typescript']);
    expect(found('typscript')).toEqual(['typescript']);
    expect(found('tailwnd')).toEqual(['tailwind-css']);
    expect(searchTagLabels(labels, 'tyepscript').kind).toBe('fuzzy');
  });

  it('ignores labels whose matching letters are widely scattered', () => {
    expect(found('edit')).toEqual([]);
    expect(found('etk')).toEqual([]);
  });

  it('does not guess at short queries', () => {
    expect(found('cxs')).toEqual([]);
  });

  it('reports the matched positions', () => {
    expect(searchTagLabels(labels, 'css').matches.get(8)).toEqual([9, 10, 11]);
  });

  it('reports no matches for unknown or empty queries', () => {
    expect(searchTagLabels(labels, 'zzzz').kind).toBe('none');
    expect(searchTagLabels(labels, '#').matches.size).toBe(0);
  });
});
