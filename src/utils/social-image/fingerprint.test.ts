// @vitest-environment node
import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { computeFingerprint, createImageHasher } from './fingerprint.ts';

const baseInput = {
  author: 'Patrick Kollitsch',
  backgroundImage: '/src/assets/images/cover.jpg',
  date: '2026-01-01T00:00:00.000Z',
  format: 'jpeg' as const,
  height: 630,
  modifiedDate: undefined,
  siteTitle: 'KOLLITSCH.dev*',
  templateVersion: 'template',
  title: 'A title',
  width: 1200,
};

describe('computeFingerprint', () => {
  it.each(['backgroundImageHash', 'portraitHash'] as const)(
    'notices new bytes at the same path through %s',
    (field) => {
      const read = vi.spyOn(fs, 'readFileSync');
      try {
        const key = '/src/assets/images/shared.png';
        const input = { ...baseInput, backgroundImage: key, portrait: key };
        read.mockReturnValue(Buffer.from('before'));
        const hash = createImageHasher();
        const original = computeFingerprint({ ...input, [field]: hash(key) });
        expect(hash(key)).toBe(hash(key.slice(1)));
        expect(read).toHaveBeenCalledTimes(1);

        read.mockReturnValue(Buffer.from('after!'));
        const updated = computeFingerprint({
          ...input,
          [field]: createImageHasher()(key),
        });
        expect(updated).not.toBe(original);
        expect(read).toHaveBeenCalledTimes(2);
      } finally {
        read.mockRestore();
      }
    },
  );

  it('does not read a file for remote or absent backgrounds', () => {
    const hash = createImageHasher();
    expect(hash('none')).toBeUndefined();
    expect(hash('https://example.com/cover.jpg')).toBeUndefined();
  });

  it('is deterministic for identical input', () => {
    expect(computeFingerprint(baseInput)).toBe(computeFingerprint(baseInput));
  });

  it('changes when the title changes', () => {
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({ ...baseInput, title: 'A different title' }),
    );
  });

  it('changes when the publish date changes', () => {
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({ ...baseInput, date: '2026-06-01T00:00:00.000Z' }),
    );
  });

  it('changes when the modified date changes', () => {
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({
        ...baseInput,
        modifiedDate: '2026-06-01T00:00:00.000Z',
      }),
    );
  });

  it('changes when the background image changes', () => {
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({
        ...baseInput,
        backgroundImage: '/src/assets/images/other.jpg',
      }),
    );
  });

  it('changes when dimensions or format change', () => {
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({ ...baseInput, width: 600 }),
    );
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({ ...baseInput, format: 'png' }),
    );
  });

  it('changes when the template changes', () => {
    expect(computeFingerprint(baseInput)).not.toBe(
      computeFingerprint({ ...baseInput, templateVersion: 'other' }),
    );
  });
});
