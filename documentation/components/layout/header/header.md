---
title: Header
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-11T00:00:00+07:00
---

Renders the sticky site header: the homepage [`SiteTitle`](title/site-title.md) hero, the reading-progress bar, the [`NavSearch`](search/nav-search.md) shell wrapping the main navigation, the mobile hamburger menu, and the [`PageFind`](search/page-find.md) search box.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/layout/header/Header.astro` |
| Data | [`src/data/setup.json`](../../../../src/data/setup.json) (site title), [`src/data/topnavigation.json`](../../../../src/data/topnavigation.json) (navigation items) |
| Tests | [`src/components/layout/header/Header.test.ts`](../../../../src/components/layout/header/Header.test.ts), [`src/utils/brand-morph.pure.test.ts`](../../../../src/utils/brand-morph.pure.test.ts) |
| Behaviour spec | [`Behaviour.spec.md`](../../../../src/components/layout/header/Behaviour.spec.md) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultTheme` | `StoredThemeMode` (`"dark" \| "light" \| "auto"`) | `"dark"` | Initial theme passed through to [`ThemeSelector`](theme/theme-selector.md) |
| `siteTitleId` | `string` | `"sitetitle-header"` | Stable `id` shared with [`SiteTitle`](title/site-title.md); used as the intersection-observer target that toggles the sticky brand state |
| `compact` | `boolean` | `false` | Passed to [`SiteTitle`](title/site-title.md) for the smaller reading-page masthead. `DefaultPage.astro` sets it from its `compactHeader` prop; single post pages opt in. `ContentPage.astro` has the same prop, which `/find/` uses. |

## Usage

```astro
---
import Header from '@components/layout/header/Header.astro';
---

<Header />
```

```astro
---
import Header from '@components/layout/header/Header.astro';
---

<Header defaultTheme="light" siteTitleId="site-title" />
```

## Behaviour

- Renders `<SiteTitle siteTitleId={siteTitleId} />` above a sticky `<header id="site-header">`.
- Determines the active navigation item via `findActive`/`isActive` from [`src/utils/navigation.ts`](../../../../src/utils/navigation.ts). Paths under `/tags/` or `/tag/` are treated as a special case: only the `/tags/` navigation item is marked active, regardless of the specific tag.
- Filters both top-level and child navigation items marked `devOnly` out of production builds, keeping them in `import.meta.env.DEV`.
- Logs a debug message (dev only) when no navigation item matches the current path.

### Sticky brand and reading progress

An inline script (`data-astro-rerun`, so it re-executes on every view-transition navigation) wires up:

- **Sticky brand state** — an `IntersectionObserver` watches the `SiteTitle` element (via `siteTitleId`). When it scrolls out of view, `#navbar-brand` removes its hidden accessibility state, and returns to the normal tab order. Without the wordmark hand-over, it also fades from `opacity-0` to `opacity-100` and slides in from `translateX(-6px)`. While the link is visually hidden, it keeps `aria-hidden="true"` and `tabindex="-1"` so keyboard and screen-reader users do not encounter a duplicate invisible home link. The viewport reading-progress bar (`progress--viewport-top`) is shown inside the sticky header's bottom edge, and `data-scrolled` is toggled on `#site-header` for a deeper box-shadow.
- **Wordmark hand-over** - a processed script (`initBrandMorph`, on `astro:page-load`) measures the large header logo and the navigation brand, computes the start translation, the start scale, and the scroll range with `brandMorph()` from [`src/utils/brand-morph.pure.ts`](../../../../src/utils/brand-morph.pure.ts), and writes them to `--brand-morph-x`, `--brand-morph-y`, `--brand-morph-scale`, `--brand-morph-start`, and `--brand-morph-end`. It then sets `data-brand-morph` on `#site-header` and the `SiteTitle` header. The range runs from the top of the `SiteTitle` header to the page offset where the navigation sticks. The `navbar-brand-morph` keyframes run on `animation-timeline: scroll(root)` with that range: the brand SVG starts moved and scaled onto the large logo (`transform-origin: 0 0`) and ends untransformed, so the brand follows the scroll position directly. It fades in over the first 0.1% of the range while the large logo fades out; both rules (`navbar-brand-morph` and `site-title-logo-handoff`) are in this component's global styles, so they always ship together (see [`SiteTitle`](title/site-title.md)). The SVG has `pointer-events: none`, so the large title link and its hover stay usable below it; the link keeps its hit area in the navigation. In the compact layout the brand region stays laid out before the title leaves view, absolutely positioned at the start of the row, so the controls row does not change. A `ResizeObserver` on both headers measures again after a size change; page swaps disconnect it. The hand-over applies only under `prefers-reduced-motion: no-preference` and `@supports (animation-timeline: scroll())`; otherwise the fade-in below applies. When a wordmark has no width (for example a hidden region), the script removes `data-brand-morph` and the fade-in applies too.
- **Reading-progress overlay** — the progress bar is absolutely positioned at the bottom of `#site-header`, so it does not add to the navigation's height, padding, or spacing. It uses `pointer-events: none`, so pointer hit-testing passes through to the top navigation underneath.
- **Mobile menu** — clicking `#hamburger-and-close` toggles `window.kdev.mobileOpen`, swapping the open/close icons and the `hidden`/`flex` classes on `#navigation-and-theme-select`. The toggle button is cloned and replaced on each `astro:after-swap` to drop stale listeners before re-binding. The open panel uses the opaque `--popover` surface (no backdrop blur), so page content never shows through behind the menu items.
- **Adaptive layout** - below a 48rem header container width at the current text size, the header uses compact controls. The brand and controls share one row when they fit; otherwise the controls wrap below the brand. The full brand remains available, with a line-break opportunity before the domain suffix. In compact layout, the scrolled brand uses 1rem text without its house icon or horizontal padding. At normal mobile text size, it shares one row with the three controls. The large title remains above the controls before scrolling, and the compact brand is hidden until the wordmark hand-over starts (or, without it, until that title leaves view). Controls remain at least 44px at normal text size.
- **Theme toggle placement** - the wide layout retains the approved corner field. Compact layouts hide the corner toggle and use the synchronised navigation-row control, including on first paint. Resizing or text enlargement can change the active layout.
- **Menu state and dismissal** - the button reports the current expanded state and swaps its icons. Closed compact navigation is inert and hidden from assistive technology. Escape dismisses it and restores focus to the button. Opening search also closes it. Reduced motion closes immediately; a timeout completes normal closing if no transition event arrives.
- **Panel placement** - the menu starts below the measured header height. Search aligns with the controls row, so a wrapped brand remains above it. Layout measurements update through the existing resize observer.
- **Cleanup** - page swaps abort header event listeners, clear pending menu work, and disconnect the sticky-brand observer.

### Reduced motion

Under `@media (prefers-reduced-motion: reduce)`, the wordmark hand-over does not run, the brand slide transform is removed (only an opacity transition remains) and the mobile-nav reveal animation is disabled.

## Extending

To add or remove a navigation entry, edit [`topnavigation.json`](../../../../src/data/topnavigation.json); each item is rendered by [`NavItem`](navigation/nav-item.md), which handles dropdown sub-items automatically when `children` is present.
