---
title: DraftList
tags: []
created: 2026-12-23T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Lists all posts with `draft: true`, so that unfinished posts are easy to find during development.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/pages/DraftList.astro` |
| Data | the `blog` content collection |
| Tests | [`src/scripts/build/build-hooks.test.ts`](../../../src/scripts/build/build-hooks.test.ts) |

## Props

This component accepts no props.

## Usage

The component is a complete page, not a part of another page. `draftListIntegration()` in `src/scripts/build/build-hooks.ts` adds it as a route:

```ts
injectRoute({
  entrypoint: './src/components/pages/DraftList.astro',
  pattern: '/blog/drafts/',
});
```

## Behaviour

This component has no client-side behaviour. The route exists only in the dev server. Do not move the file to `src/pages/`: Astro would then publish the titles and summaries of all drafts. See [draft status](../../content/draft-status.md).
