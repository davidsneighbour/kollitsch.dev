// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  buildRelatedInput,
  dotProduct,
  type EmbeddedPost,
  extractHeadings,
  getPostSeries,
  MAX_INPUT_LENGTH,
  rankRelatedPosts,
  resolveRelatedPosts,
} from './related-posts.pure.ts';

const options = { limit: 3, minScore: 0.5 };

describe('extractHeadings', () => {
  it('returns headings and ignores comments in code blocks', () => {
    const body = [
      '## First',
      '````bash',
      '## not a heading',
      '```',
      '## still code',
      '````',
      '### Second ',
      'Text #tag',
    ].join('\n');
    expect(extractHeadings(body)).toEqual(['First', 'Second']);
  });
});

describe('buildRelatedInput', () => {
  const post = {
    body: '## Setup\n\nA paragraph.',
    description: 'About hooks.',
    tags: ['100-days-to-offload', 'git'],
    title: 'Hooks',
  };

  it('uses title, description, topic tags, and headings only', () => {
    expect(buildRelatedInput(post)).toBe('Hooks\nAbout hooks.\ngit\nSetup');
  });

  it('limits the length', () => {
    const long = { ...post, description: 'a'.repeat(2000) };
    expect(buildRelatedInput(long)).toHaveLength(MAX_INPUT_LENGTH);
  });
});

describe('getPostSeries', () => {
  it('finds a series and ignores projects', () => {
    expect(getPostSeries(['100-days-to-offload', 'laboratory'])).toBe(
      'laboratory',
    );
    expect(getPostSeries(['100-days-to-offload', 'git'])).toBeUndefined();
  });
});

describe('dotProduct', () => {
  it('rejects vectors of different lengths', () => {
    expect(dotProduct([1, 2], [3, 4])).toBe(11);
    expect(() => dotProduct([1], [1, 2])).toThrow('Vector lengths differ');
  });
});

describe('rankRelatedPosts', () => {
  it('sorts by similarity, drops weak matches, and never lists the post', () => {
    const posts: EmbeddedPost[] = [
      { id: 'a', vector: [1, 0] },
      { id: 'b', vector: [0.8, 0.6] },
      { id: 'c', vector: [0.96, 0.28] },
      { id: 'd', vector: [0, -1] },
    ];
    const related = rankRelatedPosts(posts, options);
    expect(related['a']).toEqual(['c', 'b']);
    expect(related).not.toHaveProperty('d');
  });

  it('respects the limit', () => {
    const posts = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
      id,
      vector: [1, 0],
    }));
    expect(rankRelatedPosts(posts, options)['c']).toEqual(['a', 'b', 'd']);
  });

  it('lists at most one post of the same series', () => {
    const posts: EmbeddedPost[] = [
      { id: 'lab-1', series: 'laboratory', vector: [1, 0] },
      { id: 'lab-2', series: 'laboratory', vector: [1, 0] },
      { id: 'lab-3', series: 'laboratory', vector: [1, 0] },
      { id: 'git', vector: [0.8, 0.6] },
    ];
    expect(rankRelatedPosts(posts, options)['lab-1']).toEqual(['lab-2', 'git']);
  });
});

describe('resolveRelatedPosts', () => {
  it('keeps the stored order and skips unknown ids', () => {
    const entries = [{ id: 'a' }, { id: 'b' }];
    expect(resolveRelatedPosts(['b', 'gone', 'a'], entries)).toEqual([
      { id: 'b' },
      { id: 'a' },
    ]);
  });
});
