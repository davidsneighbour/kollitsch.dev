/**
 * Keyframes for the theme curtain (see ThemeSelector.astro).
 *
 * The new theme drops from the theme toggle like a curtain with a wavy hem.
 * The hem bulges down below the toggle first, spreads sideways, and falls
 * past the bottom edge while ripples travel outward from the toggle and
 * settle. Every value is a `clip-path: polygon()` in percentages of the
 * viewport snapshot, so the browser interpolates between the keyframes and
 * no JavaScript runs per frame.
 *
 * Pure: no DOM access, and the random source is injectable for tests.
 */

export interface CurtainPlan {
  /** Total run time in milliseconds. */
  duration: number;
  /** Horizontal origin (the toggle) as a share of the viewport width. */
  originX: number;
  /** Share of the run by which the farthest hem point starts later. */
  spread: number;
  /** Ripple height, in percent of the viewport height. */
  amplitude: number;
  /** Ripples between the origin and the farthest edge. */
  ripples: number;
  /** Ripple cycles that travel outward during the run. */
  travel: number;
  /** Ripple phase in radians. */
  phase: number;
  /** Height of the drip below the toggle, in percent of the viewport height. */
  drip: number;
  /** How far the hem ends below the bottom edge, in percent. */
  overshoot: number;
}

export const CURTAIN_FRAMES = 28;
export const CURTAIN_POINTS = 48;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const between = (random: () => number, min: number, max: number): number =>
  min + (max - min) * random();

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

const round = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

/**
 * A slightly different curtain on every switch: duration, spread, ripple
 * size and count, phase, and drip vary within calm limits.
 */
export function createCurtainPlan(
  originX: number,
  random: () => number = Math.random,
): CurtainPlan {
  return {
    amplitude: between(random, 3, 5),
    drip: between(random, 5, 9),
    duration: Math.round(between(random, 900, 1100)),
    originX: clamp(Number.isFinite(originX) ? originX : 1, 0, 1),
    overshoot: 12,
    phase: between(random, 0, Math.PI * 2),
    ripples: between(random, 2, 3.5),
    spread: between(random, 0.12, 0.2),
    travel: between(random, 1.2, 2),
  };
}

/**
 * The hem depth (percent of the viewport height) at horizontal position `x`
 * (0 to 1) and run progress `t` (0 to 1). It is 0 everywhere at the start
 * and `100 + overshoot` everywhere at the end.
 */
export function curtainHemDepth(
  plan: CurtainPlan,
  x: number,
  t: number,
): number {
  const farthest = Math.max(plan.originX, 1 - plan.originX, 0.001);
  const distance = Math.abs(x - plan.originX) / farthest;
  const progress = clamp(t, 0, 1);

  // Points far from the toggle start later; every point ends at t = 1.
  const local = clamp(
    (progress - plan.spread * distance) / (1 - plan.spread),
    0,
    1,
  );
  const fall = easeInOutCubic(local) * (100 + plan.overshoot);

  // Ripples travel outward from the toggle and vanish at both ends of the
  // fall (sin(pi * local) is 0 at 0 and 1).
  const ripple =
    plan.amplitude *
    Math.sin(Math.PI * local) *
    Math.sin(
      2 * Math.PI * (plan.ripples * distance - plan.travel * progress) +
        plan.phase,
    );

  // A narrow drip leads below the toggle in the first half of the run.
  const drip =
    plan.drip *
    Math.exp(-((distance / 0.2) ** 2)) *
    Math.sin(Math.PI * clamp(progress / 0.5, 0, 1));

  return Math.max(0, fall + ripple + drip);
}

/** One `polygon()` for run progress `t`, with a fixed number of vertices. */
export function curtainPolygon(
  plan: CurtainPlan,
  t: number,
  points: number = CURTAIN_POINTS,
): string {
  const hem: string[] = [];
  // Right to left, so the outline runs clockwise from the top-left corner.
  for (let index = points; index >= 0; index -= 1) {
    const x = index / points;
    hem.push(`${round(x * 100)}% ${round(curtainHemDepth(plan, x, t))}%`);
  }
  return `polygon(0% 0%, 100% 0%, ${hem.join(', ')})`;
}

/** Evenly spaced keyframes, from fully hidden to fully covered. */
export function curtainKeyframes(
  plan: CurtainPlan,
  frames: number = CURTAIN_FRAMES,
  points: number = CURTAIN_POINTS,
): string[] {
  const steps = Math.max(1, Math.round(frames));
  return Array.from({ length: steps + 1 }, (_, index) =>
    curtainPolygon(plan, index / steps, points),
  );
}
