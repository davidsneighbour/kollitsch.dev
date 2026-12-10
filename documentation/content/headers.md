---
title: Cloudflare response headers
tags: []
created: 2026-07-26T00:00:00+07:00
updated: 2026-12-11T00:00:00+07:00
---

Cloudflare Workers Static Assets reads response headers from a `_headers` file at the root of the deploy. This site never hand-writes that generated output; it is created at build time from typed data so headers stay reviewable and testable like any other source.

## Source of truth

**[`src/data/headers.ts`](../../src/data/headers.ts)**

Two arrays of `PathRule` objects:

* `headerRules` - the site's base rules, including security headers, `Cache-Control` for static assets, homepage `Link` discovery headers, Markdown alternate discovery for blog posts, and CORS for the Giscus theme stylesheet.
* `moduleHeaderRules` - rules contributed by specific site features (feeds,
  the [SocialSpec well-known files](socialspec.md), the
  `/.well-known/avatar` content type, etc.), kept separate so they render under their own labelled section in the
  generated file.

A `PathRule` looks like:

```ts
{
  path: '/assets/styles/*',
  comment: 'optional comment rendered above the path line',
  headers: [
    { name: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
  ],
  addExpires: true, // appends an Expires header set to build time + 1 year
}
```

`detach: true` on a `HeaderEntry` renders `! Name`, which removes the header that earlier matching rules added (the value is ignored). `disabled: true` on a `HeaderEntry` keeps a source-side candidate rule inactive. Disabled headers are not rendered into `dist/_headers`, because Cloudflare applies line-length limits to the deploy file.

## How Cloudflare combines rules

Cloudflare applies every rule whose path matches a request, in file order. When two rules set the same header, the values are joined with a comma. For `Cache-Control` that gives conflicting directives (for example `public, max-age=31536000, immutable, public, max-age=300, must-revalidate`), and caches use the first `max-age`. A rule that must replace a value therefore detaches the header first and sets it again, and it must come after the broader rules it overrides. See [Detach a header](https://developers.cloudflare.com/workers/static-assets/headers/#detach-a-header).

## Cache policy

| Files | `Cache-Control` | Why |
| --- | --- | --- |
| HTML pages | none from `_headers`: Cloudflare's default `public, max-age=0, must-revalidate` | Browsers recheck on every load, so a deploy is visible at once. |
| `.js`, `.css`, `.ico`, `.jpg`, `.jpeg`, `.png`, `.gif`, `.manifest` outside `/assets/` (`CACHE_REVALIDATE`) | `public, max-age=300, must-revalidate` | These keep their URL when their content changes: Pagefind's scripts and styles, the OG images under `/images/social/`, icons, and the manifest. Browsers reuse them for five minutes, then revalidate with the `ETag` that Cloudflare sends and usually get `304 Not Modified`. |
| `/assets/*` (`CACHE_IMMUTABLE`) | `! Cache-Control`, then `public, max-age=31536000, immutable`, plus `Expires` | Astro's content-hashed build output: a changed file gets a new URL. |
| `/assets/styles/*` | `! Cache-Control` and `! Expires`, then `public, max-age=300, must-revalidate` | The giscus theme stylesheets come from `public/` and are not hashed. |

Other file types (for example `.svg`, `.webp`, `.woff2`, `.json`) get Cloudflare's default. Do not give a file without a content hash in its name `immutable`: browsers would keep an old copy for up to a year, and no Cloudflare cache purge can reach a browser cache. A new deploy needs no cache purge, because the new Worker version serves its own static assets at once.

`src/data/headers.test.ts` renders the file, applies Cloudflare's matching rules to sample paths, and checks that each path ends with exactly one `Cache-Control` value.

## Generation

**[`src/scripts/build/build-headers.ts`](../../src/scripts/build/build-headers.ts)**
renders `headerRules`, `moduleHeaderRules`, and any `extraRules` (see below)
into the plain-text `_headers` format Cloudflare expects.

**[`src/scripts/build/build-hooks.ts`](../../src/scripts/build/build-hooks.ts)**
wires this into the `astro:build:done` hook, writing `dist/_headers` after the
Astro build completes. Writing after the build (rather than committing a
static file under `public/`) lets the `Expires` header reflect the actual
deploy timestamp.

Never edit `dist/_headers` directly - it's regenerated on every build.

## Blog and Markdown alternate headers

Blog post HTML pages and `.md` representations are advertised with generic Cloudflare header patterns:

```text
/blog/:year/:slug/
  Link: </blog/:year/:slug.md>; rel="alternate"; type="text/markdown"
  Vary: Accept

/blog/:year/:slug.md
  Content-Type: text/markdown; charset=utf-8
  Link: </blog/:year/:slug/>; rel="alternate"; type="text/html"
  Vary: Accept
```

These two pattern rules replace the old per-post generated rules. The behaviour stays the same for published blog URLs, but the generated `_headers` file stays inside Cloudflare's 100-rule limit.

The generated `_headers` rules advertise Markdown alternates but do not trigger same-URL `Accept: text/markdown` negotiation. The homepage points automated clients to `/llms.txt` and `/llms-full.txt`; blog posts point to their generated `.md` targets.

## Per-post frontmatter headers

A blog post can add headers scoped to its own permalink without touching
`headers.ts`, via a flat frontmatter map:

```yaml
---
title: My Post
headers:
  X-Robots-Tag: noindex
---
```

No path is given because it's implicit - the rule always targets the post's
own URL (`/blog/{year}/{slug}/`). This is defined as an optional `headers`
field (`Record<string, string>`) on `blogSchema` in
[`src/content.config.ts`](../../src/content.config.ts).

### How it's collected

**[`src/scripts/build/collect-frontmatter-headers.ts`](../../src/scripts/build/collect-frontmatter-headers.ts)**
scans `src/content/blog/**/*.{md,mdx}` directly with `gray-matter`. It only emits rules for published posts with explicit `headers` frontmatter. This runs inside the `astro:build:done` hook, so the result is passed as `extraRules` to `generateHeaders()` and appended after `headerRules`/`moduleHeaderRules` under a `# headers from page frontmatter` section.

Frontmatter is read straight off disk rather than through `getCollection()`
from `astro:content`, because `astro:content` is a Vite virtual module scoped
to the page-render pipeline - it isn't resolvable from an Astro integration
hook (which is what generates `_headers`).

Draft posts (`draft: true`) are skipped; a header rule for a page that isn't
published would be dead weight in the generated file.

## Adding a new static rule

Add a `PathRule` to `headerRules` (or `moduleHeaderRules` for a
feature-specific rule) in `src/data/headers.ts`. If the new rule sets a header that a broader rule already sets, detach it first and place the rule after the broader one. Keep the Cloudflare limits in mind: `_headers` supports 100 rules, and each line can be at most 2,000 characters.

Run the hosting preflight after changing header rules:

```bash
npm run build
npm run hosting:check
```

## Verifying the output

Render the file without running a full build:

```bash
node --input-type=module -e "
import { renderHeaders } from './src/scripts/build/build-headers.ts';
console.log(renderHeaders());
"
```

Or inspect the real output after a build at `dist/_headers`.
