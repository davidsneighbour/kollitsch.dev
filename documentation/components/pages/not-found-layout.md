---
title: NotFoundLayout
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders the full-viewport 404 "Page not found" screen, with a background image, navigation links, and Matomo tracking for the miss.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/pages/NotFoundLayout.astro` |
| Data | none |
| Tests | [`src/components/pages/NotFoundLayout.test.ts`](../../../src/components/pages/NotFoundLayout.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `backgroundSrc` | `string` | required | URL used as the full-bleed `background-image` |

## Usage

```astro
---
import NotFoundLayout from '@components/pages/NotFoundLayout.astro';
---

<NotFoundLayout backgroundSrc="/assets/images/404-background.jpg" />
```

## Behaviour

Renders a full-viewport (`height: 100svh`) section over the background image. The `BrandLogo` with a link to the home page and the "404" stand in the sky of the photo. The size of the "404" depends on the width and the height of the window, so that it ends above the raised hand.

The heading, the message, and five [`IconLink`](../shared/links/icon-link.md) options lie together on one surface at the bottom of the screen: Go back, Home, All posts (`/blog/`), Search (`/find/`), and Contact me. Each option is 44px high. Go back is a button that stays hidden until a script finds a previous page in the history.

The page has no site header, so an inline script applies the stored theme (`kdev-theme`) with the same rule as `ThemeSelector.astro`: dark, unless the visitor chose another theme. In the dark theme, `background-blend-mode: multiply` darkens the photo.

An inline `<script>` pushes a Matomo `trackEvent` (category `"Issue"`, action `"404 - Not Found"`, name is the current pathname) and sets a `404` custom dimension, both on initial load and once per view-transition navigation into a 404 route (via a one-time `astro:after-swap` listener).
