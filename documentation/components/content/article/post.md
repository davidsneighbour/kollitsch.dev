---
title: Post
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-25T00:00:00+07:00
---

Renders a full blog post: cover image with date badge, breadcrumbs, title, rendered content, optional source-code links, share widget, single-post pagination, comments, meta information, and structured data.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/article/Post.astro` |
| Data | none (receives the post via the `post` prop) |
| Tests | [`src/components/content/article/Post.test.ts`](../../../../src/components/content/article/Post.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `post` | `CollectionEntry<"blog">` | required | The post to render in full |
| `searchable` | `boolean` | `false` | Puts the post into the index of the site search and shows its related posts. Set only on the page of the post, because the home page also shows a full post |

## Usage

```astro
---
import Post from '@components/content/article/Post.astro';
---

<Post post={post} />
```

## Behaviour

This component has no behaviour of its own; it is a composition root that renders, in order: [`PostImage`](../media/post-image.md) as the cover (with `dateBadge`, so the publish and update dates stay visible on the cover, and without a `link`; 2:1, and 21:9 from the `lg` breakpoint so the text starts higher on wide screens), [`BreadCrumbs`](../navigation/breadcrumbs.md) above the title, a level-1 [`Heading`](../typography/heading.md) without a link (neither the cover nor the title links to the page the reader is already on; title rendered via `set:html`, since `post.data.title` may contain inline HTML) with an optional subtitle, [`Prose`](../typography/prose.md) (which adds the table of contents) for the rendered body, optional [`SourceCode`](../sourcecode/source-code.md) links when `post.data.sourcecode` is present, a [`Komut`](../typography/komut.md) flourish, [`ShareSeparator`](../metadata/share-separator.md), [`PostMeta`](../metadata/post-meta.md), [`RelatedPosts`](../navigation/related-posts.md) on the page of the post, `Giscus` comments, [`PaginationSingle`](../navigation/pagination-single.md) as the last visible item, and the `BlogPosting` schema.

The root `<article>` uses the same `transition:name={getPostPreviewTransitionName(post.id)}` value as [`Preview`](preview.md), so opening a preview card morphs the card into the full article surface and browser back/forward can reverse the transition when the originating card is present. The cover `PostImage` receives the matching `getPostPreviewMediaTransitionName(post.id)` value so cover media transitions separately from the shell and keeps `object-fit: cover` during the morph.

The root article keeps internal padding for title, breadcrumbs, body content, and metadata, while the cover `PostImage` breaks out to the article edge and is clipped by the article surface. This lets the cover span the whole media area without reducing the reading padding for the article body.

`src/components/README.md` flags this component as mixing content rendering, pagination, comments, and schema output, and notes it needs a decomposition plan in a future refactor.
