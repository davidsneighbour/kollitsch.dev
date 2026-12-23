---
title: PostImage
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders a post's or tag's cover, resolving it to either a responsive `<Picture>`, a plain `<img>` fallback, a [`Youtube`](youtube.md) embed, or a [`Vimeo`](vimeo.md) embed, with optional draft badge, and caption overlay.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/media/PostImage.astro` |
| Data | none; resolves the cover via `resolveCover()` in [`src/utils/cover.ts`](../../../../src/utils/cover.ts) |
| Tests | [`src/components/content/media/PostImage.test.ts`](../../../../src/components/content/media/PostImage.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `post` | `CollectionEntry<"blog" \| "tags">` | required | The entry whose `data.cover` should be rendered |
| `classes` | `string` | `"w-full max-w-full h-auto"` | Classes applied to the rendered image; any `rounded*` classes are also copied onto the `<figure>` so `overflow-hidden` clips at the same corner radius |
| `quality` | `"low" \| "medium" \| "high" \| "max" \| number` | `"high"` | Mapped to a Sharp quality value (30, 60, 82, or 95), or used directly as a number from one to 100 |
| `widths` | `number[]` | `[320, 640, 768, 1024]` | Candidate widths for the responsive `<Picture>`, capped at the source image's actual width |
| `formats` | `Array<"avif" \| "webp" \| "png" \| "jpeg">` | `["avif", "webp", "jpeg"]` | Formats generated for the `<Picture>` |
| `sizes` | `string` | computed via `getTailwindSizes({ base: 3, maxContentWidth: 1280, md: 2, sm: 1 })` | `sizes` attribute for the `<Picture>` |
| `layout` | `"fixed" \| "constrained" \| "full-width"` | `"constrained"` | Layout mode forwarded to `<Picture>` |
| `transitionName` | `string` | `""` | Optional shared-element transition name applied to the root media `<figure>` |
| `dateBadge` | `boolean` | `false` | Shows a permanent date badge (publish date, plus "updated" and the update date when `lastModified` is on a later day) in the top-right corner. Single post pages turn it on. |
| `preview` | `boolean` | `false` | Still image for post cards: no player, no caption, and no controls |
| `priority` | `boolean` | `false` | Loads the image early; only for images on the first screen |

## Usage

```astro
---
import PostImage from '@components/content/media/PostImage.astro';
---

<PostImage post={post} />
```

```astro
---
import PostImage from '@components/content/media/PostImage.astro';
---

<PostImage
  post={post}
  classes="max-w-full aspect-2/1 object-cover rounded-t-4xl"
  widths={[640, 896, 1024, 1280, 1536, 1792, 2048]}
  sizes="(min-width: 1536px) 1024px, (min-width: 1024px) 896px, 100vw"
/>
```

## Behaviour

`resolveCover()` returns one of three cover types, each rendered differently:

- **`video`:** renders either a [`Youtube`](youtube.md) or [`Vimeo`](vimeo.md) embed in a box with the same size classes as an image cover (`object-*` classes are dropped; `aspect-video` is the fallback when no aspect class is passed). A `DRAFT` badge still shows for unpublished blog posts.
- **`image`:** renders a responsive `<Picture>` when image metadata is available (locally imported images), or a plain `<img loading="eager">` fallback otherwise (for example, remote cover URLs). `widths` are capped to the source image's actual width so upscaled variants are never generated. A `DRAFT` badge shows for unpublished blog posts.
- **no cover:** renders nothing when `cover.type` is neither supported media type.

Both media types share one `<figure>` frame and one caption model. When `cover.title` is set and does not only repeat the post title, a caption overlay fades in on hover or keyboard focus (desktop) via `group-hover/postimg:opacity-100` and `group-focus-within/postimg:opacity-100`, or toggles via an info button (44 px hit area, always visible on touch screens) that adds a `.caption-visible` class. The info button is also the keyboard path: it stays in the tab order and shows on focus or hover. Links in the caption take clicks and taps only while the caption is visible, because an invisible link would catch taps on the cover. The overlay and the button are hidden once a video player is activated (`group-has-[.lyt-activated]` and `group-has-[.lv-activated]`).

With `preview`, the cover is only a picture, because the title link of the card covers it (see [`Preview`](../article/preview.md)). A video shows its downloaded poster from `src/assets/images/youtube-thumbnails/` or `vimeo-thumbnails/` and a `Video` badge; without a poster it shows the default image. Only an explicit `cover.alt` becomes the image description.

In all modes, an image description that comes from the caption is plain text: `inlineMarkdownToText()` removes links and other Markdown.

With `dateBadge`, a green badge (the `post-date-badge` token, same treatment as the draft badge) shows the date in the top-right corner at all times, so the date is visible even on covers without a caption. The caption overlay then leaves the date out, so it is never shown twice. The badge hides once a video player is activated. The dates come from `getDateline()` in `src/utils/datetime.ts` (British order, site timezone).

When `transitionName` is provided, the root media `<figure>` receives both `transition:name` and `data-post-preview-media-transition`. The blog preview-card transition uses this to animate cover media separately from the card shell, preserving `object-fit: cover` during the view transition instead of stretching the image snapshot.

An inline `<script>` wires up the mobile caption-toggle button: on `astro:page-load`, it finds every un-initialised `[data-postimage]` figure, guards against re-initialising it via a `data-caption-init` marker, and toggles `.caption-visible` plus `aria-expanded` on click.

`src/components/README.md` flags this component as embedding video fallbacks and cover-image lookups, and asks that all edge cases be re-verified after any future move.
