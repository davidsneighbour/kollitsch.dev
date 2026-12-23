---
title: Search
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Renders the site search on `/find/`: a field, the matching tags, and a list of results from the [Pagefind](https://pagefind.app/) index.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/features/search/Search.astro` |
| Data | the Pagefind index in `pagefind/` under `BASE_URL`, and the word list `/find/words.json` (`src/pages/find/words.json.ts`) |
| Logic | [`src/utils/site-search-engine.ts`](../../../../src/utils/site-search-engine.ts), with its rules in [`src/utils/site-search.pure.ts`](../../../../src/utils/site-search.pure.ts); the header search uses the same files |
| Tests | [`src/components/features/search/Search.test.ts`](../../../../src/components/features/search/Search.test.ts), [`src/utils/site-search-engine.test.ts`](../../../../src/utils/site-search-engine.test.ts), [`src/utils/site-search.pure.test.ts`](../../../../src/utils/site-search.pure.test.ts), [`src/data/search-index.test.ts`](../../../../src/data/search-index.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `queryParam` | `string` | `"q"` | URL parameter that keeps the query |
| `pageSize` | `number` | `10` | Results shown at first, and added by each "Show more results" |
| `tags` | `SearchTag[]` | `[]` | Tags to offer above the results, in the order of their importance |

The slot `start` holds what the page offers before a search, and when a search finds nothing or fails.

## Usage

```astro
---
import Search from '@components/features/search/Search.astro';
---

<Search />
```

```astro
---
import Search from '@components/features/search/Search.astro';
import { getTags } from '@utils/tags.ts';

const tags = await getTags({ order: 'count-desc', threshold: 1 });
---

<Search queryParam="q" pageSize={10} tags={tags}>
  <p slot="start">Browse <a href="/tags/">all tags</a>.</p>
</Search>
```

Use the component once per page, because the field has a fixed `id`.

## What the index contains

Pagefind indexes only elements with `data-pagefind-body`, and skips every page without one. Tag pages, list pages, and the 404 page are therefore not in the index. The header search uses the same index.

- **Posts:** `Post.astro` marks the article when it has the prop `searchable`. Only the page of the post sets it, because the home page also shows a full post, which would then be in the results twice. The cover, the table of contents, and everything after the text have `data-pagefind-ignore`.
- **Pages:** `ContentPage.astro` marks a page only when its front matter has the following setting. `src/data/search-index.test.ts` holds the list of these pages.

```yaml
config:
  pagefind: true
```

Both layouts also put the description into the index, as the metadata `description`. `pagefind-index.ts` leaves out the hidden label "Terminal window" of code blocks.

The index must exist in `dist/pagefind/`. `npm run build` creates it; after a bare `astro build`, or when `dist/pagefind/` was deleted, run `npm run build:pagefind`. The dev server serves `/pagefind/` from `dist`, so it shows the content of the last build, and warns at start when the index is missing.

## Behaviour

- **Order:** results are in the order of relevance. Do not sort by date, because new weak matches would then be above better answers.
- **URL:** the query is in the URL while the visitor types, so reload, Back, and shared links restore it. The number of loaded results is in the history state (`searchShown`), beside Astro's scroll position. Back restores both.
- **All words:** a result must have all words of the query. Quotes search for an exact phrase. When pages have all words, the search stops here.
- **Partial matches:** otherwise, `runSearch()` ignores filler words, such as "how" and "to", and looks for each other word. `pickBestWords()` then chooses the words that occur together. It prefers rare words, the last words of a question, and groups with more than two pages. The status names what happened, for example `No post has all words. 6 results for "git branch"` or `No match for "worktree". 47 results for "git"`.
- **Typing errors:** a word with at least five letters and one wrong, missing, extra, or swapped letter is corrected with the words of titles and tags. The status asks `Did you mean "tailwind"?`, and the page shows those results.
- **Similar words:** Pagefind shortens unknown words until something matches. Such a page is a result only when a word shares at least five letters, and half of the query word. At most five of them show (`MAX_WEAK_RESULTS`), as "similar results". "C#" and "C++" keep their symbols.
- **Text of a result:** when the title matches the whole query, the description of the post shows. Otherwise the text is the passage with the most matches (`createPassage()`), with "…" where it is cut. The date shows for posts, and "Page" for pages.
- **Lost connection:** Pagefind returns an empty list when it cannot download a part of the index. Before it says that nothing matches, the engine requests `pagefind-entry.json`, and the page shows the connection text if that fails.
- **Tags:** tags that match the query, or its corrected form, show above the results.
- **Before a search, and without results:** the page shows the slot `start`: on `/find/`, a hint about phrases, the most used topic tags, and the latest posts. The same content shows when the index cannot be loaded; the next search tries again.
- **Keys:** the up and down arrow keys move between the field and the results.
- **Page title:** the query is in the title of the page, so that tabs and the history differ.
- **Focus:** the field has focus when the page opens without a query. `Ctrl+K` or `Cmd+K` moves the focus to it. The clear button and Escape empty the field and keep the focus there. "Show more results" moves the focus to the first new result.
- **Status:** the visible count changes with each search. A hidden element with `role="status"` gets the same text one second later, so that slow typing is not announced letter by letter. It also announces how many results show after "Show more results".
- **Statistics:** one search sends one Matomo event with the number of pages that have all words, or 0 when the search had to change the query, after the query stays the same for 1.5 seconds, after Enter, or when the visitor opens a result. Queries with one or two letters, and restored searches, send none.
- **Without JavaScript:** a short text with links to the posts and tags replaces the search.

The search in the navigation bar is [`PageFind`](../../layout/header/search/page-find.md).
