// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  describeTagCount,
  isWithinOneEdit,
  normaliseTagLabel,
  normaliseTagQuery,
  searchTagLabels,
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

  it('leaves out fuzzy matches when a label contains the query', () => {
    expect(found('git')).toEqual(['git', 'github']);
    expect(searchTagLabels(labels, 'git').kind).toBe('literal');
  });

  it('falls back to fuzzy matches when no label contains the query', () => {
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
