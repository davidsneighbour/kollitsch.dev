---
title: BlogHeading
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders the top of a blog listing page: heading, introduction, links to the years, and the position in the listing.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/taxonomy/BlogHeading.astro` |
| Data | none |
| Tests | [`src/components/content/taxonomy/BlogHeading.test.ts`](../../../../src/components/content/taxonomy/BlogHeading.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required | Heading text |
| `posts` | `CollectionEntry<"blog">[]` | required | Posts shown on the page; used for the date range |
| `currentPage` | `number` | required | Number of this page, starting at one |
| `totalPages` | `number` | required | Total number of pages |
| `intro` | `IntroPart[]` | `undefined` | Short introduction to the listing, shown only on its first page. An `IntroPart` is plain text, or an object with `href` and `text` for a link |
| `year` | `string` | `undefined` | The year of a year page; without it, "All" is marked as the current listing |

## Usage

```astro
---
import BlogHeading from '@components/content/taxonomy/BlogHeading.astro';
---

<BlogHeading title="Blog" posts={posts} currentPage={1} totalPages={16} />
```

## Behaviour

This component has no client-side behaviour. The row of links comes from `getBlogYears()`, so a new year appears with its first post. The last line shows the page number and the date range of the posts from `formatDateRange()` in `src/utils/datetime.ts`, for example "Page 1 of 16, 26 May to 23 December 2026". See "Years above the blog listing" in `documentation/established-features.md`.
