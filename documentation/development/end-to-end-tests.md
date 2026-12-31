---
title: End-to-end tests
tags: []
created: 2026-12-31T00:00:00+07:00
updated: 2026-12-31T00:00:00+07:00
---

The Playwright specs in `src/test/**/*.spec.ts` run in Chrome against an Astro dev server on port `4400`, one test at a time. They are divided into two groups.

| Group | Checks | Runs |
| --- | --- | --- |
| Release tests (no tag) | Functions that visitors need: contact form, search, post pages and links, accessibility, post cards, share links, theme switch, breadcrumb menu | Before every release, and daily |
| Details tests (`@details`) | Appearance, motion, layout, and the code playgrounds | Daily |

```bash
npm run test:e2e:release   # Release tests
npm run test:e2e           # All tests
```

Run all tests before you commit a change to a component that has `@details` tests.

## Choose the group

A new test is a release test by default. Add the tag only when the site still works for visitors if the test fails:

```ts
test.describe('Header animation', { tag: '@details' }, () => {});
```

## Daily run

The `Daily end-to-end tests` workflow (`.github/workflows/e2e-tests.yml`) runs all tests against the code on `main` every day at 20:30 UTC, and on demand from the Actions tab. It does not test the live site; see [Live site smoke tests](live-site-tests.md) for that.

A failed run uploads the Playwright report and sends a Discord message. The message needs the repository secret `DISCORD_MONITORING_WEBHOOK_URL`. Without it, the notification job shows a warning.

## Reliability

The tests are not retried, because retries hide flaky tests. The rules for reliable tests are in `.agents/instructions/src-tests.instructions.md`.
