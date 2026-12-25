# src/scripts

Node build and dev-tooling scripts. All are plain TypeScript and run with `node path/to/script.ts` (Node 26 strips types natively). None are part of the Astro compilation; `src/scripts/` is excluded from the main `tsconfig.json`.

---

## Top-level

| Script | What it does | npm script |
| --- | --- | --- |
| `webserver.ts` | Wraps `astro dev` as a managed child process and restarts it automatically when files outside Vite's normal watch scope change (see below). Also polls for a `RESTART` sentinel file in the project root every 2 s; if found, deletes it and restarts the server. This allows external tools (scripts, CI, editor tasks) to trigger a restart with `touch RESTART`. | `npm run dev:watch` |

**Files watched for server restart** (beyond what Vite already tracks):

* Root config files: `astro.config.ts`, `tsconfig.json`, `biome.json`, `package.json`, `.env`, `.env.*`, `tailwind.config.*`, `postcss.config.*`
* `src/data/**/*`—JSON data files imported at Astro config load time
* `src/config/**/*`—Tool configuration files not in the Vite module graph
* `src/scripts/build/**/*`—Build-time scripts loaded at startup
* Any new `.ts`, `.astro`, or `.css` file added anywhere in `src/` (Vite sometimes misses new-file additions)

Blog content additions (`src/content/blog/`, `src/content/tags/`) are intentionally excluded—Astro handles those without a restart. `.gitignore` patterns are respected.

---

Scripts are organised into five topic groups:

---

## build/

Scripts that run as part of the Astro build pipeline or are invoked by it.

| Script | What it does | npm script |
| --- | --- | --- |
| `build-headers.ts` | Renders `src/data/headers.ts` rule definitions into the Cloudflare `_headers` plain-text format and writes the result to `dist/_headers`. `Expires` is computed at call time as build-time + 1 year (RFC 1123). Called by `generateHeadersIntegration` in `build-hooks.ts`; do not call directly. | (called by build-hooks) |
| `build-hooks.ts` | Astro integration exported as `buildHooks()`. Registers three integrations: `generateFeedsIntegration` (optional FreshRSS RSS feeds, `astro:build:start`; failures warn and retain any existing files without stopping the build), `generateHeadersIntegration` (Cloudflare `_headers`, `astro:build:done`), `pruneImageAssetsIntegration` (`astro:build:done`), and `pagefindIntegration`, which only serves `/pagefind/` from `dist` in the dev server and warns when the index is missing. It does not build the index; see `build-pagefind.ts`. Imported by `astro.config.ts`. | (imported) |
| `build-image-index.ts` | Scans `src/assets/images/`, merges metadata from Frontmatter CMS `mediaDb.json`, and writes `src/content/_generated/image-index.json` with per-image dimensions and LQIP data URIs. Per-image dimension and LQIP work is cached in `.cache/image-index/cache.json` and reused by the normal build. | `npm run build:image-index` |
| `build-og-images.ts` | Pre-generates social/OG images for blog posts into `public/images/social/blog/<year>/<slug>.jpg` (deterministic paths, no content hashes), a 4:5 Instagram image beside each as `<slug>_insta.jpg`, plus `public/images/social/default.jpg`. Reads frontmatter directly via `gray-matter`/`blogSchema` (no `astro:content`, so it also runs outside Astro/Vite). Renders via `src/utils/social-image/*` (Satori → Resvg → Sharp). Staleness is tracked by a fingerprint manifest at `.cache/social-images/manifest.json`, not in the filename. Modes: normal (incremental), `--force` (regenerate all), `--check` (validate only, no writes), `--file=<path>` (one or more specific posts, repeatable — used by lint-staged). Always prunes orphaned images for renamed/deleted posts and ensures `default.jpg` exists. Not part of the normal `astro build`; run explicitly or via lint-staged. | `npm run build:ogimages` |
| `build-pagefind.ts` | Builds the Pagefind search index for an existing build in `dist/pagefind/` via `pagefind-index.ts`. `npm run build` runs it after the prune steps, so pages removed from `dist` (`dist/test/`, `dist/prototypes/`) are not indexed. Reuses the cached index in `.cache/pagefind/` when no HTML file changed. Options: `--site=<dir>` (default `dist`), `--force` (ignore the cache). Exits non-zero when the site has no HTML files or Pagefind fails. | `npm run build:pagefind` |
| `pagefind-index.ts` | Shared index logic for `build-pagefind.ts`: lists and hashes the HTML files, restores or refreshes the cache, and writes the index with Pagefind's Node API. | (imported) |
| `build-related-posts.ts` | Finds related posts with a local embedding model and writes them to the tracked file `src/data/related-posts.json`. Stops before it loads the model when the fingerprint in the file still matches. Modes: normal, `--force` (always calculate), `--check` (validate only, no model needed). Options: `--out`, `--limit`, `--min-score`. Runs through lint-staged for staged blog posts. | `npm run build:related` |
| `starred-feed.ts` | Fetches starred/labelled items from a FreshRSS instance (Google Reader API) and writes an RSS 2.0 feed to a file or stdout. Called by `build-hooks.ts`. Requires `FRESHRSS_*` environment variables. | (called by build-hooks) |
| `integrations/pagefind.ts` | Standalone Astro integration for Pagefind (earliest version of the Pagefind code; the index is now built by `build-pagefind.ts`). Not currently imported anywhere; kept for reference. | (unused) |

---

## content/

Scripts for managing blog content and media assets.

| Script | What it does | npm script |
| --- | --- | --- |
| `blogroll-screenshots.ts` | Takes Playwright screenshots of blogroll URLs and saves them as JPGs. Reads `src/content/blogroll.json` by default. Supports `--dry-run`, `--concurrency`, `--verbose`. | `npm run build:blogroll` |
| `create-blog-post.ts` | Interactive CLI to scaffold a new blog post. Prompts for title and tags, generates a slug directory under `src/content/blog/YYYY/slug/`, and optionally opens the file in VS Code. | `npm run create:blog` |
| `featured.ts` | Manages `featured: true` frontmatter across blog posts. Accepts commands `list` (default), `clean` (remove all featured flags), or `show` (print current). | `node src/scripts/content/featured.ts` |
| `fetch-youtube-thumbnails.ts` | Scans blog frontmatter (`cover.video.youtube` / `cover.video.vimeo`), inline `<Youtube video="…">` / `<Vimeo video="…">` usage, and hardcoded `videoId`/`video` props in `.astro` files for YouTube/Vimeo video ids, then downloads the best available thumbnail into `src/assets/images/youtube-thumbnails/<id>.jpg` or `src/assets/images/vimeo-thumbnails/<id>.jpg`. YouTube fetches try `maxresdefault.jpg` → `sddefault.jpg` → `hqdefault.jpg` (detecting YouTube's 120×90 placeholder for missing sizes); Vimeo fetches use the oEmbed API's `thumbnail_url`. Lets a future `Youtube.astro`/`Vimeo.astro` serve an Astro-optimized local poster instead of live-fetching one from the provider. Vimeo support is speculative — no Vimeo component/embed exists in this repo yet, so its detection patterns mirror the YouTube ones and may need adjusting once a real Vimeo embed is added. Runs automatically via `lint-staged` (see `.lintstagedrc.ts`) whenever staged files under `src/content/blog/` change, so new posts get a local thumbnail without a manual step. Pass a single video id to fetch just that one instead of scanning the whole project (numeric ids are treated as Vimeo, 11-character ids as YouTube). A failed fetch only exits non-zero when an explicit id was given: an unattended full scan warns instead, so one stale/deleted video elsewhere doesn't block unrelated commits. Accepts `--force` to re-fetch. `--verify` instead checks every known id is still live/reachable (YouTube via a HEAD request to `hqdefault.jpg`; Vimeo via an oEmbed lookup — no download, no lychee involved: neither provider's normal page reliably returns a 404 status for a dead video) and exits non-zero listing dead ids and their source file; run via the weekly `check-youtube-videos.yml` GitHub Action rather than on every commit, since it's one request per known video. | `node src/scripts/content/fetch-youtube-thumbnails.ts [videoId] [--force\|--verify]` |

---

## hosting/

Scripts for deployment-provider checks.

| Script | What it does | npm script |
| --- | --- | --- |
| `cloudflare-auth-check.ts` | Runs `cf auth whoami` and fails when the active Cloudflare CLI credentials cannot access the `accountId` pinned in `cloudflare.config.ts`, or when `CLOUDFLARE_ACCOUNT_ID` names a different account. Runs before every deploy build. | `npm run deploy:auth-check` |
| `cloudflare-static-assets.ts` | Checks the generated `dist/` directory against Cloudflare Workers Static Assets limits. Reports regular files, directories, Cloudflare upload entries (files plus directories), total size, largest asset, `_headers` rule and line limits, and `_redirects` count and line limits. | `npm run hosting:check` |

---

## linting/

Quality-gate scripts. All exit non-zero on failure.

| Script | What it does | npm script |
| --- | --- | --- |
| `agent-ready-audit.ts` | Runs the public isitagentready.com scanner with the content-site profile checks for `https://kollitsch.dev`. Accepts `--url` or `AGENT_READY_URL` for a different target. This is a manual external audit and is intentionally not part of CI. | `npm run audit:agent-ready` |
| `lighthouse-audit.ts` | Runs Lighthouse mobile + desktop audits against a URL using `chrome-launcher`. Writes timestamped JSON (and optionally HTML) reports. Accepts `--url`, `--output-dir`, `--save-html`, `--chrome-flags`. | `npm run lighthouse:audit` |
| `content-files.ts` | Shared file selection for the content lint scripts: no target means the default directory; targets are `.md`/`.mdx` files or directories. | none (module) |
| `lint-descriptions.ts` | Validates `description` frontmatter length (110–160 chars) across all of `src/content`, or only the given files and directories. Hard error (exit 1) for missing/empty. Soft warning (exit 0) for out-of-range lengths. Exit 2 for an invalid target. | `npm run lint:descriptions` |
| `lint-frontmatter.ts` | Validates blog frontmatter against `blogSchema` and prints every issue per post. Checks all posts, or only the given files and directories. Exit 1 for invalid frontmatter, 2 for an invalid target; `--soft` always exits 0. | `node src/scripts/linting/lint-frontmatter.ts [FILE\|DIR ...]` |
| `vale-report.ts` | Runs Vale with JSON output and renders a self-contained HTML report with severity/rule filters and `vscode://file` links. Defaults write `reports/vale/vale-blog.json` and `reports/vale/vale-blog.html`; `npm run report:vale:blog` serves that folder and opens the report in VS Code Simple Browser. Pass `--input=path/to/vale.json` to render an existing JSON result, or use `--serve`, `--open`, `--host`, and `--port` for manual runs. | `npm run report:vale:blog` |
| `verify-sitemap.ts` | Fetches the live sitemap index, extracts all URLs, and makes HTTP requests to verify 2xx responses. Rate-limited. Useful for post-deploy smoke testing. | `npm run lint:sitemap` |

---

## maintenance/

One-off and recurring tooling scripts for the dev environment and repository.

| Script | What it does | npm script |
| --- | --- | --- |
| `export-schema.ts` | Exports the Zod `blogSchema` from `content.config.ts` as a JSON Schema draft-7 file at `schemas/blog.schema.json`. | `node src/scripts/maintenance/export-schema.ts` |
| `screenshot.ts` | Full-page website screenshot via Playwright. Supports `--url`, `--output`, `--width`, `--format`, `--scheme`, and scroll/settle timing options. Writes atomically via temp file. | `node src/scripts/maintenance/screenshot.ts --url=...` |
| `tsc-config-to-instructions.ts` | Runs `tsc --showConfig` and injects the JSON output into a Markdown file between HTML comment markers. Keeps `.github/instructions/typescript.instructions.md` in sync. | `node src/scripts/maintenance/tsc-config-to-instructions.ts` |
| `vscode/merge-vscode-config.ts` | Merges `settings.base.jsonc` + `settings.local.jsonc` into `settings.json`. Modes: `--audit` (drift detection, exit 3 on issues), `--check` (validate output), `--apply` (write). | `npm run vscode:audit / vscode:check / vscode:sync` |
| `vscode/vscode-extensions.ts` | Compares installed VS Code extensions against workspace recommendations. `--check` reports drift; `--apply` updates `.vscode/extensions.json`. | `npm run build:vscode:recommendations` |

---

## Notes

* `src/vendor/lite-youtube.ts`: TypeScript source for the `<lite-youtube>` web component (client-side, not a Node script). The compiled output lives at `public/vendor/lite-youtube-embed/lite-yt-embed.js`.
* `tsconfig.json` in this directory covers all `.ts` files here for editor support only (`noEmit: true`). Scripts are excluded from the main project `tsconfig.json`.
