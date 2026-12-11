---
title: BreadCrumbs
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-12T00:00:00+07:00
---

Renders a breadcrumb trail derived from a content file's path, plus its matching `BreadcrumbList` structured data. On blog post breadcrumbs, the year segment and the post (last) segment expand into a year/post switcher when siblings exist.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/navigation/BreadCrumbs.astro` |
| Switcher primitive | `src/components/content/navigation/BreadcrumbSwitcher.astro` |
| Switcher helpers | [`breadcrumb-switcher.ts`](../../../../src/components/content/navigation/breadcrumb-switcher.ts): pure split, space, shift, and scroll calculations |
| Data | derives breadcrumbs via `getBreadcrumbs()`, year/post switcher items via `getBlogYears()`/`getBlogPostsForYear()`, all in [`src/utils/content.ts`](../../../../src/utils/content.ts) |
| Tests | [`BreadCrumbs.test.ts`](../../../../src/components/content/navigation/BreadCrumbs.test.ts), [`BreadcrumbSwitcher.test.ts`](../../../../src/components/content/navigation/BreadcrumbSwitcher.test.ts) (markup and helper behaviour), [`content.test.ts`](../../../../src/utils/content.test.ts) (`getBlogYears()` and `getBlogPostsForYear()` against a mocked collection), [`BreadcrumbSwitcher.spec.ts`](../../../../src/test/content/navigation/BreadcrumbSwitcher.spec.ts) (Playwright interaction, layout from 320 px to 1440 px, a 640 by 360 px viewport for 200 % zoom, newest and oldest post, long titles, a year with one post) |

## Props

`BreadCrumbs.astro`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `path` | `string` | required | The content file's path, passed to `getBreadcrumbs()` to derive the trail |
| `class` | `string` | `''` | Extra classes for the `nav` bar, for example spacing from the caller |

`BreadcrumbSwitcher.astro`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` | required | The unchanged target the plain breadcrumb link would have had |
| `label` | `string` | required | Current label, rendered with `set:html` |
| `items` | `BreadcrumbSwitcherItem[]` | required | Sibling items (`{ id, label, href }`), sorted newest first |
| `currentId` | `string` | required | Id of the current item within `items` |
| `ariaLabel` | `string` | required | Accessible label for the disclosure toggle button |
| `isCurrentPage` | `boolean` | `false` | Sets `aria-current="page"` on the link |

## Usage

```astro
---
import BreadCrumbs from '@components/content/navigation/BreadCrumbs.astro';
---

<BreadCrumbs path={post.filePath ?? ''} />
```

`BreadCrumbs.astro` derives everything the switcher needs from `path` alone — callers never pass year/post data directly. `BreadcrumbSwitcher.astro` itself is a generic, data-agnostic primitive (it does not know it is blog-specific); only `BreadCrumbs.astro` wires it to blog year/post data.

## Behaviour

`BreadCrumbs.astro` renders a `<nav aria-label="Breadcrumb">` with one link per breadcrumb, rendering a `lucide:house` icon in place of the label for the "Home" entry, `set:html` for other labels (since they may contain inline HTML), and a chevron separator between entries. The last entry gets `aria-current="page"`. It also renders [`BreadcrumbList`](../../seo/schema/breadcrumb-list.md) structured data for the same trail. Known caveats from the source: the home icon link isn't currently given an accessible label of its own, and an empty `path` (which would yield no breadcrumbs) isn't specially handled.

On narrow screens, Home, Blog, and the year switcher keep their full width (`shrink-0`); only the last item, the post title, shrinks and truncates with an ellipsis.

For the year segment and the last (post) segment, `BreadCrumbs.astro` renders `BreadcrumbSwitcher` instead of a plain link, passing the full list of blog years (`getBlogYears()`) or the current year's sibling posts (`getBlogPostsForYear()`). `BreadcrumbSwitcher` degrades to the same plain link with no switcher chrome when there is only one item (no siblings to switch between).

When siblings exist, `BreadcrumbSwitcher` renders the unchanged link plus a small disclosure `<button>` (`aria-expanded`/`aria-controls`) next to it — mirroring `NavItem.astro`'s link-plus-toggle composition, so the link's navigate-on-activation behaviour is never overloaded with open/close semantics.

`splitSwitcherItems()` splits the sibling items around `currentId` into two lists. The upper list holds newer items and sits directly above the trigger (`bottom-full`). The lower list holds older items and sits directly below it (`top-full`). A `position: relative` wrapper anchors both lists. The trigger itself shows the active item, so it never moves. The newest item has no upper list. The oldest item has no lower list.

Each item label shows at most two lines (`line-clamp-2`). The item's `title` and `aria-label` keep the full title. The lists use `z-40`. They cover the badges on the cover image (`z-30`) and stay below the sticky header (`z-50`).

When a switcher opens, the script does these steps:

1. Close any other open switcher and add the `.open` class.
2. Give both lists the same width.
3. Fit both lists to the viewport.
4. Scroll the upper list to its end.
5. Focus the trigger link.

A list never flips to the other side of the trigger. To fit the viewport, the script changes the list instead:

- Height: the class `max-h-[min(55vh,32rem,var(--breadcrumb-switcher-space,100vh))]` limits each list. The script sets `--breadcrumb-switcher-space` to the free space next to the list, minus an 8 px gap. For the upper list, that is the space between the sticky `#site-header` and the trigger. For the lower list, that is the space between the trigger and the bottom of the viewport. A list that gets shorter scrolls.
- Width: a list that sticks out on the right moves left with an inline `left` value. It never moves past the left edge.
- Page scroll: this happens only when the switcher opens. If a list gets less than 120 px (about three items), the page scrolls instantly by the missing height. It scrolls only as far as the other list can spare.
- Updates: while a switcher is open, the script measures again on `resize` and on `scroll`, at most once per animation frame. These updates never scroll the page.

Keyboard support inside an open switcher: `ArrowUp`/`ArrowDown` roam between the trigger and sibling links, `Home`/`End` jump to the first/last link, `Escape` closes and returns focus to the toggle button. Dismissal when the pointer goes down outside the panel is a single delegated `document` listener guarded by a flag on `<body>` (resets automatically on Astro view-transition swap, same convention as `NavItem.astro`). Motion respects `prefers-reduced-motion: reduce` via a scoped `<style>` block that collapses the transition to `0.01ms` and drops the translate (the same convention as `Header.astro`'s reduced-motion overrides, not the `motion-reduce:` Tailwind variant).
