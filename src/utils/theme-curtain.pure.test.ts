// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  CURTAIN_FRAMES,
  CURTAIN_POINTS,
  type CurtainPlan,
  createCurtainPlan,
  curtainHemDepth,
  curtainKeyframes,
  curtainPolygon,
} from './theme-curtain.pure.ts';

const fixed =
  (value: number): (() => number) =>
  () =>
    value;

const plan = (originX = 0.95): CurtainPlan =>
  createCurtainPlan(originX, fixed(0.5));

const depths = (polygon: string): number[] =>
  [...polygon.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)]
    .slice(2)
    .map((match) => Number(match[2]));

describe('createCurtainPlan', () => {
  it('keeps every random value within its range', () => {
    for (const value of [0, 0.999]) {
      const result = createCurtainPlan(0.5, fixed(value));
      expect(result.duration).toBeGreaterThanOrEqual(900);
      expect(result.duration).toBeLessThanOrEqual(1100);
      expect(result.amplitude).toBeGreaterThanOrEqual(3);
      expect(result.amplitude).toBeLessThanOrEqual(5);
      expect(result.spread).toBeGreaterThanOrEqual(0.12);
      expect(result.spread).toBeLessThanOrEqual(0.2);
      expect(result.overshoot).toBeGreaterThan(result.amplitude);
    }
  });

  it('clamps the origin to the viewport and defaults to the right edge', () => {
    expect(createCurtainPlan(1.4, fixed(0.5)).originX).toBe(1);
    expect(createCurtainPlan(-0.2, fixed(0.5)).originX).toBe(0);
    expect(createCurtainPlan(Number.NaN, fixed(0.5)).originX).toBe(1);
  });
});

describe('curtainHemDepth', () => {
  it('starts hidden and ends below the bottom edge everywhere', () => {
    const current = plan();
    for (let step = 0; step <= 10; step += 1) {
      const x = step / 10;
      expect(curtainHemDepth(current, x, 0)).toBe(0);
      expect(curtainHemDepth(current, x, 1)).toBeCloseTo(
        100 + current.overshoot,
        6,
      );
    }
  });

  it('drops first below the toggle', () => {
    const current = plan(0.9);
    const early = 0.2;
    expect(curtainHemDepth(current, 0.9, early)).toBeGreaterThan(
      curtainHemDepth(current, 0.1, early),
    );
  });

  it('never rises above the top edge', () => {
    const current = plan(0.5);
    for (let t = 0; t <= 1; t += 0.05) {
      for (let x = 0; x <= 1; x += 0.05) {
        expect(curtainHemDepth(current, x, t)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('curtainPolygon and curtainKeyframes', () => {
  it('uses the same number of vertices in every keyframe', () => {
    const frames = curtainKeyframes(plan());
    expect(frames).toHaveLength(CURTAIN_FRAMES + 1);
    for (const frame of frames) {
      expect(frame.startsWith('polygon(0% 0%, 100% 0%, ')).toBe(true);
      expect(frame.split(',')).toHaveLength(CURTAIN_POINTS + 3);
    }
  });

  it('runs from fully hidden to fully covered', () => {
    const frames = curtainKeyframes(plan());
    expect(Math.max(...depths(frames[0] ?? ''))).toBe(0);
    expect(Math.min(...depths(frames.at(-1) ?? ''))).toBeGreaterThan(100);
  });

  it('lists the hem from the right edge to the left edge', () => {
    const polygon = curtainPolygon(plan(), 0.5, 4);
    expect(polygon).toMatch(/^polygon\(0% 0%, 100% 0%, 100% [\d.]+%, 75% /);
    expect(polygon).toMatch(/, 0% [\d.]+%\)$/);
  });
});
