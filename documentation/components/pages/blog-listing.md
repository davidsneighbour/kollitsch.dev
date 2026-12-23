---
title: BlogListing
tags: []
created: 2026-12-23T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders one complete page of the blog listing, so that `/blog/`, its following pages, and the year pages stay the same.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/pages/BlogListing.astro` |
| Data | none; the texts come from `src/utils/blog-listing.pure.ts` |
| Tests | [`src/components/pages/BlogListing.test.ts`](../../../src/components/pages/BlogListing.test.ts), [`src/utils/blog-listing.pure.test.ts`](../../../src/utils/blog-listing.pure.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `posts` | `CollectionEntry<"blog">[]` | required | The posts of this page |
| `currentPage` | `number` | required | Number of this page, starting at one |
| `totalPages` | `number` | required | Total number of pages |
| `year` | `string` | `undefined` | Set on the year pages |

## Usage

```astro
---
import BlogListing from '@components/pages/BlogListing.astro';
---

<BlogListing posts={posts} currentPage={1} totalPages={16} />
```

## Behaviour

This component has no client-side behaviour. It includes the layout with the compact masthead, the `Blog` schema, [`BlogHeading`](../content/taxonomy/blog-heading.md), the cards ([`Preview`](../content/article/preview.md)), and [`Pagination`](../content/navigation/pagination.md).

The last page of a listing leads on, below the pagination. A year links to the next older year with posts ("Older: posts from 2023"). The end of the blog, which is also the end of the oldest year, has a closing line with links to the tags and the search.

The cards stand in one column on phones and in two columns from 640px. A third column would make the cards so narrow that most summaries are cut.

The introduction of `/blog/` links its subjects to their tag pages. The list is in `src/utils/blog-listing.pure.ts`.

`describeBlogListing()` gives every page its own title and description. The layout reads the title only from `post.data`; a `title` prop would be ignored without a warning. `/blog/1/` redirects to `/blog/` (`src/data/redirects.json`).
