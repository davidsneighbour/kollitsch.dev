// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  computeRelatedFingerprint,
  parseArgs,
  type RelatedInput,
} from './build-related-posts.ts';

const options = { limit: 3, minScore: 0.83 };
const a: RelatedInput = { id: '2026/a', input: 'A' };
const b: RelatedInput = { id: '2026/b', input: 'B', series: 'laboratory' };

describe('parseArgs', () => {
  it('has defaults', () => {
    expect(parseArgs([])).toMatchObject({
      check: false,
      force: false,
      ...options,
    });
  });

  it.each([
    '--limit=0',
    '--limit=x',
    '--min-score=2',
    '--min-score=x',
    '--unknown',
  ])('rejects %s', (argument) => {
    expect(() => parseArgs([argument])).toThrow();
  });
});

describe('computeRelatedFingerprint', () => {
  const fingerprint = computeRelatedFingerprint([a, b], options);

  it('does not depend on the order of the posts', () => {
    expect(computeRelatedFingerprint([b, a], options)).toBe(fingerprint);
  });

  it.each([
    ['input', [{ ...a, input: 'changed' }, b], options],
    ['series', [a, { ...b, series: undefined }], options],
    ['number of posts', [a], options],
    ['limit', [a, b], { ...options, limit: 4 }],
    ['minimum score', [a, b], { ...options, minScore: 0.9 }],
  ])('changes with the %s', (_, posts, settings) => {
    expect(computeRelatedFingerprint(posts, settings)).not.toBe(fingerprint);
  });
});
