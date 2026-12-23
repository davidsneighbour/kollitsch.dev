---
title: Tags
tags: []
created: 2026-07-28T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Tags connect blog posts, tag archive pages, featured tag cards, and the public
tag overview. See [Frontmatter](frontmatter.md) for the complete frontmatter
property index.

## Source Files

| Area | File |
| --- | --- |
| Tag metadata | `src/content/tags/*.md` |
| Tag schema | `src/content.config.ts` |
| Tag helpers | `src/utils/tags.ts` |
| Tag overview | `src/pages/tags/index.astro` |
| Tag groups on the overview | `src/data/tag-groups.ts` |
| Tag search rules | `src/utils/tag-search.pure.ts` |
| Tag archive routes | `src/pages/tags/[tag]/page/[page].astro` |
| Weighted cloud | `src/components/content/taxonomy/TagCloud.astro` |
| Search field | `src/components/content/taxonomy/TagFilter.astro` |
| Flat list | `src/components/content/taxonomy/TagList.astro` |

## Post Tags

Posts list tags in blog frontmatter. Tags are normalised by `src/utils/tags.ts`
before they are used for URLs, counts, aliases, and display labels.
Write tag ids in lowercase kebab-case: words are separated with dashes, never
spaces, underscores, camel case, PascalCase, leading hash marks, or
slash-prefixed route aliases. Use only lowercase ASCII letters, digits, and single dashes. Do not use leading dashes, trailing dashes, or consecutive dashes.

```yaml
---
title: Example Post
tags:
  - astro
  - 100-days-to-offload
---
```

Write post tags as a YAML block list, with one tag per line. Do not use an inline YAML array:

```yaml
tags: ["astro", "100-days-to-offload"]
```

Every tag used by a post can generate a tag archive route. A tag does not need a
metadata file to get a route, but metadata files are preferred for tags that
need a controlled label, aliases, featured-card data, or overview options.

Set `publishEmptyArchive: true` to give a tag a public archive before any post uses it. The archive shows the tag description and an empty-state message. The tag overview still uses post counts.

## Tag Metadata

Each file in `src/content/tags/` describes one canonical tag. The required
fields are `id` and `title`.

```yaml
---
id: 100-days-to-offload
aliases:
  - 100daystooffload
hideInTagCloud: true
title: "100 Days To Offload challenge"
linktitle: "100 Days To Offload"
badge:
  variant: green
  icon:
    name: bookmark-check-fill
    position: inline-start
description: "Read more about this in the [blog post](/blog/2022/100daystooffload/) and see the [100 Days To Offload](https://100daystooffload.com/) website for more information."
cover:
  type: image
  src: tags/100daysToOffload.jpg
  title: "100 Days To Offload badge"
---
```

| Field | Required | Purpose |
| --- | --- | --- |
| `id` | yes | Canonical lowercase kebab-case tag id used for URLs and alias resolution |
| `title` | yes | Full title for tag metadata and card contexts |
| `linktitle` | no | Plain-text label used in tag links; falls back to `title` |
| `aliases` | no | Lowercase alternative names that resolve to the canonical tag, and that the tag search finds, for example `js` for `javascript` |
| `badge` | no | Badge presentation metadata; see [Tag Badges](#tag-badges) |
| `description` | yes | Non-empty, Markdown-capable tag description; the tag page renders it in the intro. The meta description and the tag card use its plain text |
| `featured` | no | Enables the tag card on the tag overview when the tag is present |
| `weight` | no | Sort weight for featured-tag helpers; defaults to `0` |
| `cover` | no | Cover image or video metadata for tag cards |
| `hideInTagCloud` | no | Hides the tag from the default weighted cloud only |
| `publishEmptyArchive` | no | Generates an archive route even when the tag has no posts |

## Tag Badges

Use `badge` when a tag needs a specific chip treatment in tag lists, tag clouds,
or post metadata. The object follows the local
[`Badge`](../components/shared/elements/badge.md) component model, which mirrors
the shadcn badge pattern: choose a `variant`, then add optional custom classes
only when a variant is not enough.

```yaml
---
id: 100-days-to-offload
badge:
  variant: green
  class:
    - bg-green-50
    - text-green-700
    - dark:bg-green-950
    - dark:text-green-300
  icon:
    name: bookmark-check-fill
    position: inline-start
---
```

| Field | Required | Purpose |
| --- | --- | --- |
| `variant` | no | Badge template: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`, `green`, `gray`, or `red` |
| `class` | no | Extra Tailwind classes as a string or list; appended after the variant classes |
| `icon.name` | no | Icon name registered in `src/utils/icon-names.ts`, rendered inside the badge via `@components/shared/elements/Icon.astro` |
| `icon.position` | no | `inline-start` or `inline-end`; defaults to `inline-start` |
| `icon.color` | no | Optional inline CSS `color` override for the icon |

Do not use the old top-level `class` or `icon` fields for new tag metadata.
Keep presentation metadata under `badge`.

Omit `variant` entirely unless a tag genuinely needs to look different from
every other tag. The `Badge` component's own default (`variant` unset) already
renders in the site's green brand style, so most tags need only `badge.icon`.
Setting `variant: gray` (or any other named variant) is a deliberate visual
override, not a neutral/default choice — it was mistakenly applied to a few
"special" tags (`David's Neighbour`, `Kurzschnitte`, `For the OCD inflicted`)
and made them look disabled instead of matching the rest of the tag cloud.

## Tag Overview

The tag overview at `/tags/` has two different tag sets:

- The default weighted cloud uses `getTags({ order: 'label-asc' })`, so it
  respects the configured tag threshold.
- The search index uses `getTags({ order: 'label-asc', threshold: 1 })`, so it
  can find every tag with at least one post.

The search field displays the note "Search also finds the tags not shown here, most of them with a single post." The visible cloud is intentionally smaller, while search can surface single-use tags and tags hidden from the default cloud.

Above the groups, one row shows the six most used topics. It is calculated from the post counts and needs no maintenance.

The page shows the tags in three groups, each with its own heading and cloud: topics, formats (what kind of post it is), and series and projects. `src/data/tag-groups.ts` lists the tag ids of the last two groups. A tag that is not listed there is a topic, so add an id only when a new tag describes a format, a series, or a project. A group without matches is hidden during a search.

The weighted font-size range is calculated for each group, and only from tags visible in the default cloud. Search-only matches use the smallest size instead of affecting the scale.

## Renaming or merging tags

Counts use the tag as it is written in each post, so an alias alone does not merge two tags. To rename or merge a tag:

1. Change the tag in every post that uses it.
2. Add a `301` redirect from the old tag page to the new one in `public/_redirects`.
3. Remove the old id from `src/data/tag-groups.ts` if it is listed there.

`src/data/tag-groups.test.ts` fails when a post or a group uses a redirected tag, or when a redirect points to a tag without posts.

## Hiding Noisy Tags

Use `hideInTagCloud: true` when a tag is useful for post metadata or archives
but too noisy for the public overview. This is intended for challenge, migration,
or operational tags that appear on many posts.

```yaml
---
id: 100-days-to-offload
hideInTagCloud: true
title: "100 Days To Offload challenge"
---
```

`hideInTagCloud` only affects the default tag cloud. The tag remains available
for:

- post frontmatter,
- tag archive routes,
- tag links from posts,
- tag search on `/tags/`.

Do not use `draft: true` to hide an otherwise published tag from the cloud.
Draft visibility is for blog-post publication state, not tag overview curation.

## Featured Tags

Tag cards in the "Series and projects" section of the overview come from `getFeaturedTagEntries()`. Set
`featured: true` on a tag metadata file to make it eligible, and use `weight` to
control weight-first ordering.

In production, the overview filters featured cards against the visible cloud tag
ids. A tag hidden with `hideInTagCloud: true` is therefore also omitted from the
featured-card grid on that page.

## Component References

- [`TagCloud`](../components/content/taxonomy/tag-cloud.md)
- [`TagFilter`](../components/content/taxonomy/tag-filter.md)
- [`TagList`](../components/content/taxonomy/tag-list.md)
- [`Tag`](../components/content/taxonomy/tag.md)
