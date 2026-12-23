---
title: TagCloud
tags: []
created: 2026-07-28T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders a weighted, filterable cloud of tag links.

See the content-level [tags documentation](../../../content/tags.md) for tag
metadata fields, overview setup, and hiding noisy tags from the default cloud.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/taxonomy/TagCloud.astro` |
| Data | none (receives tags via the `tags` prop, typically produced by [`src/utils/tags.ts`](../../../../src/utils/tags.ts)) |
| Tests | [`src/components/content/taxonomy/TagCloud.test.ts`](../../../../src/components/content/taxonomy/TagCloud.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tags` | `TagListItem[] \| Map<string, number>` | required | Tags to render; `TagListItem` entries may include `badge` metadata |
| `searchTags` | `TagListItem[]` | `tags` | Optional superset used by `TagFilter`; entries outside `tags` are hidden until the query matches, and may carry their own `badge` metadata |
| `minSize` | `number` | `0.875` | Smallest rendered font size in `rem` |
| `maxSize` | `number` | `1.25` | Largest rendered font size in `rem` |
| `showCounts` | `boolean` | `true` | When `true`, shows the post count after each tag label |
| `filterId` | `string` | `"default"` | Written to `data-tag-filter-id`, matched against a [`TagFilter`](tag-filter.md) with the same `filterId` |

## Usage

```astro
---
import TagCloud from '@components/content/taxonomy/TagCloud.astro';
---

<TagCloud tags={allTagsWithCounts} filterId="tag-cloud" />
```

## Behaviour

`TagCloud` is distinct from [`TagList`](tag-list.md): it scales each link
between `minSize` and `maxSize` based on the tag's post count, while `TagList`
renders uniform pill-style [`Tag`](tag.md) components. Both expose
`data-tag-filter-list` and `data-label`, so they can be filtered by
[`TagFilter`](tag-filter.md).

The main tags index renders one `TagCloud` for each tag group (topics, formats, and series and projects), all with the same `filterId`. Test pages may still use `TagList` when a flat pill list is
the desired component under inspection.

The main tags index filters out tag metadata entries whose
`hideInTagCloud` option is `true` before rendering the cloud. This keeps
high-volume utility or challenge tags addressable through posts and tag routes
without letting them dominate the public overview.

The page passes all tags with at least one post through `searchTags`, so
single-use tags and tags hidden from the default cloud are still discoverable
when filtering.

Each link carries the `aliases` of its tag in `data-aliases`, so that the search finds `javascript` for `js`.

Font-size scaling is calculated from the default visible tags only. Search-only entries render at `minSize` when a query reveals them.

Chips are at least 24px high, and 36px on touch screens. The count is part of the link text, with a screen-reader-only "posts", so a link is announced as "#css 6 posts".

When `tags` or `searchTags` are `TagListItem[]`, each item is rendered through
[`Tag`](tag.md), so `badge.variant`, `badge.class`, and `badge.icon` metadata
from `src/content/tags/*.md` affects both the default cloud and search-only
matches. A plain `Map<string, number>` fallback can still render a cloud, but it
has no tag metadata and therefore uses the default badge treatment.
