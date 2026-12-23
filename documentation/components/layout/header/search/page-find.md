---
title: PageFind
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

The quick search in the header: a field with a list of the first results, and a link to all results on `/find/`.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/layout/header/search/PageFind.astro` |
| Data | [`src/utils/site-search-engine.ts`](../../../../../src/utils/site-search-engine.ts), shared with the [search page](../../../features/search/search.md) |
| Tests | [`src/components/layout/header/search/PageFind.test.ts`](../../../../../src/components/layout/header/search/PageFind.test.ts), [`src/test/layout/header/HeaderSearch.spec.ts`](../../../../../src/test/layout/header/HeaderSearch.spec.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `resultsPage` | `string` | `"/find/"` | Page with all results. It gets the query in the parameter `q` |

## Usage

```astro
---
import PageFind from '@components/layout/header/search/PageFind.astro';
---

<PageFind />
```

Use the component once per page, because the list has a fixed `id`. `Header.astro` puts it into the slot `search` of [`NavSearch`](nav-search.md).

## Behaviour

- **Engine:** the search rules, texts, and highlights are the same as on `/find/`. The component does not use the interface of Pagefind (`pagefind-component-ui.js`). Nothing is downloaded before the first search.
- **Link to all results:** the last row is `All results for "..."`. It MUST always be visible while there is text in the field, above all on phones (protected rule in `DESIGN.md`, issue #2311). It is outside the scrolling list, and the script limits the height of the panel to the part of the screen above an open keyboard (`visualViewport`).
- **Enter:** the field is in a normal form, so Enter opens `/find/` with the query. Enter opens a result only when the visitor chose it with the arrow keys. No result is selected at first.
- **Tab:** moves from the field to the link to all results. The list closes when the focus leaves the form.
- **Status:** a line above the results shows when the search changed the query, found nothing, or failed. A hidden element with `role="status"` announces every result count after a pause.

## Extending

The list shows seven results (`MAX_RESULTS`). Change the search rules in the shared files, not here, so that both searches stay equal.
