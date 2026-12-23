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

Renders a full-viewport (`height: 100svh`) section with a large "404" heading over the background image, and an explanatory message. The height of the "404" depends on the width and the height of the window, so that the text ends above the raised hand in the photo.

Five [`IconLink`](../shared/links/icon-link.md) options lie on their own surface at the bottom of the screen, away from the hand: Go Back, Home, All posts (`/blog/`), Search (`/find/`), and Contact Us. Each is 44px high. Go Back is a button that stays hidden until a script finds a previous page in the history.

An inline `<script>` pushes a Matomo `trackEvent` (category `"Issue"`, action `"404 - Not Found"`, name is the current pathname) and sets a `404` custom dimension, both on initial load and once per view-transition navigation into a 404 route (via a one-time `astro:after-swap` listener).
