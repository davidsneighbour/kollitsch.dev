---
title: TagFilter
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders a search input that filters matching tag lists elsewhere on the page, matched by a shared `filterId`.

See the content-level [tags documentation](../../../content/tags.md) for how the
tag overview combines the default cloud with all-tag search.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/taxonomy/TagFilter.astro` |
| Data | none; matching rules in [`src/utils/tag-search.pure.ts`](../../../../src/utils/tag-search.pure.ts) |
| Tests | [`src/components/content/taxonomy/TagFilter.test.ts`](../../../../src/components/content/taxonomy/TagFilter.test.ts), [`src/utils/tag-search.pure.test.ts`](../../../../src/utils/tag-search.pure.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `filterId` | `string` | `"default"` | Must match the `filterId` passed to the target `TagList` or `TagCloud`; sanitised before being used in the input's `id` |
| `note` | `string` | none | Optional explanatory note rendered between the input and the live status |
| `placeholder` | `string` | `"Search tags..."` | Search input placeholder text |
| `queryParam` | `string` | none | URL parameter that keeps the query, so that Back, reload, and shared links restore the search. Use a different name for each filter on a page |
| `counts` | `{ visible: number; total: number }` | none | Tag counts for the status text before a search. Rendered on the server, so that the page does not move when the script starts |

## Usage

```astro
---
import TagFilter from '@components/content/taxonomy/TagFilter.astro';
import TagList from '@components/content/taxonomy/TagList.astro';
---

<TagFilter filterId="tag-cloud" />
<TagList tags={allTags} filterId="tag-cloud" />
```

The tag overview passes a short note instead of using a long placeholder:

```astro
<TagFilter
  filterId="tag-cloud"
  note="Tags with a single post are hidden. Search includes all tags."
  queryParam="q"
/>
```

## Behaviour

Renders a `type="search"` input, the optional note, and one live region (`aria-live="polite"`) for the result count. The script initialises every `[data-tag-filter]` root on `astro:page-load` (and once immediately for non-router loads):

- It collects every `a[data-label]` inside the `[data-tag-filter-list]` elements with the same `data-tag-filter-id`.
- A leading `#` in the query is ignored, and spaces, underscores, and dashes are equal.
- Links whose label contains the query are shown, and the matching characters are highlighted. When no label contains the query, the search falls back to labels or single words that are one typing error away (one wrong, missing, extra, or swapped letter, for queries of four characters or more), and then to labels that contain its characters in order and close together. The status then says that there is no exact match.
- Links with `data-tag-filter-default-hidden="true"` are visible only during a search.
- An ancestor with `data-tag-filter-group` is hidden while its list has no visible link, so that no heading stands above an empty list.
- The note is hidden during a search, because it describes the default view. This also applies to every element with `data-tag-filter-default-only` set to the same `filterId`, for example the tag cards.
- Without an exact match, a link offers the search across all posts and passes the query to `/find/?q=`.
- With `queryParam` set, the query is written to the URL with `history.replaceState`, which keeps Astro's scroll state and adds no history entry.

Without JavaScript, the whole component is hidden (`@media (scripting: none)`), because the search cannot work.

[`TagList`](tag-list.md) ships its own older filtering script, scoped to a single list. The two are not unified.
