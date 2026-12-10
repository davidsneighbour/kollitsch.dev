---
title: ThemeSelector
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-10T00:00:00+07:00
---

Renders a light/dark theme toggle button as a custom element, backed by a shared theme manager that persists the choice to `localStorage` and reacts to the light or dark preference of the operating system.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/layout/header/theme/ThemeSelector.astro` |
| Data | none |
| Tests | [`src/components/layout/header/theme/ThemeSelector.test.ts`](../../../../../src/components/layout/header/theme/ThemeSelector.test.ts), [`src/test/layout/header/theme/ThemeSelector.spec.ts`](../../../../../src/test/layout/header/theme/ThemeSelector.spec.ts) |
| Curtain geometry | [`src/utils/theme-curtain.pure.ts`](../../../../../src/utils/theme-curtain.pure.ts) ([tests](../../../../../src/utils/theme-curtain.pure.test.ts)) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultTheme` | `StoredThemeMode` (`"dark" \| "light" \| "auto"`) | `"dark"` | Theme applied when no theme is yet stored in `localStorage` |

## Usage

```astro
---
import ThemeSelector from '@components/layout/header/theme/ThemeSelector.astro';
---

<ThemeSelector defaultTheme="dark" />
```

## Behaviour

### Theme manager

An inline, `data-astro-rerun` script defines a singleton theme manager on `window.kdev.theme` (created once, reused across view-transition navigations). It:

- Reads/writes the theme (`"light" | "dark" | "auto"`) to `localStorage` under the key `kdev-theme`, falling back to an in-memory no-op store when `localStorage` is unavailable.
- Tracks the light or dark preference of the operating system via `matchMedia("(prefers-color-scheme: dark)")` and re-applies the resolved theme whenever it changes.
- On apply, sets `data-theme` and `data-code-theme` (`"dracula"` for dark, `"light-plus"` for light) on `<html>`, sets `style.colorScheme`, and dispatches a `theme-changed` `CustomEvent` with `{ defaultTheme, resolvedTheme, systemTheme, theme }`.
- Runs `theme.setTheme(theme.getTheme())` once on script load, and again on every `astro:after-swap`, so the theme survives view-transition navigations.

### `<theme-selector>` custom element

Registers a `theme-selector` custom element with a `customElements.get` guard whose `connectedCallback` renders a `<button role="switch">` with an inline sun/moon SVG icon. Clicking the button cycles between `"light"` and `"dark"` (not `"auto"`) via `nextTheme()`, and calls `theme.setTheme()`. The element listens for `theme-changed` to keep its `aria-checked` and `aria-label` (`"Switch to light theme"` / `"Switch to dark theme"`) in sync, and removes the listener in `disconnectedCallback`.

### Icon animation

The sun/moon SVG morphs via CSS: `.theme-toggle-icon` rotates 180 degrees in dark mode, `.theme-toggle-rays` shrink and fade out, and `.theme-toggle-cutout` slides in to turn the circle into a crescent. The cutout is a shape inside an SVG `<mask>` on the body circle, not a circle painted in the page background, so the crescent reads correctly on any surface (the page corner or the mobile navigation bar). Each instance gets its own mask id (`theme-toggle-mask-<n>`), because several selectors can render on one page. All transitions collapse to `0.01ms` under `@media (prefers-reduced-motion: reduce)`. The button deliberately has no hover/active scale ("pressed button") effect, since it visually conflicts with the icon's own morph animation.

When the selector is mounted in the fixed header corner, `Header.astro` expands the button to the full 8rem corner shell and uses `clip-path` to keep the resting hit area small. The hover and focus halo intentionally grows beyond the icon area and may widen into the header while the page is at the top. Do not shrink the actual `.theme-toggle` box to the resting circle; doing so clips the radial fade and removes the established header interaction.

### Theme curtain

Selecting the toggle does not swap the theme at once. The new theme falls over the page like a curtain, from the top to the bottom, and starts at the toggle that was clicked.

- `nextTheme()` passes the theme update to `window.kdev.themeCurtain(update, origin)`, with the toggle icon as the origin. If the function is not defined yet, the theme changes at once.
- A bundled script defines `window.kdev.themeCurtain`. It calls `update()` directly when the browser has no `document.startViewTransition`, when `prefers-reduced-motion: reduce` matches, or when the tab is hidden.
- In all other cases it sets `data-theme-curtain` on `<html>`, runs `update()` inside a view transition, and animates `clip-path` on `::view-transition-new(root)` with the Web Animations API. When the transition ends, it removes the attribute.
- While `data-theme-curtain` is set, a global style removes all named view transitions (`view-transition-name: none`) and the default root cross-fade, so only the curtain moves.
- `src/utils/theme-curtain.pure.ts` makes the geometry. `createCurtainPlan()` picks new random values for each theme switch: wave height, wave count, drip size, travel, phase, spread, and a duration from 0.9 to 1.1 seconds. `curtainKeyframes()` turns the plan into 29 `polygon()` frames with 48 points on the lower edge. The browser interpolates between the frames, so no script runs per frame.
- The lower edge reaches the toggle first, spreads to the sides, and has a rounded drip below the toggle early in the fall. It overshoots the viewport bottom at the end, so the last frame covers the whole page.

The timing token is `theme-curtain-transition` in `DESIGN.md`.

## Extending

To add a third selectable state (for example exposing `"auto"` directly in the toggle), extend the `this.themes` array in the custom element and adjust `nextTheme()`'s cycling logic; the theme manager itself already supports `"auto"` end-to-end.
