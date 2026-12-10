/**
 * Geometry for the scroll-linked wordmark hand-over: the large header
 * wordmark (`SiteTitle.astro`) turns into the small navigation wordmark
 * (`#navbar-brand` in `Header.astro`) while the page scrolls.
 *
 * The navigation wordmark carries the animation. At the start of the
 * scroll range it is moved and scaled onto the header wordmark; at the end
 * it is at its own place, untransformed. Because the navigation scrolls
 * with the page until it sticks, a linear interpolation of the transform
 * gives a straight, linear path in the viewport.
 */

/** A box in page coordinates (viewport rectangle plus scroll offset), in px. */
export interface PageBox {
  left: number;
  top: number;
  width: number;
}

export interface BrandMorphInput {
  /** The header wordmark, without its scroll animation. */
  hero: PageBox;
  /**
   * The navigation wordmark, without its animation, at its place in the
   * page flow (the navigation is sticky, so measure it relative to the
   * navigation and add the navigation's unstuck page offset).
   */
  brand: PageBox;
  /** Page offset of the header's top edge: the scroll range starts here. */
  rangeStart: number;
  /** Page offset at which the navigation sticks: the scroll range ends here. */
  rangeEnd: number;
}

export interface BrandMorph {
  /** Start translation, applied with `transform-origin: 0 0`, in px. */
  x: number;
  y: number;
  /** Start scale, so the navigation wordmark covers the header wordmark. */
  scale: number;
  /** Scroll range, in px from the top of the page. */
  start: number;
  end: number;
}

/**
 * Compute the start transform and scroll range of the wordmark hand-over.
 * Returns `null` when the measured boxes cannot give a usable animation
 * (a hidden wordmark, or an empty scroll range), so the caller keeps the
 * plain fade-in.
 *
 * Until the navigation sticks, both wordmarks scroll with the page, so the
 * difference of their page offsets is the start translation at any scroll
 * position before the range starts.
 */
export function brandMorph(input: BrandMorphInput): BrandMorph | null {
  const { hero, brand, rangeStart, rangeEnd } = input;
  const values = [
    hero.left,
    hero.top,
    hero.width,
    brand.left,
    brand.top,
    brand.width,
    rangeStart,
    rangeEnd,
  ];
  if (!values.every(Number.isFinite)) {
    return null;
  }
  if (hero.width <= 0 || brand.width <= 0 || rangeEnd <= rangeStart) {
    return null;
  }

  return {
    end: round(rangeEnd),
    scale: round(hero.width / brand.width, 4),
    start: round(rangeStart),
    x: round(hero.left - brand.left),
    y: round(hero.top - brand.top),
  };
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
