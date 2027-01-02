---
version: alpha
name: KOLLITSCH.dev*
description: Digital garden, blog, and web-development reference for Patrick Kollitsch
colors:
  # Primary / brand - the single interactive accent hue (green-based `primary-*` scale)
  primary: "oklch(72.3% 0.219 149.579deg)"
  primary-hover: "oklch(52.7% 0.154 150.069deg)"
  # Link pair - dark green shifts toward brighter green on hover
  link: "oklch(52.7% 0.154 150.069deg)"
  link-hover: "oklch(62.7% 0.194 149.214deg)"
  # Dark-mode link pair - brighter greens for AA contrast on dark surfaces
  link-dark: "oklch(62.7% 0.194 149.214deg)"
  link-dark-hover: "oklch(79.2% 0.209 151.711deg)"
  # Surfaces (light / dark) - Tailwind's `olive` scale (v4.2+), not `gray`
  surface: "oklch(98.8% 0.003 106.5deg)"
  surface-dark: "oklch(15.3% 0.006 107.1deg)"
  surface-raised: "#ffffff"
  surface-raised-dark: "oklch(14.8% 0.004 107.1deg)"
  # Text - `grey-*` scale (sourced from Tailwind's `mist`, a blue-leaning
  # neutral), mapped once for both light and dark mode - not redefined per theme
  on-surface: "oklch(45% 0.017 213.2deg)"
  on-surface-dark: "oklch(92.5% 0.005 214.3deg)"
  on-surface-muted: "oklch(56% 0.021 213.5deg)"
  heading-dark: "oklch(72.3% 0.219 149.579deg)"
  heading-link-underline-dark: "oklch(52.7% 0.154 150.069deg)"
  # Structural
  border: "oklch(92.5% 0.005 214.3deg)"
  border-dark: "oklch(37.8% 0.015 216deg)"
  # Semantic
  error: "oklch(57.7% 0.245 27.325deg)"
  # Semantic state tokens (danger/warning/success/information) - independent
  # of the primary/grey palette, used for feedback UI (alerts, validation)
  danger: "oklch(57.7% 0.245 27.325deg)"
  danger-dark: "oklch(63.7% 0.237 25.331deg)"
  warning: "oklch(66.6% 0.179 58.318deg)"
  warning-dark: "oklch(82.8% 0.189 84.429deg)"
  success: "oklch(62.7% 0.194 149.214deg)"
  success-dark: "oklch(79.2% 0.209 151.711deg)"
  information: "oklch(58.8% 0.158 241.966deg)"
  information-dark: "oklch(74.6% 0.16 232.661deg)"
  code-highlight: "oklch(72.3% 0.219 149.579deg)"
  draft-badge-background: "oklch(44.8% 0.119 151.328deg)"
  tag-badge-green-50: "oklch(98.2% 0.018 155.826deg)"
  tag-badge-green-100: "oklch(96.2% 0.044 156.743deg)"
  tag-badge-green-300: "oklch(87.1% 0.15 154.449deg)"
  tag-badge-green-400: "oklch(79.2% 0.209 151.711deg)"
  tag-badge-green-600: "oklch(62.7% 0.194 149.214deg)"
  tag-badge-green-700: "oklch(52.7% 0.154 150.069deg)"
  tag-badge-green-950: "oklch(26.6% 0.065 152.934deg)"
  pagination-inactive-dark: "oklch(87.2% 0.007 219.6deg)"
  colophon-watermark: "oklch(96.6% 0.005 106.5deg)"
  colophon-watermark-hover: "oklch(93% 0.007 106.5deg)"
  colophon-watermark-dark: "oklch(22.8% 0.013 107.4deg)"
  colophon-watermark-dark-hover: "oklch(28.6% 0.016 107.4deg)"
  # Colophon hover spectrum - the only non-primary hues outside semantic
  # states, allowed solely in the footer colophon hover (see "Footer
  # Colophon Watermark"). Values are Tailwind red-500, orange-500,
  # yellow-400, primary-500, sky-500, blue-500, and violet-500.
  colophon-spectrum-red: "oklch(63.7% 0.237 25.331deg)"
  colophon-spectrum-orange: "oklch(70.5% 0.213 47.604deg)"
  colophon-spectrum-yellow: "oklch(85.2% 0.199 91.936deg)"
  colophon-spectrum-green: "oklch(72.3% 0.219 149.579deg)"
  colophon-spectrum-sky: "oklch(68.5% 0.169 237.323deg)"
  colophon-spectrum-blue: "oklch(62.3% 0.214 259.815deg)"
  colophon-spectrum-violet: "oklch(60.6% 0.25 292.717deg)"
  # Brand logo palette roles - from src/brand/kollitsch-brand/palette.json,
  # used only inside the logo SVGs (see "Brand Logo")
  logo-foreground: "#171717"
  logo-muted: "#737373"
  logo-primary: "#16812E"
  logo-foreground-dark: "#FFFFFF"
  logo-muted-dark: "#A3A3A3"
  logo-primary-dark: "#28B840"
typography:
  h1:
    fontFamily: "Changa One"
    fontSize: 2.25rem
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0em
    fontFeature: normal
  h2:
    fontFamily: "Changa One"
    fontSize: 2.25rem
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0em
  h3:
    fontFamily: "Changa One"
    fontSize: 1.875rem
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: 0em
  body-xl:
    fontFamily: "Exo 2 Variable"
    fontSize: 1.5rem
    fontWeight: 300
    lineHeight: 1.6
    letterSpacing: 0em
    fontVariation: "'wght' 300"
  body-lg:
    fontFamily: "Exo 2 Variable"
    fontSize: 1.25rem
    fontWeight: 300
    lineHeight: 1.6
    letterSpacing: 0em
    fontVariation: "'wght' 300"
  body-md:
    fontFamily: "Exo 2 Variable"
    fontSize: 1rem
    fontWeight: 300
    lineHeight: 1.6
    letterSpacing: 0em
    fontVariation: "'wght' 300"
  body-sm:
    fontFamily: "Exo 2 Variable"
    fontSize: 0.875rem
    fontWeight: 300
    lineHeight: 1.6
    letterSpacing: 0em
    fontVariation: "'wght' 300"
  code:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0em
  code-sm:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0em
  label:
    fontFamily: "Exo 2 Variable"
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0em
  label-sm:
    fontFamily: "Exo 2 Variable"
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0em
rounded:
  sm: 2px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
spacing:
  none: 0px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 64px
  content-max: 1024px
  cta-max: 672px
  page-px: 24px
  footer-mobile-target: 44px
  header-mobile-height: 56px
  documentation-nav-indent: 12px
  documentation-nav-deep-indent: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-dark}"
    rounded: "{rounded.md}"
    padding: 12px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  prose-link:
    textColor: "{colors.link}"
  prose-link-hover:
    textColor: "{colors.link-hover}"
  prose-link-dark:
    textColor: "{colors.link-dark}"
  prose-link-dark-hover:
    textColor: "{colors.link-dark-hover}"
  pagination-inactive:
    textColor: "{colors.on-surface}"
  pagination-inactive-dark:
    textColor: "{colors.pagination-inactive-dark}"
  prose-heading:
    textColor: "inherit"
  heading-dark:
    textColor: "{colors.heading-dark}"
  heading-link-dark:
    textColor: "{colors.heading-dark}"
  heading-link-dark-hover:
    textColor: "{colors.heading-link-underline-dark}"
  card:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.lg}"
    padding: 24px
  card-dark:
    backgroundColor: "{colors.surface-raised-dark}"
    rounded: "{rounded.lg}"
    padding: 24px
  card-image:
    rounded: "{rounded.lg}"
    padding: "{spacing.none}"
  caption:
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label}"
  color-grid:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  color-grid-dark:
    backgroundColor: "{colors.surface-raised-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  colophon-watermark:
    textColor: "{colors.colophon-watermark}"
    typography: "{typography.h1}"
  colophon-watermark-hover:
    textColor: "{colors.colophon-watermark-hover}"
  colophon-watermark-dark:
    textColor: "{colors.colophon-watermark-dark}"
    typography: "{typography.h1}"
  colophon-watermark-dark-hover:
    textColor: "{colors.colophon-watermark-dark-hover}"
  draft-badge:
    backgroundColor: "{colors.draft-badge-background}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    typography: "{typography.label-sm}"
  post-date-badge:
    backgroundColor: "{colors.draft-badge-background}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    typography: "{typography.label-sm}"
  tag-badge:
    rounded: "{rounded.md}"
    typography: "{typography.label-sm}"
  tag-badge-green:
    backgroundColor: "{colors.tag-badge-green-50}"
    textColor: "{colors.tag-badge-green-700}"
    rounded: "{rounded.md}"
    typography: "{typography.label-sm}"
  tag-badge-green-hover:
    backgroundColor: "{colors.tag-badge-green-100}"
  tag-badge-green-focus:
    textColor: "{colors.tag-badge-green-600}"
  tag-badge-green-dark:
    backgroundColor: "{colors.tag-badge-green-950}"
    textColor: "{colors.tag-badge-green-300}"
    rounded: "{rounded.md}"
    typography: "{typography.label-sm}"
  tag-badge-green-dark-focus:
    textColor: "{colors.tag-badge-green-400}"
  inline-code:
    backgroundColor: "{colors.code-highlight}"
    rounded: "{rounded.sm}"
    typography: "{typography.code-sm}"
  input-error:
    textColor: "{colors.error}"
  state-danger:
    textColor: "{colors.danger}"
  state-danger-dark:
    textColor: "{colors.danger-dark}"
  state-warning:
    textColor: "{colors.warning}"
  state-warning-dark:
    textColor: "{colors.warning-dark}"
  state-success:
    textColor: "{colors.success}"
  state-success-dark:
    textColor: "{colors.success-dark}"
  state-information:
    textColor: "{colors.information}"
  state-information-dark:
    textColor: "{colors.information-dark}"
  source-code-badge:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
    typography: "{typography.code-sm}"
  source-code-badge-dark:
    textColor: "{colors.on-surface-dark}"
    borderColor: "{colors.border-dark}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  source-code-badge-hover:
    backgroundColor: "{colors.surface}"
  code-playground:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  code-playground-pane:
    rounded: "{rounded.md}"
  post-preview-transition:
    duration: "420ms"
    easing: "cubic-bezier(0.19, 1, 0.22, 1)"
    rounded: "{rounded.lg}"
  nav-search-panel-transition:
    duration: "300ms"
    easing: "cubic-bezier(0.19, 1, 0.22, 1)"
  footer-uptime-digit-transition:
    duration: "400ms"
    easing: "cubic-bezier(0.19, 1, 0.22, 1)"
  footer-mark-transition:
    duration: "900ms"
    easing: "cubic-bezier(0.19, 1, 0.22, 1)"
  theme-curtain-transition:
    duration: "1000ms"
    easing: "cubic-bezier(0.65, 0, 0.35, 1)"
  scrollbar:
    thumbColor: "{colors.primary}"
    thumbHoverColor: "{colors.link}"
  documentation-sidebar-nested-list:
    padding: "{spacing.documentation-nav-indent}"
  documentation-sidebar-deep-nested-list:
    padding: "{spacing.documentation-nav-deep-indent}"
  footer-author-avatar:
    rounded: "0 {rounded.full} {rounded.full} 0"
  video-embed-play-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-dark}"
    rounded: "{rounded.xl}"
  theme-toggle-corner:
    width: "8rem"
    height: "8rem"
    size: "1.5rem"
    padding: "1.75rem"
    rounded: "{rounded.full}"
  animated-rule:
    thickness: "2px"
    startScale: 0.4
    duration: "600ms"
    easing: "cubic-bezier(0.165, 0.84, 0.44, 1)"
---

# KOLLITSCH.dev* Design System

## Overview

**Technical editorial** with a restrained personality. The site serves as a developer's digital garden - half personal blog, half living web-development reference - aimed at an audience that appreciates density, precision, and the occasional bit of wit. It is built from Koh Samui, Thailand, and the design echoes that contradiction: deeply technical but unhurried.

The visual language is built around three constraints:

1. A **single, blue-leaning neutral grey palette** (`grey-*`, sourced from Tailwind's `mist` scale) as the base for text, borders, and structural chrome - one scale for both light and dark mode, not a separate warm/cool pair.
2. A **single accent pair** (a green primary shifting to a darker or lighter tone on hover, depending on theme) that signals every interactive element without overwhelming the content.
3. **Variable-weight typography** that can express both the weight of a technical headline and the lightness of body prose without switching families.

The overriding aesthetic is **engineered lightness**: generous line heights, minimal corner radii, no decorative shadows - hierarchy is achieved through tone, scale, and spacing rather than visual ornament.

<!-- vale DNBWriting.Spelling = NO -->
## Colors
<!-- vale DNBWriting.Spelling = YES -->

The palette keeps its emotional range narrow on purpose. Two token families cover everything: `primary-*` (green, brand/interactive) and `grey-*` (blue-leaning neutral, structure and text). Every component reaches for one of these two semantic families - never a raw Tailwind colour name, and never orange or red as an accent. The only exception is the hover spectrum of the footer colophon (see "Footer Colophon Watermark").

Local visual decisions stay local. Global design decisions are tokens. Use `primary-*` and `grey-*` directly at the lowest practical component or element level. Create an additional semantic token only when the value represents a genuinely site-wide semantic role, is deliberately shared by multiple independent consumers, or must cross a boundary where Tailwind classes cannot be used. Do not create a global CSS variable merely to avoid writing a Tailwind utility in a component.

* **Primary (`oklch(72.3% 0.219 149.579deg)`, `primary-500`):** A saturated green. Used for primary calls to action (as `primary-800`, a darker/stronger fill against either surface), inline links on hover. One accent, used consistently.
* **Primary Hover (`oklch(52.7% 0.154 150.069deg)`, `primary-700`):** A darker shade than the light-mode link/primary rest colour, giving a visible but subtle shift on hover without a color-family jump.
* **Link (`oklch(52.7% 0.154 150.069deg)`, `primary-700`):** Darker green for inline prose links, dark enough to read against the light surface without needing a separate hue from the brand primary.
* **Link Hover (`oklch(62.7% 0.194 149.214deg)`, `primary-600`):** Shifts to a brighter green on hover - lighter and more vivid than the rest state.
* **Link Dark (`oklch(62.7% 0.194 149.214deg)`, `primary-600`):** Brighter green for links on dark surfaces. The light-mode link colour is intentionally too dark for `surface-dark`, so dark mode uses this AA-safe pair instead of inheriting the global light-mode colour.
* **Link Dark Hover (`oklch(79.2% 0.209 151.711deg)`, `primary-400`):** Brighter green hover for links on dark surfaces, preserving contrast in dark mode.
* **Surface / Surface Dark:** Warm off-white (`oklch(98.8%)`) in light mode, near-black (`oklch(15.3%)`) in dark mode - Tailwind's `olive` scale. The warmth is intentional - pure white and pure black feel too harsh for long-form reading.
* **On-Surface / On-Surface Dark:** `oklch(45%)` mid-grey for light mode body text; `oklch(92.5%)` for dark mode - both `grey-*` steps sourced from `mist`. Both pass WCAG AA against their respective surfaces.
* **Border:** A whisper-light `oklch(92.5%)` in light mode and `oklch(37.8%)` in dark mode, both `grey-*`/`mist` steps. Borders define without asserting.
* **Code Highlight:** Primary-500 at 10% opacity (`oklch(72.3%)`) as the inline code chip background - visually distinct from prose without introducing a new colour family, and the same value in both themes since it's a self-contained tint rather than page-background text.
* **Syntax Highlighting (out of scope):** Token colours inside highlighted code blocks come from third-party editor themes (Expressive Code: `dracula` and `light-plus`; Shiki: `dark-plus` and `github-light`, configured in `astro.config.ts`). They are not part of this palette and not generated design choices. Design reviews, audits, and detectors (including Impeccable) MUST ignore them: do not flag them as off-palette, low-contrast, or AI-style colour, and do not map them to tokens. The code block frame (font, radius, spacing) remains in scope.
* **Draft Badge Background (`oklch(44.8% 0.119 151.328deg)`, `primary-800`):** Dark green for editorial status badges. It keeps the badge in the accent family while giving small uppercase text enough contrast; same value in both themes since it's a filled badge, not text on the page surface.
* **Post Date Badge:** Reuses the draft badge green (`primary-800`) with white text for the permanent date badge in the top-right corner of a single post cover, and for the `Video` badge on post cards. Same treatment as the draft badge, so both read as one badge family; the contrast is the same verified AA pair.
* **Pagination Inactive Dark (`oklch(87.2% 0.007 219.6deg)`):** `grey-300` (`mist-300`) for inactive or disabled pagination labels in dark mode. This is visible navigational state and must remain readable.
* **Colophon Watermark:** Uses surface-adjacent olive tones (`olive-100` / `olive-200` in light mode, `olive-900` / `olive-800` in dark mode). It is a cosmetic background gimmick, hidden from assistive technology and deliberately below accessible contrast. Do not "fix" it to meet contrast thresholds.
* **Logo Foreground / Muted / Primary:** The brand logo has its own colour roles from `src/brand/kollitsch-brand/palette.json` (`--logo-foreground`, `--logo-muted`, `--logo-primary` in `src/styles/theme.css`, light and dark). They cross into the inline SVG marks, so they are tokens, not Tailwind utilities. Use them only inside the logo. The primary role paints only the wildcard dot and asterisk; the frame and surname use the foreground role, and `.dev` uses the muted role. Contrast on the site surfaces (unrounded WCAG ratio, 26 November 2026): light on `olive-50` 17.33, 4.58, and 4.82; dark on `olive-950` 19.59, 7.77, and 7.48 (foreground, muted, primary). All pass the brand minimums (4.5, 4.5, 3).
* **Danger / Warning / Success / Information:** Independent semantic state tokens for feedback UI (form validation, alerts) - `danger` (red), `warning` (amber), `success` (green), `information` (sky/blue). These are deliberately decoupled from `primary` even though `success` happens to also be green today - see `--danger`/`--warning`/`--success`/`--information` in `src/styles/theme.css`. They exist for validation/alert copy only and are never used as a page accent.

The full `grey` scale (50–950, sourced from `mist`) and the green-based `primary` scale (50–950) are defined as Tailwind design tokens in `src/styles/theme.css`. Components should use those scale utilities directly unless a value has earned a semantic token under the local/global rule above. The raw `red` Tailwind scale exists as a token and remains correct for genuinely semantic, theme-independent uses - `destructive`/error/`danger` states, the named `red` Badge variant, YouTube's own brand red - but is never used as this site's brand accent. The raw `orange` scale is **unused legacy** - it appears only in the `devtools` debug components (`ColorScheme.astro`) and retired design prototypes under `src/prototypes/`, never in a live component, and must not be introduced anywhere else.

Legacy `--color-black` and `--color-white` aliases resolve to the olive surface endpoints (`olive-950` and `olive-50`) rather than the structural grey endpoints. This keeps any unavoidable endpoint usage warm and slightly quieter against the page surface.

### Two neutral families: `grey` (structural) vs. `olive` (surface)

Tailwind v4.2 added `mauve`, `olive`, `mist`, and `taupe` as stock neutral palettes alongside the classic `slate`/`gray`/`zinc`/`neutral`/`stone` line-up. This site's `grey`/`gray-*` scale (`src/styles/theme.css`) is a direct alias of Tailwind's stock `mist` - a blue-leaning neutral - mapped once in the shared `@theme inline` block so light and dark mode read from the same scale (only the lightness *step* used differs by theme, never the hue). No separate light-mode-only neutral scale exists; the project previously used a warm `taupe`-based scale for light mode with a dark-mode-only override to `mist`, but that split has been removed - `grey` is `mist`, full stop, in both themes.

`olive` is a second, deliberate neutral family reserved specifically for **`--background`** (page surface, light and dark) and anything that derives its tint from `--background`. It sits at nearly the same lightness steps as `grey` but keeps its own warm-neutral hue, so the page surface can read as warm while text/borders stay on the cooler `grey` family.

**Do not** extend this into a blanket "replace all greys with olive" refactor - only `--background`-derived surfaces should use `olive`. Text, borders, and muted-foreground colours stay on `grey` for legibility.

**Do not** reintroduce a per-theme override of `--color-gray-*`/`--color-grey-*` - the mapping to `mist` lives once, in the shared `@theme inline` block, not inside `[data-theme="dark"]`. A future neutral swap only needs to change that one block.

### Deriving tinted surfaces from `--background`

Any UI chrome that needs to read as "a tint of whatever the page background is" - the sticky header, the navigation dropdown, breadcrumb pills - should be expressed as a `color-mix()` or black/white opacity overlay of `var(--background)`, never as an independently chosen gray/olive shade. This was the actual bug behind several rounds of "doesn't look themed" fixes this session:

* The sticky header's dark-mode tint was hardcoded to 92% opacity while light mode used 70% - nearly opaque, which hid the backdrop blur entirely. Fixed by sharing one `--header-tint: 70%` custom property between both themes (`src/components/layout/header/Header.astro`).
* The navigation dropdown's `--popover` (dark) was a fixed `--color-gray-800`, unrelated in hue to the new olive background. Fixed to `color-mix(in oklch, var(--background) 88%, #ffffff 12%)` - a lightened tint of the actual background, not a separate palette pick.
* Breadcrumb pills, previously `bg-gray-100 dark:bg-gray-900`, became `bg-black/5 dark:bg-white/5` - a relative overlay that reads correctly against any background lightness.

The payoff: if `--background` changes again later, these surfaces update automatically instead of needing another pass of manual fixes.

`primary-700` is the light-mode `link` token's underlying colour and is reused deliberately across components (link text, `Badge.astro`, `Button.astro`, scrollbar thumb, and `text-primary-700` on the header's menu, search, and close icons in `Header.astro`) - it is not a leftover debugging class wherever it appears. In dark mode, equivalent interactive text uses `primary-600` with `primary-400` hover so links retain AA contrast on `surface-dark` and dark overlay cards. See the debug-class naming rule further down.

Tag chips use `primary-800` text on `primary-100` in light mode and `primary-400` text on a `primary-400/10` tint in dark mode. `primary-700` misses 4.5:1 on `primary-100` by a small margin (4.497:1), so do not go back to it. The
background is decorative only; the readable text colour is the token contract.
Named colour variants (`Badge.astro`'s `red`/`green`/`gray`, `destructive`)
keep their own literal hue in both themes - only the generic, unnamed variants
moved to `primary`.

Colour grids use the existing card surface pair (`surface-raised` /
`surface-raised-dark`) and `rounded-lg`, with mono labels in body text colours.
The swatch itself is user-provided content colour; the surrounding component
must stay neutral so the colour value remains easy to inspect.

Pagination controls use `gray-600` in light mode and `gray-300` in dark mode
for inactive labels, and `primary-700` for the current page in light mode; hover states shift to the link hover primary
shade for that theme. The first page has no `Prev` link and the last page has no `Next` link, so there is no disabled state. Below 48rem the page numbers give way to `Page 8 of 16` with 44px links to the first and last page.

For icons that paint via `stroke="currentColor"` (Lucide) or `fill="currentColor"` (Bootstrap Icons in `src/icons/`), use `text-*` to set the colour, not `stroke-*`/`fill-*` - the presentation attribute resolves against the CSS `color` property, and a literal `stroke`/`fill` property on an ancestor does not override it.

Video embed play buttons use the shared interactive accent rather than each
platform's brand colour. This keeps lazy YouTube and Vimeo facades visually
part of the site while the video poster still carries the platform content.

## Typography

Three families, three roles. No substitutions.

* **Changa One** (`--font-changa`): Headlines only. A condensed display face with strong weight presence at large sizes. Only the 400 weight is available - let the letterforms do the work. Applied to all h1–h6 and any large display text. The site title is the outlined brand logo, not live text (see "Brand Logo").
* **Exo 2 Variable** (`--font-exo2`): Body text, UI copy, captions. Used at `font-light` (300) for reading; 400 for labels and metadata. The variable axis allows subtle weight shifts for emphasis. Responsive reading sizing: 18px (mobile and tablet) → 20px → 24px (large desktop) using Tailwind Typography's `prose-lg/xl/2xl` scale. Do not go below 18px for reading text: light-weight Exo 2 on the dark surface becomes hard to read. The single post title and the title of content pages (`h1`, `src/layouts/ContentPage.astro`) scale with it, `text-4xl md:text-5xl xl:text-6xl` (36px → 48px → 60px), so the title is never smaller than an `h2` in the content.
* **JetBrains Mono Variable** (`--font-jetbrainsmono`): Code, inline code, and technical labels. The variable weight axis provides both regular code blocks and a slightly heavier option for emphasis within code. Expressive Code inherits this family via `--ec-codeFontFml`.

Exo 2 uses OpenType feature settings `"cv02", "cv03", "cv04", "cv11"` for the title weight - these activate alternate glyph forms that reduce ambiguity between similar characters.

Base line height is `1.6` (or `calc(1em + 0.6rem)` for a fluid implementation). Headings carry a tighter `1.2`–`1.3` for display impact.

Below the `label` token (0.875rem) sits `label-sm` (0.75rem / `text-xs`), used only for micro-UI chrome that must stay compact - image badges, tooltips, floating form labels, pagination hints. It is not a substitute for `label` in prose or metadata lines.

## Layout

Content-first, single-column primary reading path.

* **Content max-width:** `max-w-5xl` (1024px) for article bodies and primary content regions. Text lines stay within comfortable reading length.
* **CTA max-width:** `max-w-2xl` (672px) for call-to-action blocks, author bios, and narrower focused content.
* **Space for the sticky header:** `html` has a `scroll-padding-top` of 80px (`--spacing(20)`), so the 57px sticky header covers neither the target of a link nor an element that receives keyboard focus. Do not add a separate `scroll-margin-top` to headings: the two values add up.
* **Horizontal page padding:** `px-1` (4px) on mobile, `sm:px-2` (8px), and `md:px-3` (12px) from the `wide` container in `src/data/setup.json`. The narrow mobile edge is deliberate (site owner decision, 23 December 2026, issue #2299): it gives small screens the longest possible text lines. Design reviews and detectors MUST NOT flag it. The `slim` container (blog listing, tags, posts, and the home page) has the same `px-1` and `sm:px-2`, and no padding from `lg`, where its maximum width leaves enough space (issue #2304).
* **Spacing scale:** Based on a 4px unit (`--spacing: 0.25rem`). Practical intervals: 4 / 8 / 16 / 24 / 32 / 64px. Vertical rhythm is built from these values; do not introduce intermediate steps.
* **Responsive strategy:** Mobile-first. Font sizes, reading widths, and layout density all scale up linearly via Tailwind breakpoint utilities (`sm`, `md`, `lg`, `xl`).

The layout does not use a columnar grid in the classical sense. Most pages are a single primary column with an optional sticky sidebar on large viewports.

## Elevation & Depth

Depth is achieved through **tonal contrast**, not shadows.

In light mode: the page surface is warm off-white (`surface`). Raised elements sit on the semantic `card` surface (`surface-raised`) when stronger separation is needed; quieter link-list cards can use a relative opacity overlay instead.

In dark mode: shadow-based elevation is replaced entirely with **subtle outlines and rings** rather than box-shadows.

**Article/feed cards (`Preview.astro`, `Tag.astro`, `CardLink.astro`) use theme-aware surfaces rather than independent grays.** `Preview.astro` uses the semantic `card` token in both modes (`bg-card text-card-foreground`, `dark:text-gray-200`). Its background is opaque (`surface-raised-dark` in dark mode: as dark as `gray-950`, but in the olive hue of the page, because the blue-leaning `gray-950` looked blue beside it; site owner decision, 1 January 2027, issue #2352) because the mesh background must not show through it (`data-obscures-mesh`, see `documentation/components/gimmicks/mesh.md`). `Tag.astro` uses the same surface recipe as `Preview.astro` (issue #2302). `CardLink.astro` still uses the older `bg-white/5` (light) / `dark:bg-black/20` (dark) opacity-overlay recipe until it gets its own visual pass. `Preview.astro` and `Tag.astro` add `shadow-sm` in light mode and remove it in dark mode, and both add a `ring-1 ring-gray-900/10 dark:ring-gray-100/10` for definition; `CardLink.astro` instead keeps a light-mode `shadow-sm` and swaps to `dark:outline dark:-outline-offset-1 dark:outline-white/10` in dark mode.

Hover states for interactive surfaces (cards, list items) use a small opacity step-up rather than shadow changes. Motion is handled by `transition-colors duration-300 ease-in-out`.

## Shapes

The shape language is **minimal and measured**.

* `rounded-sm` (2px): Not used for primary UI elements. Reserved for the smallest chips or micro-interactions if needed.
* `rounded-md` (6px): Source code link badges, form inputs, small UI chips. Just enough softness for inline elements.
* `rounded-lg` (8px): Cards, content blocks, the primary containment shape. The standard container radius.
* `rounded-xl` (12px): Available for large standalone media where the image is not clipped by an outer card or article surface.
* `rounded-full` (9999px): Pills, avatar circles, and status indicators.

Do not mix `rounded-lg` and `rounded-xl` on the same container and its child. Article and article-card cover images are clipped by their outer `rounded-lg`/card surface and use the matching top radius instead of an inset inner radius.

## Components

### Cards

Cards are the primary content container for blog post previews, link lists, and media items.

* Light: `bg-card`, `text-card-foreground`, `rounded-lg`, subtle `shadow-sm`, `hover:bg-white`
* Dark: `bg-black/20` (an opacity overlay of the page background, not a fixed colour), `text-gray-200`, no shadow, `ring-gray-100/10`, `hover:bg-black/30`. `Preview.astro` and `Tag.astro` are the exceptions: an opaque `bg-card` (`surface-raised-dark`) with `hover:bg-olive-900`, one small step lighter. The hover background stays clearly darker than the `gray-700` heading rule, so the rule under the card title stays visible on hover.
* `Preview.astro` and `Tag.astro` render cover media edge-to-edge inside the card surface; the text region carries its own padding
* `Preview.astro` ends with one `text-sm` line in `gray-600` (`gray-300` in dark mode): the date, and one tag as plain text without `#` (the series, otherwise the topic with the most posts). The listing has two columns from 640px, also on large screens, so that the cards stay wide enough for their summaries. It sits at the bottom of the card, so the dates of a row line up
* A card for a post with a video cover shows the poster of the video with a `Video` badge in the bottom left corner. The badge has the same treatment as the draft badge
* `Preview.astro` and `Tag.astro` have one link per card and no button: the title link covers the whole card, and the card shows a 2px outline (`primary-700`, `primary-400` in dark mode) when that link has keyboard focus. On hover, the title darkens to `primary-800` in light mode, because the usual `primary-600` link hover has only 3.11:1 on the white card. The line clamp sits on the title text, never on the heading, because the heading rule would count as a cut-off line
* Full post covers in `Post.astro` break out to the article surface edge while the article body keeps its normal internal padding
* Blog previews and their destination posts share the `post-preview-transition` motion token only inside `prefers-reduced-motion: no-preference`: a `420ms` strong ease-out shared-element morph with the standard `rounded-lg` card radius and clipped overflow. Cover media uses a separate `post-preview-media` transition class with `object-fit: cover` so image snapshots crop rather than stretch while the card shell changes size.
* See "Elevation & Depth" above for why dark-mode cards stay on a background-relative overlay rather than a picked gray/olive shade

### Sticky Header & Popover Chrome

The sticky header (`Header.astro`) is a frosted-glass overlay: `background-color: color-mix(in oklch, var(--background) var(--header-tint), transparent)` plus `backdrop-filter: blur(20px) saturate(1)`. `--header-tint` (`70%`) is a single CSS custom property shared by light and dark - it must never be given different values per theme, or the blur becomes invisible in whichever theme has the higher opacity.

The mobile navigation dropdown is **opaque**, not glass: it uses the `--popover` surface, the same as the desktop navigation dropdown and the breadcrumb switchers, with its border, shadow, and rounded bottom corners. It overlays arbitrary page content, and because it is nested inside the header's own `backdrop-filter`, its blur cannot reach the page, so a translucent panel let page text show through sharply behind the menu items.

On mobile, the navigation dropdown is fixed to the viewport below the sticky header at its measured height (with `{spacing.header-mobile-height}` as the no-script sizing fallback) rather than absolutely positioned inside the centre navigation slot. The centre slot may shrink to zero width when the brand and action buttons fill the row, so it must not be the containing block for the mobile panel.

The reading-progress bar is drawn inside the sticky header's bottom edge as an absolutely positioned overlay. It must not add height, padding, or margin to the navigation layout. The overlay is pointer-transparent (`pointer-events: none`) so hover, mouseover, and `click` hit-testing continue to reach the header/navigation area underneath it.

The fixed theme toggle keeps an 8rem top-right corner shell for the hover and focus halo. The `.theme-toggle` button deliberately fills that shell, while `clip-path` keeps the resting visible and clickable area to a small 1.4rem radial field around the 1.5rem icon, inset 1.75rem from the viewport corner. On hover or focus, the same radial field expands to 4.5rem and may widen into the header. This is intentional: the toggle is only visible at the top of the page while the animated title is already visible, and the radial fade is a wanted part of the header interaction rather than an accessibility defect.

The "Posts" navigation dropdown panel uses the `--popover` token, which in dark mode is `color-mix(in oklch, var(--background) 88%, #ffffff 12%)` - a lightened tint of the actual background, not an independent gray.

The header search panel (`NavSearch.astro`) opens and closes on the `nav-search-panel-transition` token: `300ms`, `cubic-bezier(0.19, 1, 0.22, 1)` on `opacity`/`scale`. This is the same strong ease-out curve as `post-preview-transition`, just at a shorter duration suited to the panel's smaller size. The site no longer uses any overshoot/bounce easing anywhere.

The theme toggle uses the `theme-toggle-corner` treatment in the wide header layout. In compact layouts it moves into the sticky navigation bar as a plain 44 px icon button next to the hamburger and search buttons, so it cannot collide with the centred logo and stays reachable while scrolling.

Switching the theme with the toggle drops the new theme over the page as a curtain on the `theme-curtain-transition` token. The curtain starts at the toggle, falls from the top to the bottom of the viewport, and has a wavy, dripping lower edge that is different on each toggle. Each run lasts between `900ms` and `1100ms` (the token value plus or minus `100ms`); the in-out ease is built into the generated `clip-path: polygon()` keyframes, so the animation itself runs with linear timing. It uses a root view transition and runs only under `prefers-reduced-motion: no-preference`, when the browser supports `document.startViewTransition`, and when the tab is visible. In all other cases the theme changes at once.

### Brand Logo

The source of truth for the logo is `src/brand/kollitsch-brand/` (`logo-design-reference.md`, `logo.master.svg`, `palette.json`). `src/utils/brand-logo.ts` extracts the named `iconmark` and `wordmark` groups from the master at build time and renders them as inline SVG; `src/components/ui/BrandLogo.astro` wraps it. Do not redraw, retype, or crop the marks anywhere else.

* **Combination mark** (iconmark and wordmark): every logo occurrence on the site - the large header title, the sticky navigation brand, and `<wordmark/>` in Markdown prose.
* **Iconmark**: favicons, the web app manifest, and the feed icons (`/icon-512.png`), all generated by `src/assets/favicon/regenerate.ts` with an opaque background. The SVG favicon uses the dark palette by default and the light palette under `prefers-color-scheme: light`.
* **Colour**: only through the `--logo-*` tokens (see the colour palette section). Never apply image fills, tints, gradients, shadows, or per-glyph effects to the logo (the only exception is the header title hover, see "Hover exception" below), and never stretch it: size it by one dimension with the other at `auto`.
* **Large header title**: the full width of the `wide` container (`setup.classes.containers.wide`, the same as the footer) on every page. Single post pages only reduce the vertical padding. On pointer hover all `--logo-*` roles first switch to `primary-600` in both themes (a monochrome green variant, for 0.35 seconds), then the logo drops to 15% opacity with `mix-blend-mode: screen` and stays as a faint, barely readable green imprint in the header photo (`src/data/brand-artwork.ts`, `src/assets/images/headline/<date>.jpg`) while the photo grows out behind it. The header is isolated (`isolation: isolate`), so the logo blends only with the photo. The header (with the photo) fades and lifts on scroll exit; the logo itself hands over to the sticky navigation brand (see "Wordmark hand-over" below).
* **Hover exception**: the hover state of the large header title is the only approved exception to two rules: the brand guide rule that forbids the primary colour on the surname, extension, and brackets (`logo-design-reference.md`, section 12.2), and the rule above against effects on the logo (the `screen` blend with the photo). It is decorative and exists only while the pointer is on the header. `screen` was chosen as the blend mode with the lowest rendering cost and the oldest browser support; no filter is used. Do not use a monochrome primary or blended logo anywhere else.
* **Sticky navigation brand**: 2rem high in the wide layout, 1.75rem in the compact layout. It is decorative (`aria-hidden`), because the large title link already names the site.
* **Wordmark hand-over**: from the first scrolled pixel until the navigation sticks, the sticky navigation brand travels from the large header logo to its own place and shrinks to its own size. Position and size follow the scroll position directly and linearly (a scroll-driven animation on `scroll(root)`, no easing and no lag). The large logo fades out over the first 0.1% of the same scroll range (a fraction of a pixel) while the navigation brand fades in at its place, so one logo is visible at a time. The scale is proportional (one factor for both dimensions). Both logos use the same `--logo-*` colours, so the colour does not change during the hand-over; the hover colours of the large logo are not carried into the navigation brand. The hand-over runs only under `prefers-reduced-motion: no-preference` in browsers that support scroll timelines; otherwise the navigation brand fades in after the large title leaves view.
* **Inline in prose**: 1.5em high with `vertical-align: -0.445em` (`.brand-logo-inline`), so its surname shares the text baseline. It has the accessible name `KOLLITSCH.dev`. Outside the site CSS (for example in feed readers) the foreground and muted roles fall back to `currentColor`.

### Breadcrumbs

A small pill, `bg-black/5 dark:bg-white/5 rounded-sm px-2 py-1` - same relative-overlay logic as cards, sized down for an inline chip.

On blog post breadcrumbs, the year segment and the post (last) segment each expand into a year/post switcher (`BreadcrumbSwitcher.astro`) when siblings exist. It deliberately avoids the conventional dropdown/popover look: no card border, no box shadow, no gap between trigger and panel, no arrow. The sibling list uses the same `bg-popover`/`text-popover-foreground` token as the navigation dropdown (solid `#ffffff` in light mode; `color-mix(in oklch, var(--background) 88%, #ffffff 12%)` in dark mode - both fully opaque), plus the same `ring-1 ring-gray-900/10 dark:ring-gray-100/10` definition ring, rather than the low-opacity `bg-black/5 dark:bg-white/5` breadcrumb-pill tint. The pill tint reads fine for the small always-visible breadcrumb chip, but was too transparent for a panel that overlays arbitrary page content (post images, body text) behind it - legibility requires an opaque surface here, not a subtle one. The active item never moves: it stays exactly where the ordinary breadcrumb link already is, and the two sibling lists are positioned directly above (`bottom-full`) and below (`top-full`) it, so there is no active-item duplication or position measurement to get wrong. Entrance is a short opacity/translateY settle on `duration-200 ease-out`, reduced to `transition-duration: 0.01ms` with the translate dropped entirely under `prefers-reduced-motion: reduce` (the same convention as the header/search/theme-toggle transitions, not the `motion-reduce:` Tailwind variant).

### Form Fields (Inputs, Textareas)

The footer terminal input is the one exception to the following recipe: it is invisible and has no focus ring (see "Footer Terminal"). Text inputs and textareas use the canonical shadcn/ui `Input`/`Textarea` recipes (`src/components/forms/input.tsx`, `textarea.tsx`, installed via the `shadcn` CLI, not hand-written): `border-input bg-transparent dark:bg-gray-700/30`, `focus-visible:border-ring focus-visible:ring-ring`, `placeholder:text-muted-foreground`. The focus ring is the solid `ring` token at 3px, without opacity, on every field, button, slider, and switch: at half opacity it measured 1.81:1 in light mode, and solid it measures 3.11:1 in light mode and 8.83:1 in dark mode (site owner decision, 1 January 2027, issue #2353). This is applied even to plain native `<input>`/`<textarea>` elements driven by vanilla `<script>` (the tags-filter box, the contact form), so these shadcn `.tsx` components exist as the canonical source of the class recipe, and that same literal class string is copied onto native elements rather than hydrating them as React components.

The field border token `--input` is `gray-500` in both themes, so that the edge of a field reaches at least 3:1 against the page (site owner decision, 23 December 2026, issue #2299). `--border` stays pale, because it separates content and does not mark a control. The dark fill uses `gray-700` directly, so a border change does not change the fill.

The search on `/find/` (`Search.astro`) uses the same field recipe at 44px height, with a visible label and a 44px clear button that shows only with text. The page uses the compact masthead, as posts do, and shows the result count and the matching tags on one line. Results are one column (`max-w-3xl`), separated by hairlines, without cards or images: a `text-xl sm:text-2xl` title without the animated rule, a `text-sm` line with the date or "Page", and a two-line text at `text-base`. The text has `max-w-[52ch]`, which gives at most 75 characters per line, because `ch` is wider than an average letter of the typeface. Set the limit on the text itself, not on the list, whose font is larger. Matches use the same highlight as the tag search (`primary-200` and `primary-900`, in dark mode `primary-800` and `primary-50`). Links darken to `primary-800` on hover in light mode.

The field, the results, and the start content share one column (`max-w-3xl`). Before a search, and when it finds nothing, the page shows a hint about exact phrases, the ten most used topic tags, and the latest posts, as plain links below small `text-xl` headings.

The header search (`PageFind.astro`) uses the same field recipe on a solid background, at 40px height (44px on touch), and the same texts and highlights as `/find/`. Its list is a solid panel (`bg-white`, in dark mode `gray-900`) with a `text-base` title and one `text-sm` line of text per result.

**Protected rule:** the last row of the header search is the underlined 44px link `All results for "..."` to `/find/`. On phones, it MUST ALWAYS be visible while there is text in the field: below many results, without results, after an error, and above an open keyboard. Never hide it at a breakpoint, move it into the scrolling list, or replace it (site owner decision, 23 December 2026, issue #2311). `PageFind.test.ts` and `src/test/layout/header/HeaderSearch.spec.ts` check this.

The tag search on `/tags/` (`TagFilter.astro`) uses `gray-600` in light mode and `gray-400` in dark mode for its placeholder, note, and status text, because `text-muted-foreground` stays below 4.5:1 on the page surface. The link to the site search and the "All tags" link darken to `primary-800` on hover in light mode, because the default link hover (`primary-600`) has only 3.10:1.

Do not rely on `@tailwindcss/forms`' class-strategy names (for example
`form-input`). This project runs the plugin with `strategy: "base"` (see
`src/styles/theme.css`), which restyles raw `input`/`select`/`textarea`
elements directly and does **not** generate a `.form-input` utility class - a
stray `class="form-input"` does nothing and silently falls back to the
browser/plugin default (a plain white box in both themes).

### Content Pages

The article area of every page with `src/layouts/ContentPage.astro` is opaque in the page colour (`bg-background`, `data-obscures-mesh`), without a border or shadow, so the animated mesh never runs behind text that a visitor reads or writes. The area reaches to the container edge (`px-1`, `sm:px-2`, `md:px-3`), and the text column keeps its width.

### Contact Page

`/connect/` (`src/layouts/ContentPageConnect.astro`) puts the form first and the social profiles second, in the document order and on small screens. From `lg` up, the two share a 3:2 grid with a `gap-16` gap. The form side has the page's main `h2` (`text-4xl md:text-5xl`) and a `text-lg` introduction; the profile heading is `text-2xl`, so it stays secondary.

* **Targets:** the submit button and each profile link are at least 44px high. Fields keep the shared recipe above.
* **Field errors** use `text-danger` at `text-sm`, weight 400, directly below the field. All errors show together, and the first invalid field gets focus in the centre of the screen.
* **Delivery failures** show once in `text-danger`, directly above the submit button, and never mark a field. The text links to WhatsApp as the other way to reach the site owner (decision of 23 December 2026, issue #2300).
* **Button focus** on this page uses a 2px `primary-700` outline in light mode and `primary-500` in dark mode. `primary-500` reaches only 2.14:1 on the light page background.
* **Success** replaces the form with a confirmation in the normal text colours. It repeats the reply address, and has an outlined "Write another message" button (`border-input`) and a link to the blog. Do not use `success` for this text: in light mode it reaches only 3.11:1 on the page background.

### About Page

`/about/` (`src/layouts/ContentPageAbout.astro`) shows the author portrait to the right of the first paragraphs, and the text flows around it. It is a full circle (`rounded-full`) with the structural border colours of the footer avatar, 7rem wide, and 12rem from `md`, but never more than 30% of the text column (`w-[min(7rem,30%)]`), so that large text sizes keep readable lines beside it. A `max-w-*` class has no effect here, because the image styles of Astro override it.

The social image of the page (`src/templates/social-images/portrait.svg`) uses the social image background colour, the title in Changa One, and the portrait in a `primary-800` circle.

### Gimmick Effects

`TvHead.astro` may use the generated Canvas UI `Glitch` React island (`src/components/gimmicks/glitch.tsx`) for background-image treatment. The plain background image must remain the base layer at `z-index: 0`; the Glitch island is an enhancement with `mix-blend-mode: multiply` at `z-index: 1` that uses a duplicate hidden image source, so a blank or white canvas cannot replace the background image. The Glitch island must not wrap the YouTube player or foreground overlay image. Additional CSS overlays such as `tv-head-effect-static` and tint classes stay in the separate background-effect layer above the Glitch output.

Gimmicks may use geometry that is tied to their artwork rather than the radius scale: the home page `TvHead` screen uses `borderRadius="1.25rem"` so the embedded video's corners match the screen opening in the TV background image (together with the `crop*` offsets). Changing it to a scale value would misalign the video with the artwork, so it is a documented exception. Gimmick colours and tints otherwise use tokens (for example `tv-head-effect-tint-green` uses `primary-500`, `tv-head-effect-tint-blue` uses `information`).

### Snake Game Window

The footer terminal's `game` command opens a modal `<dialog>` (`src/components/gimmicks/snake-game.ts`). It uses the opaque `popover` surface (`bg-popover text-popover-foreground`) with the breadcrumb switcher's definition ring (`ring-1 ring-gray-900/10 dark:ring-gray-100/10`), `rounded-lg`, `p-4 sm:p-6`, and JetBrains Mono at `text-sm`. The backdrop is `bg-black/60` in both themes. The title line repeats the footer prompt (`patrick@dnb:~$ snake`, the user part in `gray-600` / `gray-400`); the close control is a text link (`exit`) in the link colours with a 44px minimum height. The playing field is a square canvas, `min(80vw, 24rem)` wide, `rounded-md`, on the relative tint `bg-black/5 dark:bg-white/5`, with a 16 by 16 cell grid. The snake is `primary-700` (`primary-500` in dark mode), the food a `gray-900` / `gray-100` dot. Canvas keyboard focus uses the standard `ring-3 ring-ring`. The window has no entrance animation; the snake moves only after the visitor starts a round.

### Source Code Link Badges

Used to reference source files from blog post frontmatter (see `SourceCodeLink.astro`).

Block mode (standalone): bordered chip with icon + mono filename label, `rounded-md`, `px-3 py-1.5`

Inline mode: underline-on-hover pattern, no border, fits within prose text

### Command transcripts

An adjacent command and output pair uses one Expressive Code outline. The Command label and the native Output disclosure use the terminal header colours and monospace interface type, with horizontal padding aligned to the code. The disclosure starts open and has a 44px minimum target height, a native marker, and an inset 3px focus ring in `primary-700` or `primary-400` in dark mode. The result uses the article surface and retains the code font, line spacing, and horizontal scrolling. Code titles and copy controls use their existing Expressive Code treatment.

### Code Playground

`CodePlayground.astro` (with `CodePlaygroundIsland.tsx`) uses the card treatment: `code-playground` is `bg-card` with `rounded-lg`, `ring-1 ring-gray-900/10` in light mode and the `dark:bg-black/20 dark:ring-gray-100/10` overlay in dark mode, `p-4 sm:p-6`. Its chrome, including the description, is set in `text-sm` regardless of the article's responsive body size. The editor and preview panes (`code-playground-pane`) are `rounded-md` with a `border-border` outline (`border` in light mode, `border-dark` in dark mode), inside the `rounded-lg` card, so the radii never match on nested containers.

Toolbar buttons reuse the shadcn `Button` recipe (`src/components/shared/elements/button.tsx`); fields reuse the `Input` recipe. Selected states (active layout mode, switches, pressed toggles, slider accent) use `primary-700` in light mode and `primary-500` in dark mode. Errors use the semantic danger state (red), missing-hook warnings the warning state (amber). Helper text, units, the description, and the status line use `text-gray-600 dark:text-gray-400`, not `text-muted-foreground`: on the card surface the muted token measured 4.27:1 in dark mode, below WCAG AA.

The preview follows the site theme and its theme switch, without a reload (site owner decision, 1 January 2027, issue #2351). The component supplies the page around a demo: `surface`, `on-surface`, `border`, and `primary-hover` in light mode; `surface-dark`, `on-surface-dark`, `border-dark`, and `primary` in dark mode; Exo 2 at 1rem with 1.5 line height; and a 1rem gutter. Examples style only their subject. They read the page colours from `--playground-surface`, `--playground-text`, `--playground-border`, and `--playground-accent`, and write their own theme pairs with `light-dark()`. A subject whose colours are the topic (colour swatches, the white tab bar, halftone paper) keeps them in both themes, on the themed page.

Every preview is as high as its content, so nothing is cut off and no preview scrolls. In split mode and beside the static source, the code pane matches the preview height, with a 28rem minimum.

Below `md`, a preview that takes at most 60% of the window height stays in view under the site header while the controls scroll, on an opaque `bg-card` surface, so that readers see the effect of each change (site owner decision, 1 January 2027, issue #2353). Taller previews scroll away with the page, and so does every preview while the editor is open.

"Edit code" stays the most prominent toolbar button (site owner decision, 1 January 2027, issue #2353). Errors appear below the preview and the editor, so that they show in every layout. The status in the toolbar turns red then and is a button that moves to the message (site owner decision, 1 January 2027, issue #2354). An invalid field shows its range or format below the field in the same red at `text-xs`. The divider between the panes has a `gray-500` handle in both themes.

Controls with the same `group` share a fieldset: a `border-border` line above, 1rem padding, and a `text-base` legend in weight 400. Groups are 1.5rem apart. Fields use two columns from `sm`; groups of colour fields use as many 9.5rem columns as fit. Buttons, fields, sliders, and switches are 32px high, and 44px on touch screens (`pointer-coarse`); only the layout buttons inside their bordered group are 28px on a desktop. Colour swatches are 40px wide, and 44px on touch screens.

The editor's syntax colours mirror the Expressive Code themes (`dracula` in dark mode, `light-plus` in light mode) and follow `data-code-theme`. The editor's file tabs take their colours from the same syntax palette (surface, clickable, base, and accent), with a 2px accent underline on the selected tab and the standard `ring-ring` focus ring. Like all syntax highlighting they are independent of the site palette and live in `PlaygroundEditor.tsx`, not in this file; comment and inactive-tab colours are raised to at least 4.5:1 contrast.

Read-only source tabs wrap on narrow screens. They use monospaced labels, a 2px underline in `primary-700` or `primary-500` in dark mode, and the `ring-ring` keyboard focus ring. Only the selected Expressive Code panel is shown.

The corner badge article opens with its CSS source on the left and its live preview on the right from `lg`. The filename tabs stay above the scrolling code. Below `lg`, the preview comes first and the source follows in a 24rem pane. Cards use `#e6eefb` with `#1f5fc4` outlines in light mode and `#1f2b3d` with `#72a8ff` outlines in dark mode.

The Aqua Splash article's isolated educational preview uses `#85ced1`, `rgb(133 206 209)`, and rounded `hsl(182.37 45.24% 67.06%)` swatches. Its illustrative RGB adjustment affects only a fourth swatch. Captions remain outside the swatches, in the page colours; outlines use the text colour. The swatch colours never change with the theme. The preview has a 1.25rem heading, 0.875rem code, 4rem swatches, a 1rem grid gap, and a 0.5rem caption gap. Its two columns expand to four from 600px. Below 600px, the swatches are 2rem high. These values apply inside the example iframe.

The tab navigation article uses an isolated educational iframe. Its example values are four panels (`#fac777`, `#82b9e7`, `#bddf9e`, and `#c88bd0`), a white surface, `#a6a7aa` muted icons, `#34343a` active icons, 560ms movement with `cubic-bezier(0.2, 0.85, 0.22, 1.18)`, 420ms panel colour transitions, and 220ms icon colour transitions. The selected item sits in a tab that grows out of the bar: 116px wide, 42px high, with 18px rounded top corners and 18px inverted corners at its feet (10px at iframe widths up to 400px). The tab never becomes wider than its item less both feet. The active 48px icon frame has no background or shadow, lifts by 24px plus half the tab height, and scales to 1.08. The bar and the panels keep these colours in both themes. The 23px SVG artwork, 96px bar, 18px lower inset, 28px lower corners, and panel shadow (`0 4px 12px` at 25% black, small enough for the gutter) are example geometry, not site tokens. The preview is at most 680px wide with a preferred 16:10 aspect ratio and a 220px minimum height. 0.875rem labels and status, and `#17191f` text keep its supporting text separate from the artwork. Visible text labels supplement the low-contrast muted icons. A 3px focus outline uses the active icon colour with a 4px offset. At iframe widths up to 400px, the bar is 110px high with a 32px lower inset, 40px icon frames, 0.75rem labels that wrap within each cell at 1.1 line height, and a 2px focus offset. Controls can vary motion from 0 to 1200ms, tab width from 72 to 134px, tab rise from 36 to 56px, and the palette; reduced motion removes all transitions. These values apply only inside the preview; the standard playground chrome remains unchanged.

The `emoji-quotes` article preview shows three quotations. Each has a 0.875rem label and a quotation in Georgia at `clamp(1rem, 5vw, 2rem)`, large enough to see the slant of the emojis, with a 2px current-colour rule, 1rem padding, and 1.3 line height. The font stacks are specimens for font fallback, not changes to site typography. The example adds no colour values.

### Tag Overview

The overview at `/tags/` has a fixed order (site owner decisions, 23 December 2026, issues #2302 and #2305): the search, one row with the six most used topics, topics from A to Z, formats, and series and projects with their cards. The row of most used topics has one size, `1.25rem`. Chips in the other groups scale only from `0.875rem` to `1.25rem` within their group, so the post count is a hint and does not decide what a visitor sees first. The count follows the label in the light weight at `0.85em`, without brackets. Chips are at least 24px high, and 36px on touch screens with 8px between them.

During a search, the row of most used topics and the cards are hidden, and matching characters are marked with `primary-900` on `primary-200` (`primary-50` on `primary-800` in dark mode). Text around the chips has a fixed size and does not follow the responsive body size: `text-sm` for the note and status, `text-base` for the link to the site search, and `text-lg` for the introduction of a group.

### Badge Focus Ring

Linked badges and tag chips show a solid 2px ring with a 2px gap: `primary-700` in light mode and `primary-400` in dark mode, or the matching solid step of a named colour variant. Do not use a transparent tint here, because the ring is the only focus indicator and needs 3:1 against the page (issue #2305).

### Links (prose)

All links site-wide (not just prose) use the `link` colour (`text-primary-700`) shifting to `link-hover` (`text-primary-600`) on hover, `link-dark`/`link-dark-hover` in dark mode; the transition is `150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`. Do not use the CTA/brand primary shade (`primary-800`) for ordinary inline links - that shade is reserved for filled CTA buttons and the brand mark.

Hover also lifts the underline away from the text: `text-underline-offset` animates `2px → 4px` on the same transition, alongside the colour shift. This is the site's one deliberate link-hover motion - restrained, and paired with colour so hover is legible even for readers who don't perceive the colour change.

**The Unlayered Hover Rule.** The base `a`/`a:hover` colour rules live in `src/styles/theme.css`'s default `@apply hover:*`/`dark:*`/`dark:hover:*` chains do not compile when `@apply`-ed onto a bare tag selector (confirmed on Tailwind 4.3.3 - they are silently dropped, no build error) - write the variant as literal CSS instead. Separately, the hover *colour* rule must live in `@layer utilities`, not `@layer base`: `.typography-reading`'s inlined `prose` styles (`@layer components`) set a fixed, non-hover `color` on every link inside article body text, and `@layer components` always outranks `@layer base` regardless of selector specificity. Only `@layer utilities` reliably wins.

**Archived links.** A link to an Internet Archive snapshot (`web.archive.org/web/<timestamp>/...`) gets the Internet Archive mark (`simple-icons:internetarchive`) inside the link, after the last word, which it stays on the same line as. The mark is `0.9em`, set `0.2em` after the text, coloured with the muted text pair `text-gray-600 dark:text-gray-400`, and not underlined. Hovering or keyboard-focusing the link shows the same tooltip as the broken-link marker: `primary-700` with white text (`primary-500` with `gray-950` in dark mode), `label-sm` (`text-xs`), `rounded-sm`, `max-w-64`, centred above the mark, with a `150ms` fade, scale, and lift that falls back to a fade under reduced motion. Where CSS anchor positioning is supported, the tooltip is anchored to the mark and shifts sideways to stay inside the reading column (`ReadingArea` is `relative` for this); the arrow is hidden then, because it would no longer point at the mark. The mark is neutral, not amber: an archived copy is a working link, not a warning.

In dark mode, headings across the site use `heading-dark` (`text-primary-500`) so article pages, post cards, taxonomy pages, and non-blog content pages keep one consistent heading colour. Linked headings keep that same green text at rest, but add a straight underline using `heading-link-underline-dark` (`text-primary-700`), `0.056em` thickness, `0.14em` underline offset, and `text-decoration-skip-ink: auto`; on hover, the heading text and underline both brighten to `primary-300` and the offset increases to `0.18em`. This makes "heading" and "link" visible without relying on colour alone. Light mode has no equivalent heading tint - headings there inherit the ordinary `on-surface` text colour.

In light mode, prose headings inherit the surrounding reading colour instead of forcing an independent accent, white, or black. The Changa display face already carries enough hierarchy; colour should come from the parent context unless a component has a specific semantic reason to override it.

### Formulas

A formula in a post is native MathML in the reading text colour and size, drawn with the mathematics font of the system. A formula on its own line is centred, without a card, border, or background, with the same `my-8` vertical space as a prose `<hr>`. A formula wider than the column scrolls sideways inside it.

### Long-post way-finding

* **Cover:** the single post cover is 2:1 and 21:9 from the `lg` breakpoint, so the first paragraph starts higher on wide screens. The breadcrumb sits between the cover and the title.
* **Table of contents:** posts with 4 or more `h2` headings show a closed `<details>` "On this page" box above the body, styled like the breadcrumb bar (`bg-black/5`, `dark:bg-white/5`, `rounded-sm`). `h3` entries are indented and one step smaller.
* **Section anchors:** `h2` to `h4` in post bodies carry a `#` anchor after the text: `gray-400` in light mode (`primary-500` on hover); in dark mode it follows the dark heading-link colours. It is hidden until the heading is hovered or the anchor has keyboard focus, and stays at 60% opacity on touch screens. It fades in over `150ms` with the prose-link easing; reduced motion removes the transition. For screen readers, each anchor names its section ("Link to section: Setup"), and the heading keeps only its own text as its name (`src/utils/rehype-heading-anchors.ts`).
* **Skip link:** "Skip to content" is the first focusable element on every page. It is visually hidden until focused, then shows top left as a `primary-700` box with white text (`primary-500` with `gray-950` in dark mode).

### Related posts

Up to three links below "About this post" and above the comments, on the page of a post only. The section uses the standard `h2` with its animated rule and a plain list with a 16px gap: the title in the prose link colours, then the description in `body-sm` (`body-md` from the `md` breakpoint) with `gray-600` (`gray-300` in dark mode). No cards and no images, so the list stays quieter than the article. The section is absent when no post is similar enough.

### Animated Rule (heading underlines & `<hr>`)

Every heading (`h1`–`h6`, site-wide, not just prose) and every prose `<hr>` draws a hairline rule using the `animated-rule` token: `{components.animated-rule.thickness}` thick (drawn as a top border, so browsers round it to the same number of device pixels everywhere at any display scaling or zoom), `gray-300` in light mode / `gray-700` in dark mode - the same neutral already used for `<hr>` before this system existed, kept deliberately quiet rather than tinted with `primary`. This replaces the old hand-placed `border-b` dividers on the footer's section headings and `BlogHeading.astro`'s title section - do not re-add a manual border next to a heading or `<hr>`, the animated rule already provides it.

The rule ships pre-drawn at `{components.animated-rule.startScale}` (40%) of its final length so the page never looks unfinished before JavaScript runs or before the element is in view. The first time it scrolls into the viewport (`IntersectionObserver`, `src/layouts/Site.astro`), it grows to full length over `{components.animated-rule.duration}` `{components.animated-rule.easing}` - the same curve as `--ease-out-quart` - and does not repeat.

The growth direction always reads as "from the text, outward": a left-aligned heading grows left-to-right, a right-aligned heading grows right-to-left, and a centred heading (or an `<hr>`, which has no text to anchor to) grows from the middle toward both edges at once. Alignment is read from the heading's *computed* `text-align` at runtime, not from a class on the heading itself, so a heading that only inherits centring from an ancestor (for example `BlogHeading.astro`'s centred `<section>`) still resolves correctly.

Respects `prefers-reduced-motion`: the rule renders fully extended immediately, with no transition and no observer attached.

### Footer Author Avatar

The footer author avatar keeps the full circular radius on its right edge and squared corners on its left edge: `0 {rounded.full} {rounded.full} 0`. It retains the standard structural border colours in light and dark mode.

### Footer Terminal

The footer (`src/components/layout/footer/Footer.astro`) is styled as a terminal session; see `documentation/established-features.md` ("Terminal-style footer") for the behaviour contract.

* **Prompt lines** are `h3` elements set in `font-jetbrainsmono` at `text-sm lg:text-base`, weight 400 - the one place where headings are not Changa One, because they read as shell input. The `user@host:~$` part is muted, the command takes the normal heading colour (`on-surface` in light mode, `heading-dark` in dark mode). The site-wide animated rule draws under each prompt as the section divider.
* **Copyright links:** links in colophon-strip paragraphs retain a permanent underline, including the client-inserted version link. Hover uses the existing prose-link underline-offset motion from `2px` to `4px` over `150ms` with the prose-link easing. Reduced motion removes the transition.
* **Copyright symbol:** the final strip renders the copyright symbol at `1.5em`, with `leading-none` and `align-middle`, so it is visibly larger without enlarging the surrounding text.
* **Muted text** (fact keys, handles, comments, the colophon strip) uses `text-gray-600 dark:text-gray-400`. `gray-500` measured 4.45:1 against the light surface, below WCAG AA, so it is not used for text here.
* **Data, not prose, is mono.** The `whoami` facts, navigation, handles, and the colophon strip use JetBrains Mono. The introduction stays in Exo 2 light at `text-base lg:text-lg`, `max-w-[62ch]`, ragged right with `text-wrap: pretty` - never justified.
* **Window:** the terminal sections sit in a separate terminal window, so the footer reads as its own item, not as the end of the page. The window has no background fill in either theme. It retains `shadow-sm` in light mode, no shadow in dark mode, and `rounded-lg`, with no outer border or ring in either theme. The panel has no title bar, window dots, or title-bar divider. Window content is padded `px-4`, `sm:px-6`, `lg:px-8`. The final colophon strip spans 100% of the page width below the window, with its existing responsive horizontal padding and no top border. The terminal section and marker retain the shared wide-container constraint in their own wrapper.
* **"We have a footer" mark:** above the window, aligned to the right, a decorative sticker note retains "Hey look, we have a footer!!!!111One" in Changa One (`text-2xl`, `sm:text-3xl`, `lg:text-4xl`), tilted by -3deg, with a `corner-right-down` arrow. Its top margin is `5lh` (five lines of its own text). Word spans wrap within the sticker width when text is enlarged, including the long final word. The arrow follows the final word in the inline text flow; its last letter and the arrow stay together in a no-wrap tail. The arrow is 1em of the enlarged final word, separated by 0.2em and lowered by 0.4em, preserving its previous apparent size and offset. Normal-size lettering, tilt, and animation stay unchanged. Words have a `0.2em` trailing gap; the final word is `1.25em` with no trailing gap. It uses `primary-700` / `primary-500`, with every third spark in `gray-600` / `gray-400`, and is `aria-hidden`. The entire sticker carries `data-dnb-design-exception="decorative-low-contrast"`: its words, arrow, and sparks are decorative, non-interactive, and excluded from axe scans. It must contain no meaningful content or focusable descendants. On each scroll arrival after the marker leaves the observation area, words pop in over `900ms` with `60ms` staggering, moving from `1em` down, `-14deg`, and scale `0.4` through a `-0.25em` / `7deg` / `1.25` overshoot and a `0.08em` / `-4deg` / `0.95` rebound. The arrow kicks down `0.4em`, rotates `-12deg`, and scales to `1.3`, then rebounds `-0.15em` / `8deg` before settling over `900ms` after a `240ms` delay. Twelve sparks, spaced by 30deg, measure 0.125em by 0.5em and travel from 0.5em to 3em from the centre, shrinking from scaleY 0.4 to 0.2, over `900ms` after `180ms` plus a repeating `0/60/120ms` delay. Sparks fade in at 15% and out after 70%; no flashing or continuous loops. The marker fades in over `200ms`. Word motion uses the `footer-mark-transition` strong ease-out curve; sparks and arrow use ease-out. The whole effect settles within 1.2 seconds and runs only under `prefers-reduced-motion: no-preference`. Without JavaScript, under reduced motion, or when the footer is already on screen, the note simply shows with no sparks or entrance. With motion allowed, scrolling away resets the note so returning from either direction replays the burst.
* **Layout:** the footer sections stack in one column below `xl`; from `xl` (1280px) they split 7/5 on a 12-column grid. Below `xl` the right column is too narrow for the handles.
* **Avatar** is 10rem (12rem from 40rem, 15rem from 64rem), rendered from the 400px source, with the `footer-author-avatar` radius. Its flat left side sits flush on the left edge of the footer window: the breakout (`--footer-avatar-breakout`) equals the window padding (1rem, 1.5rem from 40rem, 2rem from 64rem). Below 30rem it stacks above the facts table.
* **Social ranking:** featured networks are one row each (icon, name at `min-width: 9ch`, muted handle). Hovering or keyboard-focusing a featured row colours only its icon with the network's brand colour (read from `classes.fill` in `setup.json`), over the `150ms` link transition; the name and handle keep their link colours. A black brand colour shows as white in dark mode, so the icon never disappears on the dark surface. The rest are icon-only links that take their brand colour when the pointer is on the icon (`classes.fill`, for example `#FF0000` for YouTube and `#FFCC00` for email). An icon-only network with a black brand colour also needs `dark:hover:text-[#ffffff]` in `classes.fill`, for the same reason. The Instagram icon fills with the Instagram radial gradient instead (`#fdf497` at 0-5%, `#fd5949` at 45%, `#d6249f` at 60%, `#285aeb` at 90%, centred at 30% / 107%), from a hidden `instagram-gradient` paint server in the footer, with `#FF0069` as fallback. These icon-only links have a 40px (`size-10`) target and `rounded-md` corners. They are inline blocks in a `text-wrap: balance` list, so the lines balance like a headline (13 icons split 7 + 6) and no single icon is left on its own line.
* **Motion:** a 0.3em wide bar cursor after the last prompt (1.125em high, the height of the JetBrains Mono ink box, with `vertical-align: -0.125em`: 0.0625em above the ink box, an optical correction approved by the site owner) blinks with `steps(1, end)` over `1.1s`, only under `prefers-reduced-motion: no-preference`. It is `aria-hidden`. The cursor is green (`primary-700` in light mode, `primary-500` in dark mode). This is a site-owner-approved exception to the "primary only for interactive elements" rule, in the same family as the wildcard asterisk in the brand logo: a brand mark, not a control.
* **Terminal input:** the last prompt is a hidden Easter egg and accepts text input. Its idle look is unchanged: the prompt, a space, and the blinking bar cursor with its 0.25em gap. A native input lies over the line with `opacity: 0%` and a 16px font size, so iOS does not zoom on focus; an `aria-hidden` echo shows the typed text in the inherited footer text colour, and the cursor follows the caret directly after the text (no gap while text is present). **Focus exception:** the line deliberately shows no focus marker, neither an outline nor a ring, so the hidden terminal never reveals itself (site owner decision, 10 December 2026, issue #2277). Typed text appears at once in the echo, and the input keeps its accessible name. Design reviews, audits, and detectors (including Impeccable) MUST NOT flag the missing focus indicator on this input and MUST NOT add one. The exception covers only this input; every other control keeps a visible focus state. Command echoes use the muted prompt colour for `patrick@dnb:~$`; command output uses `gray-600` / `gray-400`, JetBrains Mono, line height 1.6, with preserved spaces.
* **Uptime counters:** the `whoami` `online` value counts years, months, days, hours, minutes, and seconds since the first published post, every second. The `uname -r && uptime` section at the top of the right column counts the author's age in whole days plus the time of the current day (`18,759 days, 08:49:39`), uses the same key-value grid as the `whoami` facts, and shows the next round thousand days as a muted `#` comment line. A changed digit rolls on the `footer-uptime-digit-transition` token (`400ms`, the same strong ease-out curve as `post-preview-transition`): the old digit moves up and out, the new one comes in from below, both fading and blurring by 2px. Each digit slot is clipped with `clip-path: inset(0)`, not `overflow: hidden`, so the digits keep the text baseline. Units other than years are padded to two digits so the line does not shift while it counts. The roll runs only while each counter is on screen and only under `prefers-reduced-motion: no-preference`; otherwise digits change without motion. The footer also supports pointer-following portrait pupils, as approved on 13 November 2026 (issue #2215).

### Footer Colophon Watermark

The oversized footer colophon in `src/components/layout/footer/Colophon.astro`
is decorative display texture, not content. It must stay `aria-hidden="true"`
and carry `data-dnb-design-exception="decorative-low-contrast"`. At rest it must
stay visually low contrast: `olive-100` in light mode and `olive-900` in dark
mode. This is an intentional exception to the site's general text contrast
rule, so assistants must not replace it with accessible text colours. The outer
wrapper uses a height derived from `--colophon-title-size` and clips overflow,
while the word itself is absolutely anchored slightly below the frame's bottom
edge. This keeps the watermark visibly cut off instead of sitting fully inside
the document flow.

On hover, a full spectrum floods into the word from the side where the pointer
enters, and drains out to the side where it leaves: the `colophon-spectrum-*`
tokens from red through orange, yellow, the brand green (`primary-500`), sky,
and blue to violet. The whole word, including the spectrum, is drawn at 50%
opacity (`opacity-50`), which softens both the watermark and the spectrum. The spectrum is a `::after` copy of the
word (`content: attr(data-text)`) clipped to the text, on top of the olive word.
A mask with a 24% soft edge reveals it; the edge position
(`--colophon-front`, a registered `@property`) moves from `-15%` at rest to `115%`
at full hover. The side only sets the mask angle (90deg from the left, 270deg
from the right). A small script in the component sets the side on
`pointerenter` and `pointerleave`, and keeps the current side while a flood or
drain is still running, so the edge never jumps. At rest the mask hides the
copy completely, so no colour shows at the glyph edges. The flood takes `900ms`
with the site's link curve, `cubic-bezier(0.25, 0.46, 0.45, 0.94)`, so the
front stays visible as it travels. The drain takes `450ms` with an accelerating
`cubic-bezier(0.4, 0, 1, 1)`. While the pointer stays, the spectrum keeps
swaying: the 106%-wide spectrum drifts across its full range over `7s`
(alternating), and its angle (`--colophon-angle`, a registered `@property`)
tilts between `84deg` and `96deg` over `5s`. Both use `ease-in-out`, start `900ms`
after hover, run only while hovered, and need
`prefers-reduced-motion: no-preference`. Under reduced motion, the colours
change at once without the sweep or the sway. Browsers without
`background-clip: text` or `mask-image` keep the olive colours, with the
`olive-200` / `olive-800` hover; without the script, the spectrum floods from
the left. Touch devices show the spectrum after a tap. This hover is the only
place where non-primary hues (including orange and red) and a colour
transition other than `transition-colors duration-300 ease-in-out` are allowed.

The oversized footer colophon in `src/components/layout/footer/Colophon.astro`
is decorative display texture, not content. It must stay `aria-hidden="true"`
and carry `data-dnb-design-exception="decorative-low-contrast"`. It must stay
visually low contrast: `text-olive-100 hover:text-olive-200` in light mode,
`dark:text-olive-900 dark:hover:text-olive-800` in dark mode. This is an
intentional exception to the site's general text contrast rule, so assistants
must not replace it with accessible text colours. The outer wrapper uses a
height derived from `--colophon-title-size` and clips overflow, while the word
itself is absolutely anchored slightly below the frame's bottom edge. This keeps
the watermark visibly cut off instead of sitting fully inside the document flow.

<!-- vale DNBWriting.Spelling = NO -->
## Do's and Don'ts
<!-- vale DNBWriting.Spelling = YES -->

* **Do** use `font-changa` only for headings and display text - never for body copy or code.
* **Do** write theme overrides in scoped Astro `<style>` blocks as `:global(:where([data-theme="dark"])) .selector`. **Don't** write `:where([data-theme="dark"]) .selector` there: Astro scopes the ancestor too (`[data-astro-cid-…]:where(…)`), and `<html>` never carries the scope id, so the dark rule silently never applies.
* **Do** apply the primary colour exclusively to interactive primary actions (calls to action, hover states). One per screen is ideal.
* **Don't** add box-shadows in dark mode - use `outline outline-white/10` to define surfaces instead.
* **Do** maintain WCAG AA contrast (4.5:1 for normal text). The `on-surface` / `on-surface-dark` tokens are calibrated for this.
* **Don't** apply the contrast rule to elements marked `data-dnb-design-exception="decorative-low-contrast"` - they are hidden from assistive technology and intentionally fail contrast as decorative background texture.
* **Don't** use `rounded-xl` on outer containers - it belongs only to images inside cards.
* **Don't** introduce font weights above 400 for Changa One - no bold weight exists in the loaded font file.
* **Do** use `transition-colors duration-300 ease-in-out` for all colour-based hover transitions to maintain consistent motion rhythm. The footer colophon hover spectrum is the only exception (see "Footer Colophon Watermark").
* **Don't** add decorative gradient backgrounds or overlapping colour layers to page sections - depth comes from tonal step-ups, not colour mixing.
* **Do** respect `prefers-reduced-motion` - the LetterGlitch canvas animation, view transitions, all keyframe animations, and the Lenis smooth-scroll instance (`src/layouts/Site.astro`) must be gated behind the `no-preference` media query. Under `reduce`, Lenis is not constructed at all and the page falls back to the native `scroll-smooth` class already on `<html>`.
* **Do** prefix any temporary debugging class with `debug` (for example
  `debug-outline`) if one is ever needed, so it can't be mistaken for an
  intentional style and is easy to search for before committing.
* **Do** derive tinted/frosted surfaces (header, popovers, breadcrumb pills) from `var(--background)` via `color-mix()` or a black/white opacity overlay - never pick an independent gray/olive shade for a "raised" or "frosted" look. See "Deriving tinted surfaces from `--background`" above.
* **Don't** give the same tinted surface a different opacity per theme (for
  example 70% light / 92% dark) - share one value via a custom property so light
  and dark can't drift apart.
* **Don't** extend the `olive` surface scale into structural neutrals - text, borders, and muted-foreground stay on `gray`. `olive` is reserved for `--background` and things derived from it.
* **Do** use the shadcn primitives (`Input`/`Textarea` in `src/components/forms/`, `Button`/`Card` in `src/components/shared/elements/`) as the canonical class recipe for form-like elements, even when the actual markup is a native, vanilla-JS-driven element rather than a hydrated React island.
* **Don't** rely on `@tailwindcss/forms`' class-strategy names like `form-input` - this project runs the plugin in `base` strategy, so that class doesn't exist and silently does nothing.
* **Don't** introduce off-brand accent hues (indigo, blue, etc.) left over from a copied template - map every interactive/active/focus state to the primary CTA shade or the green link pair. The footer colophon hover spectrum is decorative, not an accent, and is the only exception.
* **Don't** use `orange` for anything - it is unused legacy, present only in the `devtools` components and retired prototypes. **Don't** use `red` as an accent or brand colour either - it is reserved for `destructive`/`danger`/error states only. The only exception for both is the footer colophon hover spectrum.
* **Don't** reintroduce a per-theme override of the `grey`/`gray-*` scale - it maps to `mist` once, in the shared `@theme inline` block in `src/styles/theme.css`, and must stay identical in light and dark mode.

## Footer portrait eyes

The footer portrait retains its existing size, radius, link, and layout. Eye geometry is calibrated to the 400px source: the gaze starts at the centres of the eye whites, (138, 158) and (222, 158), with 18px pupil sprites and elliptical travel bounded by 8px horizontally and 7px vertically, so that the pupils reach the edge of the white. Without a known pointer, the pupils rest at their original positions, (144, 154) and (220, 155). These are image coordinates, scaled with the portrait, rather than theme spacing values. Pupils use the original portrait pixels and colours. Movement follows pointer events directly without easing or an idle animation loop, only while the portrait is visible and motion is allowed. The last pointer position is remembered while the portrait is off screen and across page swaps, so the eyes look at the cursor as soon as the portrait appears. Touch does not prevent scrolling and resets on release or cancellation. Reduced motion and the no-script path show the original static portrait. Preserve these boundaries and fallbacks when changing the portrait.

## GitHub contribution calendar

The footer contribution calendar spans the full terminal grid below both columns. Its heading uses the existing footer prompt treatment, displaying `gh api graphql` with a muted user prefix and the accessible name "GitHub activity". This is a terminal-style label, not an executable control or a claim that the command is built into GitHub CLI. Calendar output uses JetBrains Mono at `text-sm lg:text-base`; summary and month labels use `gray-600 dark:gray-400`, matching other terminal output. Its local `--github-activity-0` to `--github-activity-4` properties map activity levels to `grey-200` (`grey-800` in dark mode), `primary-200`, `primary-400`, `primary-600`, and `primary-800`. Levels come from each day's contribution count on a logarithmic scale relative to the busiest day shown: level 1 from one contribution, and levels 2, 3, and 4 above the fourth root, the square root, and the three-quarter power of the maximum. GitHub's linear `contributionLevel` is not used, because one exceptionally busy day put almost every other day into level 1. Dark mode keeps the same order, so the busiest days are the darkest green. Calendar geometry uses 12px minimum day widths and row heights, a 4px gap, 2px corners, and 12px month labels. Weeks stretch equally across the available width and overflow horizontally on narrow screens. The grid keeps its 8px inline gutters. Its month row is 1.2rem high. The calendar reserves seven 0.75rem day rows, seven 0.25rem gaps, and the month row before loading; the existing 1rem vertical padding remains. The summary reserves the natural wrapped height of its error message with an invisible, assistive-technology-hidden copy. Loading, success, and error occupy the same space without a new animation. On failure, the reserved calendar area contains an underlined "View GitHub activity" link to the canonical GitHub profile. It is vertically centred, left aligned, and has a minimum 44px target height; it remains outside the decorative grid and appears only after failure. The day grid is a static, decorative illustration of the accessible annual contribution summary. It is hidden from assistive technology and has no individual controls, tooltips, or hover scaling. Preserve its palette, full-width placement, and contained horizontal scrolling.

## Federated share links

Instance-aware share links retain the existing share-bar styles and use the browser's native prompt for server selection. The prompt opens only after activation and pre-fills the saved server, so visitors can change or cancel it. Keep the small `click` listener separate from the handler loaded on demand; no hover, viewport, or page-load initialisation of instance handling. Static networks and the default-instance no-script fallback remain ordinary links. No custom prompt colours, dimensions, or animation are introduced.

## Footer mobile targets

Below 48rem, standalone footer navigation, social links, policy links, feeds, web ring controls, and the pledge badge have a 44px minimum width and height. Inline prose and copyright links retain their natural text flow. The web ring controls wrap when needed. Desktop spacing remains unchanged.

## Footer text enlargement

Footer columns and fact values can shrink within their grid tracks. The portrait keeps its square aspect ratio and caps its width at the available column width. Fact values allow emergency word wrapping. Each uptime unit stays together when it fits, and wraps internally only when it is wider than its available line. The terminal column gap grows up to 64px, the existing `2xl` spacing value, so twelve grid tracks cannot overflow solely from enlarged gaps. Feed links wrap as a group when needed. These constraints preserve the normal-size layout while supporting enlarged text.

## Footer end order

Below 48rem, the footer end shows the `Static.Quest` web ring first, feeds on their own row second, and privacy and security links third. The pledge badge follows. At wider sizes, the existing privacy, security, feeds, web ring, and pledge arrangement remains.

## Adaptive mobile header

Below a 48rem header container width, evaluated at the current root text size, header regions wrap naturally when the brand and controls cannot share a row. The theme, menu, and search controls stay together below the brand when needed. Horizontal outer padding and gaps cap at 16px; the control gap caps at 8px, using the existing spacing scale. The brand logo scales down to the available width at enlarged text sizes instead of wrapping. The compact navigation trigger follows this same container condition. The menu follows the measured header height; search follows the controls row. Closed menus are inert, Escape closes the menu and restores focus, and opening search closes the menu. Keep the desktop layout and approved corner theme field unchanged.

## Compact scrolled brand

The compact header shows the small brand only after the large site title leaves view. It shows the combination mark at 1.75rem high, with no horizontal link padding, and a minimum 2.75rem target height. At normal mobile text size, the title stays left and theme, menu, and search controls stay right in one row. The initial view retains the large title above the controls. Enlarged text may still wrap the controls to keep every action available. The wide-layout brand remains unchanged.
