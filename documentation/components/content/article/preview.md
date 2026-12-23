---
title: Preview
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders a blog post preview card with cover, title, summary, date, and topic, used in blog listing grids.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/article/Preview.astro` |
| Data | none (receives the post via the `post` prop) |
| Tests | [`src/components/content/article/Preview.test.ts`](../../../../src/components/content/article/Preview.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `post` | `CollectionEntry<"blog">` | required | The post to summarise |
| `priority` | `boolean` | `false` | Loads the cover early; only for cards on the first screen |

## Usage

```astro
---
import Preview from '@components/content/article/Preview.astro';
---

<Preview post={post} />
```

## Behaviour

This component has no client-side behaviour.

- **One link:** the title link covers the whole card, as in [`Tag`](tag.md). Nothing else in the card takes clicks or taps, and the card shows an outline when the link has keyboard focus. See "Post cards with one link" in `documentation/established-features.md` before you add a control.
- **Cover:** [`PostImage`](../media/post-image.md) in its `preview` mode, without caption and without a video player.
- **Date and label:** the last line shows the date from `getDateline()`, with "updated" when the post changed on a later day, and one tag. `pickCardTag()` (`src/data/tag-groups.ts`) takes the series of the post, otherwise its topic with the most posts, otherwise its format. A topic with fewer than three posts comes after the format, and a version tag such as `ubuntu-2404` shows as `ubuntu`. It never takes a project or a challenge, such as `100-days-to-offload`. `getCardName()` writes the name, for example "VS Code" for `vscode`; add a new proper name to `cardNames`. Tag pages and the search keep the names from the tag files. The label is plain text, because the card has only one link.
- **Text:** `post.data.title` and `post.data.summary` can contain inline HTML. Titles are cut after three lines, summaries too. Container queries (`@container`) scale the text with the width of the card, not of the viewport.
- **Transitions:** the article and its cover have the transition names from `src/utils/view-transitions.ts`, so both morph into the full [`Post`](post.md) page.
- **Structured data:** the card has none. The [`Blog`](../../seo/schema/blog.md) schema of the listing page describes its posts, and a second entry in the card would repeat them.
- **Title:** never cut, so that long titles stay readable with enlarged text.
