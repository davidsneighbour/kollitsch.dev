/**
 * Pure helpers for `BreadcrumbSwitcher.astro`. They hold the logic that
 * decides which siblings go above and below the trigger, and how much
 * vertical space each sibling list may use, so it can be unit-tested
 * without a browser.
 */

export interface SwitcherSplit<TItem> {
  above: TItem[];
  below: TItem[];
}

/**
 * Splits sibling items (sorted newest first) around the current item. Newer
 * items go into `above`, older items into `below`. The current item itself
 * is in neither list, because the trigger link already represents it. An
 * unknown `currentId` gives two empty lists.
 */
export function splitSwitcherItems<TItem extends { id: string }>(
  items: readonly TItem[],
  currentId: string,
): SwitcherSplit<TItem> {
  const activeIndex = items.findIndex((item) => item.id === currentId);
  if (activeIndex < 0) return { above: [], below: [] };

  return {
    above: items.slice(0, activeIndex),
    below: items.slice(activeIndex + 1),
  };
}

export interface SwitcherSpaceInput {
  /** Top edge of the trigger, in viewport pixels. */
  triggerTop: number;
  /** Bottom edge of the trigger, in viewport pixels. */
  triggerBottom: number;
  /** Height of the viewport, in pixels. */
  viewportHeight: number;
  /** Bottom edge of the sticky header (0 when no header covers the top). */
  topInset: number;
  /** Space to keep free between a list and the edge it faces. */
  gap: number;
}

export interface SwitcherSpace {
  above: number;
  below: number;
}

/**
 * Returns the free vertical space above the trigger (below the sticky
 * header) and below the trigger (above the viewport bottom). Never negative.
 */
export function getSwitcherSpace({
  triggerTop,
  triggerBottom,
  viewportHeight,
  topInset,
  gap,
}: SwitcherSpaceInput): SwitcherSpace {
  return {
    above: Math.max(0, triggerTop - Math.max(0, topInset) - gap),
    below: Math.max(0, viewportHeight - triggerBottom - gap),
  };
}

export interface SwitcherShiftInput {
  /** Left edge of the unshifted list, in viewport pixels. */
  left: number;
  /** Right edge of the unshifted list, in viewport pixels. */
  right: number;
  /** Width of the viewport without the scrollbar, in pixels. */
  viewportWidth: number;
  /** Space to keep free between the list and the viewport edge. */
  gap: number;
}

/**
 * Returns how many pixels to move a list horizontally so that it stays
 * inside the viewport. A list that sticks out on the right moves left, but
 * never past the left edge. Returns 0 when the list already fits.
 */
export function getSwitcherShift({
  left,
  right,
  viewportWidth,
  gap,
}: SwitcherShiftInput): number {
  const overflowRight = right - (viewportWidth - gap);
  if (overflowRight <= 0) return 0;

  const roomLeft = Math.max(0, left - gap);
  const shift = Math.min(overflowRight, roomLeft);
  return shift > 0 ? -shift : 0;
}

export interface SwitcherScrollInput {
  space: SwitcherSpace;
  /** Smallest useful height of the upper list (0 when it does not exist). */
  neededAbove: number;
  /** Smallest useful height of the lower list (0 when it does not exist). */
  neededBelow: number;
}

/**
 * Returns how far to scroll the page (as for `window.scrollBy`) so that both
 * lists get at least their smallest useful height. A negative value scrolls
 * up, which gives the upper list more room. The page only scrolls as far as
 * the other list can spare, so fixing one list never cuts the other one.
 * Returns 0 when nothing needs to move or nothing can move.
 */
export function getSwitcherScrollOffset({
  space,
  neededAbove,
  neededBelow,
}: SwitcherScrollInput): number {
  const missingAbove = Math.max(0, neededAbove - space.above);
  const missingBelow = Math.max(0, neededBelow - space.below);

  if (missingAbove > 0 && missingBelow === 0) {
    const shift = Math.min(missingAbove, space.below - neededBelow);
    return shift > 0 ? -shift : 0;
  }

  if (missingBelow > 0 && missingAbove === 0) {
    const shift = Math.min(missingBelow, space.above - neededAbove);
    return shift > 0 ? shift : 0;
  }

  return 0;
}
