# Live site smoke tests

Playwright specs under `src/test/live/` run against the deployed production
site (`https://kollitsch.dev` by default, or `PLAYWRIGHT_LIVE_BASE_URL`) to
catch regressions visitors would otherwise notice first. They are excluded
from the default `test:e2e` run (`playwright.config.ts`'s `testIgnore`) and
have their own config, script, and CI workflow so they never block a PR.

Run locally:

```bash
npm run test:live
```

Run in CI: the `Live site smoke tests` workflow (`.github/workflows/live-tests.yml`)
runs after every production deployment. The last step of `npm run deploy`
(`npm run deploy:live-tests`) starts it with the version from `package.json`.
The workflow waits up to five minutes until `/api/siteinfo.json` shows that
version, and then starts the tests. If GitHub cannot be reached, the deployment
prints a warning and still succeeds, because the site is already online. You
can also start the workflow from the Actions tab; without a version, it does
not wait.

It does not run on push or a schedule, since a live-site failure can be caused
by factors outside this repository (CDN, DNS, third-party embeds). For the same
reason, only these tests are retried in CI. A failed run sends a Discord message.

## Coverage

| File | Checks |
| --- | --- |
| `live-site.spec.ts` | robots.txt directives, homepage loads without console/page errors, Matomo initialises |
| `critical-pages.spec.ts` | `/about/`, `/connect/`, `/uses/` respond 200 |
| `pagefind-search.spec.ts` | the search on `/find/` returns results without tag pages, and the query is in the URL (Pagefind's index only exists post-build, so this can't run against the local dev server) |
| `link-crawl.spec.ts` | every internal (same-origin) link in primary navigation and the footer resolves without a 4xx/5xx |
| `structured-data.spec.ts` | a live blog post page includes a valid `BlogPosting` JSON-LD block |
| `accessibility.spec.ts` | axe-core (WCAG 2.1 AA) on `/`, `/blog/`, `/connect/`, `/find/` |

`src/test/contact-form.spec.ts` (a regular, non-live e2e spec) covers the
contact form's validation, error, and success states through the dev-only
`?scenario=` responses in `ContentPageConnect.astro`. They replace only the
network request, so no email is sent. The form posts to the Cloudflare Worker
contact endpoint backed by the Resend REST API (`src/worker.ts`), so a live test that actually submits
it would send a real email.

## Deliberately not covered here

- **Web Vitals / synthetic timing**—already covered by the daily Lighthouse audit (`.github/workflows/lighthouse.yml`, `src/scripts/linting/lighthouse-*.ts`). The workflow stores score-history commits on the `ci/lighthouse` branch so recurring audit updates can be merged into `main` in batches.
- **Sitemap integrity**—already covered by `npm run lint:sitemap`
  (`src/scripts/linting/verify-sitemap.ts`).
- **Matomo consent opt-out**—no consent-toggle UI exists on this site to test.
- **Service worker registration**—this site does not register a service worker.

## Known accessibility exclusions

`accessibility.spec.ts` excludes only elements marked `data-dnb-design-exception="decorative-low-contrast"` from axe's scan: the footer sticker and the footer colophon watermark. Both are intentionally decorative, low-contrast, and `aria-hidden`; see `DESIGN.md`'s footer sections.

The spec also scans `/find/` after it types a query, because typed text, the clear button, and the results do not exist on the empty page. An earlier exclusion of the Pagefind search input was removed in [#2032](https://github.com/davidsneighbour/kollitsch.dev/issues/2032): it was a real contrast bug (light text on a white field in dark mode), caused by the cascade-layer order on `/find/`, not an axe-core false positive. The search has its own interface since [#2309](https://github.com/davidsneighbour/kollitsch.dev/issues/2309).

Everything else axe originally flagged under #1835 (the About-section inline links, the RSS/Atom/JSON footer links, the blog post `link-name` gap) has been fixed in the page itself, not excluded.
