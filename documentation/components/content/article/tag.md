---
title: Tag (article card)
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders a preview card for a `tags` collection entry: cover image, title, and description. Not to be confused with [`content/taxonomy/Tag`](../taxonomy/tag.md), the small pill-styled tag link.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/article/Tag.astro` |
| Data | none (receives the entry via the `post` prop) |
| Tests | [`src/components/content/article/Tag.test.ts`](../../../../src/components/content/article/Tag.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `post` | `CollectionEntry<"tags">` | required | The `tags` collection entry to summarise |

## Usage

```astro
---
import Tag from '@components/content/article/Tag.astro';
---

<Tag post={tagEntry} />
```

## Behaviour

This component has no client-side behaviour. It renders an `<article transition:animate="slide">` card with a [`PostImage`](../media/post-image.md) cover (`quality="medium"`), an `h3` title, and a description. The surface, radius, and padding follow [`Preview`](preview.md). The title link is the only link: an absolutely positioned `<span>` inside it covers the whole card, and the cover lets pointer events through, except on its caption button for touch screens. The line clamp is on the title text, because a clamp on the heading would count the animated heading rule as a cut-off line. Unlike [`Preview`](preview.md), it does not currently render structured data; the source notes a schema for the tag overview page is still to be added.
