// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { amplitude, coordinateToPixel, pixelToCoordinate, validateState } from './field.js';
import state from './playground-state.json' with { type: 'json' };

describe('Chladni wave field', () => {
  it('cancels everywhere for equal modes', () => {
    expect(amplitude(4, 4, 0.3, -1.2)).toBe(0);
  });

  it('changes sign when modes are swapped', () => {
    expect(amplitude(1, 4, 0.3, -1.2)).toBeCloseTo(-amplitude(4, 1, 0.3, -1.2));
  });

  it('has a node along the diagonal', () => {
    expect(amplitude(1, 4, 0.6, 0.6)).toBeCloseTo(0);
  });

  it('maps both axes consistently across the visible domain', () => {
    for (const reverse of [false, true]) {
      const coordinate = pixelToCoordinate(120, 480, 1.5, reverse) / Math.PI;
      expect(coordinateToPixel(coordinate, 480, 1.5, reverse)).toBeCloseTo(120);
    }
  });

  it('accepts the authored settings and rejects invalid values', () => {
    expect(validateState(state)).toBe(state);
    expect(() => validateState({ ...state, n: 0 })).toThrow(RangeError);
    expect(() => validateState({ ...state, x: NaN })).toThrow(RangeError);
    expect(() => validateState({ ...state, signed: 1 })).toThrow(TypeError);
  });
});
