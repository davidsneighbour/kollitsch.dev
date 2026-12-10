// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { brandMorph } from './brand-morph.pure.ts';

// Desktop home page at 1440px: header wordmark 1105px wide at the top,
// navigation wordmark 155px wide in a navigation that starts at 314px.
const desktop = {
  brand: { left: 38, top: 326.19, width: 155.02 },
  hero: { left: 167.28, top: 62, width: 1105.44 },
  rangeEnd: 314,
  rangeStart: 0,
};

describe('brandMorph', () => {
  it('moves and scales the navigation wordmark onto the header wordmark', () => {
    const morph = brandMorph(desktop);
    expect(morph).toMatchObject({ end: 314, start: 0, x: 129.28, y: -264.19 });
    expect(morph?.scale).toBeCloseTo(1105.44 / 155.02, 4);
  });

  it('keeps the translation when the header does not start at the page top', () => {
    const shifted = brandMorph({
      brand: { ...desktop.brand, top: desktop.brand.top + 40 },
      hero: { ...desktop.hero, top: desktop.hero.top + 40 },
      rangeEnd: 354,
      rangeStart: 40,
    });
    expect(shifted).toMatchObject({
      end: 354,
      start: 40,
      x: 129.28,
      y: -264.19,
    });
  });

  it('returns null for a hidden wordmark', () => {
    expect(
      brandMorph({ ...desktop, brand: { ...desktop.brand, width: 0 } }),
    ).toBeNull();
    expect(
      brandMorph({ ...desktop, hero: { ...desktop.hero, width: 0 } }),
    ).toBeNull();
  });

  it('returns null for an empty scroll range', () => {
    expect(brandMorph({ ...desktop, rangeEnd: 0 })).toBeNull();
  });

  it('returns null for values that are not finite', () => {
    expect(
      brandMorph({ ...desktop, hero: { ...desktop.hero, left: Number.NaN } }),
    ).toBeNull();
  });
});
