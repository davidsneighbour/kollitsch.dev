---
title: SiteTitle
tags: []
created: 2026-07-26T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders the large header title as the brand combination mark. On pointer hover the logo turns primary green, then stays as a faint green imprint blended into the header photo that grows out behind it. The header fades and lifts as the user scrolls past it, and the logo hands over to the brand in the sticky navigation.

## File locations

| Field | Value |
| --- | --- |
| Component | [`src/components/layout/header/title/SiteTitle.astro`](../../../../../src/components/layout/header/title/SiteTitle.astro) |
| Logo | [`BrandLogo`](../../../brand-logo.md) (geometry from `src/brand/kollitsch-brand/logo.master.svg`) |
| Data | [`src/data/brand-artwork.ts`](../../../../../src/data/brand-artwork.ts) (header photo for the hover reveal) |
| Tests | `src/test/layout/header/title/SiteTitle.spec.ts` (e2e) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `siteTitleId` | `string` | required | `id` applied to the outer `<header>`, used as a scroll or navigation anchor |
| `compact` | `boolean` | `false` | Less vertical padding for reading pages: `py-4 md:py-6` instead of `py-6 md:py-10`. The logo width does not change. |

## Usage

```astro
---
import SiteTitle from '@components/layout/header/title/SiteTitle.astro';
---

<SiteTitle siteTitleId="site-title" />
```

## Behaviour

The link to the homepage (`getHomepageUrl()`) contains the inline SVG combination mark with the accessible name `KOLLITSCH.dev`. The logo takes its colours from the `--logo-*` theme tokens. It never gets an image fill, tint, or per-glyph animation (brand guide, section 12.2). It fills the `wide` container (the same width as the footer); the height follows from the `viewBox`.

### Scroll exit

The outer `<header class="site-title-hero">` uses a scroll-driven `view(0px)` timeline (`animation-range: exit 0% exit 100%`) to run the `site-title-exit` keyframes: opacity to zero, `12px` upward, and a slight scale-down. The header uses `overflow: clip`, not `overflow: hidden`, because `hidden` establishes a scroll container that breaks `animation-timeline: view()`. The inset MUST stay `0px`: the default `auto` includes the `scroll-padding-top` of the page (`src/styles/theme.css`), and the logo would then be partly faded before anyone scrolls. See [Site title animations](../../../../theme/site-title.md).

### Wordmark hand-over

When `Header.astro` sets `data-brand-morph` and the `--brand-morph-start` and `--brand-morph-end` range on the header, the logo runs the `site-title-logo-handoff` keyframes on `animation-timeline: scroll(root)` over that range: it fades out over the first 0.1%, while the navigation brand takes its place and travels to the navigation (see [Header](../header.md)). The fade uses opacity, not visibility, so the link stays in the accessibility tree. It applies only under `prefers-reduced-motion: no-preference` and `@supports (animation-timeline: scroll())`. The rule and its keyframes live in the global styles of `Header.astro`, next to the navigation half of the hand-over, so both halves always ship in the same stylesheet; a stale or missing copy of one half would show two logos at once.

### Hover reveal (`@media (hover: hover) and (pointer: fine)`)

- **Background reveal**: `.site-title-hero::after` holds the header photo (`--headline-bg`). It starts at `clip-path: inset(22% 8% round 48px)` and `opacity: 0%`, and expands to `inset(0% round 0)` over 0.9 seconds (`cubic-bezier(0.785, 0.135, 0.15, 0.86)`), fading in over 0.35 seconds after a 0.1 second delay.
- **Green step**: `.site-title-link` sets `--logo-foreground`, `--logo-muted`, and `--logo-primary` to `--color-primary-600` in both themes. The SVG shapes transition `fill` and `stroke` over 0.35 seconds (`cubic-bezier(0.19, 1, 0.22, 1)`). This monochrome green state is the documented exception to brand guide section 12.2 (see `DESIGN.md`, "Brand Logo").
- **Faint imprint**: after the green has landed, `.site-title-link` drops to 15% opacity over 0.6 seconds (0.35 second delay), and `.site-title-layer` uses `mix-blend-mode: screen`, so the logo stays as a barely readable imprint in the photo. The blend applies only while hovered; on hover-out it switches off after 0.75 seconds (`transition-behavior: allow-discrete`), when the photo has closed. `.site-title-hero` has `isolation: isolate`, so the blend only sees the photo, also when reduced motion removes the scroll animation. `screen` has the lowest rendering cost of the candidate modes and the oldest browser support, and no filter is used. Browsers without `mix-blend-mode` show the logo at 15% opacity.
- **Stacking**: the `.site-title-layer` wrapper has `position: relative` and `z-index: 1`, above the photo (`z-index: 0`). The wrapper needs it, not the link, because the `wide` container classes (`isolate z-0`) make the wrapper its own stacking context.
- `.is-toggle-hover` (set by the theme toggle, see `Header.astro`) keeps the reveal open while the pointer is over the corner theme toggle.

### Reduced motion

Under `prefers-reduced-motion: reduce`, the scroll-exit animation and the wordmark hand-over are turned off and the hover transitions become short opacity-only `ease` transitions.

## Extending

To change the region the photo starts from, adjust `clip-path: inset(...)` on `.site-title-hero::after`. To change the logo itself, change `src/brand/kollitsch-brand/` and follow its guide; do not edit the SVG in the component.
