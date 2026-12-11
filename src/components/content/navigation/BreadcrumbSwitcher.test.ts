// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import {
  getSwitcherScrollOffset,
  getSwitcherShift,
  getSwitcherSpace,
  splitSwitcherItems,
} from './breadcrumb-switcher.ts';

describe('BreadcrumbSwitcher component', () => {
  let src: string;

  const load = async () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    src = await fs.readFile(path.join(dir, 'BreadcrumbSwitcher.astro'), 'utf8');
  };

  it('exports the required Props and BreadcrumbSwitcherItem shapes', async () => {
    await load();
    expect(src).toContain('export interface BreadcrumbSwitcherItem');
    expect(src).toContain('export interface Props');
    expect(src).toContain('items: BreadcrumbSwitcherItem[];');
    expect(src).toContain('currentId: string;');
    expect(src).toContain('ariaLabel: string;');
    expect(src).toContain('isCurrentPage?: boolean;');
  });

  it('splits items into above/below lists with the shared helper', async () => {
    await load();
    expect(src).toContain(
      'const { above, below } = splitSwitcherItems(items, currentId);',
    );
  });

  it('limits each sibling item to two lines and keeps the full title available', async () => {
    await load();
    expect(
      src.match(/<span class="line-clamp-2" set:html=\{item\.label\} \/>/g),
    ).toHaveLength(2);
    expect(src.match(/title=\{stripHtmlTags\(item\.label\)\}/g)).toHaveLength(
      2,
    );
  });

  it('caps both lists by the free space that the script measures', async () => {
    await load();
    expect(
      src.match(
        /max-h-\[min\(55vh,32rem,var\(--breadcrumb-switcher-space,100vh\)\)\]/g,
      ),
    ).toHaveLength(2);
    expect(src).toContain("document.getElementById('site-header')");
    expect(src).toContain('fitLists(el, true);');
    expect(src).toContain('fitLists(el, false);');
  });

  it('degrades to a plain link with no toggle/panel when there are no siblings', async () => {
    await load();
    expect(src).toContain('const hasSwitcher = items.length > 1;');
    expect(src).toContain('{hasSwitcher && (');
  });

  it('always renders the unchanged link so the breadcrumb works without JS', async () => {
    await load();
    expect(src).toContain('<a\n    href={href}');
    expect(src).toContain("aria-current={isCurrentPage ? 'page' : undefined}");
  });

  it('renders a disclosure toggle with correct ARIA wiring, not menu semantics', async () => {
    await load();
    expect(src).toContain('data-breadcrumb-switcher-toggle');
    expect(src).toContain('aria-expanded="false"');
    expect(src).toContain('aria-controls={panelId}');
    expect(src).not.toContain('role="menu"');
  });

  it('renders sibling items as a real link list with stripped-HTML aria-labels', async () => {
    await load();
    expect(src).toContain('data-breadcrumb-switcher-item');
    expect(src).toContain('aria-label={`Go to ${stripHtmlTags(item.label)}`}');
  });

  it('registers click/keyboard handling on astro:page-load with a body-level dismiss guard', async () => {
    await load();
    expect(src).toContain(
      "document.addEventListener('astro:page-load', initBreadcrumbSwitchers)",
    );
    expect(src).toContain('data-breadcrumb-switcher-dismiss-init');
  });

  it('closes other open switchers before opening one, so only one is open at a time', async () => {
    await load();
    expect(src).toContain("'[data-breadcrumb-switcher].open'");
    expect(src).toContain('if (other !== el) closeSwitcher(other);');
  });

  it('supports Escape, ArrowUp/ArrowDown, Home, and End inside an open switcher', async () => {
    await load();
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain("e.key === 'ArrowDown'");
    expect(src).toContain("e.key === 'ArrowUp'");
    expect(src).toContain("e.key === 'Home'");
    expect(src).toContain("e.key === 'End'");
  });

  it('respects prefers-reduced-motion by collapsing the transition and dropping the translate, matching the codebase-wide convention', async () => {
    await load();
    expect(src).toContain('@media (prefers-reduced-motion: reduce)');
    expect(src).toContain('transition-duration: 0.01ms;');
    expect(src).toContain('transform: none;');
  });

  it('gives the toggle at least a 24 px box (WCAG 2.2 SC 2.5.8)', async () => {
    await load();
    expect(src).toMatch(/min-h-6 min-w-6[^"]*items-center justify-center/);
  });
});

describe('splitSwitcherItems', () => {
  const item = (id: string) => ({ id });
  const items = ['2026', '2025', '2024', '2023'].map(item);

  it('puts newer items above and older items below the current item', () => {
    expect(splitSwitcherItems(items, '2025')).toEqual({
      above: [item('2026')],
      below: [item('2024'), item('2023')],
    });
  });

  it('gives no upper list when the current item is the newest', () => {
    expect(splitSwitcherItems(items, '2026')).toEqual({
      above: [],
      below: [item('2025'), item('2024'), item('2023')],
    });
  });

  it('gives no lower list when the current item is the oldest', () => {
    expect(splitSwitcherItems(items, '2023')).toEqual({
      above: [item('2026'), item('2025'), item('2024')],
      below: [],
    });
  });

  it('gives two empty lists for a single item (a year with one post)', () => {
    expect(
      splitSwitcherItems([item('2026/only-post')], '2026/only-post'),
    ).toEqual({ above: [], below: [] });
  });

  it('gives two empty lists when the current item is unknown', () => {
    expect(splitSwitcherItems(items, '1999')).toEqual({ above: [], below: [] });
  });
});

describe('getSwitcherSpace', () => {
  it('measures above from the sticky header and below from the viewport bottom', () => {
    expect(
      getSwitcherSpace({
        gap: 8,
        topInset: 64,
        triggerBottom: 224,
        triggerTop: 200,
        viewportHeight: 800,
      }),
    ).toEqual({ above: 128, below: 568 });
  });

  it('ignores a header that has scrolled out of view (negative bottom)', () => {
    expect(
      getSwitcherSpace({
        gap: 8,
        topInset: -40,
        triggerBottom: 124,
        triggerTop: 100,
        viewportHeight: 800,
      }).above,
    ).toBe(92);
  });

  it('never returns negative space when the trigger is under the header or below the fold', () => {
    expect(
      getSwitcherSpace({
        gap: 8,
        topInset: 64,
        triggerBottom: 900,
        triggerTop: 40,
        viewportHeight: 800,
      }),
    ).toEqual({ above: 0, below: 0 });
  });
});

describe('getSwitcherScrollOffset', () => {
  it('does not scroll when both lists have enough room', () => {
    expect(
      getSwitcherScrollOffset({
        neededAbove: 120,
        neededBelow: 120,
        space: { above: 200, below: 400 },
      }),
    ).toBe(0);
  });

  it('scrolls up by the missing height when the upper list is too short', () => {
    expect(
      getSwitcherScrollOffset({
        neededAbove: 120,
        neededBelow: 120,
        space: { above: 20, below: 600 },
      }),
    ).toBe(-100);
  });

  it('scrolls down by the missing height when the lower list is too short', () => {
    expect(
      getSwitcherScrollOffset({
        neededAbove: 120,
        neededBelow: 120,
        space: { above: 600, below: 50 },
      }),
    ).toBe(70);
  });

  it('only scrolls as far as the other list can spare', () => {
    expect(
      getSwitcherScrollOffset({
        neededAbove: 120,
        neededBelow: 120,
        space: { above: 20, below: 150 },
      }),
    ).toBe(-30);
  });

  it('does not scroll when both lists are too short', () => {
    expect(
      getSwitcherScrollOffset({
        neededAbove: 120,
        neededBelow: 120,
        space: { above: 50, below: 50 },
      }),
    ).toBe(0);
  });

  it('treats a missing list as needing no room', () => {
    expect(
      getSwitcherScrollOffset({
        neededAbove: 0,
        neededBelow: 120,
        space: { above: 0, below: 40 },
      }),
    ).toBe(0);
    expect(
      getSwitcherScrollOffset({
        neededAbove: 120,
        neededBelow: 0,
        space: { above: 10, below: 300 },
      }),
    ).toBe(-110);
  });
});

describe('getSwitcherShift', () => {
  it('does not move a list that fits', () => {
    expect(
      getSwitcherShift({ gap: 8, left: 20, right: 300, viewportWidth: 320 }),
    ).toBe(0);
  });

  it('moves a list left by the amount it sticks out on the right', () => {
    expect(
      getSwitcherShift({ gap: 8, left: 150, right: 400, viewportWidth: 320 }),
    ).toBe(-88);
  });

  it('never moves a list past the left edge', () => {
    expect(
      getSwitcherShift({ gap: 8, left: 40, right: 400, viewportWidth: 320 }),
    ).toBe(-32);
  });

  it('does not move a list that already touches the left edge', () => {
    expect(
      getSwitcherShift({ gap: 8, left: 8, right: 400, viewportWidth: 320 }),
    ).toBe(0);
  });
});
