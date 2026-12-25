---
title: RelatedPosts
tags: []
created: 2026-12-25T00:00:00+07:00
updated: 2026-12-25T00:00:00+07:00
---

Lists up to three posts on a similar topic below a single blog post, so that readers find more than the next older and newer post.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/navigation/RelatedPosts.astro` |
| Data | `src/data/related-posts.json`, generated and read through `src/data/related-posts.ts` |
| Tests | [`src/components/content/navigation/RelatedPosts.test.ts`](../../../../src/components/content/navigation/RelatedPosts.test.ts) and [`src/utils/related-posts.pure.test.ts`](../../../../src/utils/related-posts.pure.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `post` | `CollectionEntry<"blog">` | required | The post whose related posts are listed |

## Usage

```astro
---
import RelatedPosts from '@components/content/navigation/RelatedPosts.astro';
---

<RelatedPosts post={post} />
```

## Behaviour

This component has no client-side behaviour. It reads the stored ids for the post and looks them up in the `blog` collection, after `filterDraftEntries()`. An id without a visible post is skipped. When nothing remains, the component renders nothing. Each entry shows the title as a link and the description as plain text.

The section is a `nav` element with the heading "Related posts" as its name. The heading has a fixed id, so use the component once per page.

[Related posts](../../../development/related-posts.md) explains how the matches are found.
