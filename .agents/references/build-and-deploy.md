# Build, deploy, and hosting

Read this when working on the build pipeline, generated assets, environment variables, Cloudflare hosting, or deployment.

## Build pipeline

1. **Pre-build**: `npm run build:image-index` (`src/scripts/build/build-image-index.ts`) generates the LQIP image index at `src/content/_generated/image-index.json`. The normal build keeps `.cache/image-index/cache.json`; `npm run build:clean` drops this and other processed-image caches. `src/utils/opengraph.ts` resolves cover image keys against the index.
2. **Astro build hooks** (`src/scripts/build/build-hooks.ts`) run as Astro integrations:
   - `generateFeedsIntegration`: optional FreshRSS RSS feeds on `astro:build:start`. Generation failures log a warning and preserve any existing feed files without stopping the build or deployment.
   - `generateHeadersIntegration`: writes `dist/_headers` on `astro:build:done` from the rules in `src/data/headers.ts`. `Expires` is build time plus one year. Do not edit `dist/_headers`; `public/_headers` is gitignored.
   - `pagefindIntegration`: serves `/pagefind/` from `dist` in the dev server and warns when the index is missing. It does not build the index.
3. **Build**: `npm run build` is orchestrated by `wireit` and runs `astro check` before `astro build`, then removes `dist/test/` and `dist/prototypes/`, then builds the Pagefind search index with `npm run build:pagefind` (`src/scripts/build/build-pagefind.ts`), so removed pages are not indexed. A bare `astro build` writes no index; run `npm run build:pagefind` afterwards, or to restore a deleted `dist/pagefind/`.

The pre-build step needs API tokens, which is why `AGENTS.md` forbids `npm run build` in sandboxed environments.

Rendered posts are cached: Astro keeps the HTML of content collections in `.astro/data-store.json` (dev server) and `node_modules/.astro/data-store.json` (build). A change to a `remark` or `rehype` plugin in `src/utils/` does not clear them, so posts keep the old HTML in the dev server and in `npm run deploy`. After such a change, delete these two files, and restart the dev server with `touch RESTART`. Do not use `npm run clean:dev-cache` for this, because it also deletes the processed images in `node_modules/.astro/`.

CSS minification: Vite minifies production CSS with Lightning CSS, using `build.cssTarget` as browser targets. Astro sets `build.target` to `esnext`, which leaves Lightning CSS without targets; it then folds `animation-timeline` into the `animation` shorthand, which browsers reject, so scroll-driven animations vanish from production only. `astro.config.ts` therefore sets `vite.build.cssTarget` from the `production` browserslist in `package.json` (`src/scripts/build/css-target.ts`). Keep that setting. The dev server does not minify, so check scroll-driven or other new CSS syntax in a production build: `npx astro build --outDir scratch/<name>` (inside the repository, because Astro renames files across the output folder), then delete the folder. See `documentation/development/css-minification.md`.

## Social (OG) images

OG images are pre-generated, not rendered at request time. `npm run build:ogimages` (`src/scripts/build/build-og-images.ts`; `--force`, `--check`, `--file=`) fills the SVG templates in `src/templates/social-images/` and renders them through Resvg and Sharp (`src/utils/social-image/*`) into Git-tracked files under `public/images/social/blog/<year>/<slug>.jpg`, `public/images/social/blog/<year>/<slug>_insta.jpg` (4:5 for Instagram, not linked in the meta tags), `public/images/social/pages/<page>.jpg` for the pages in `src/utils/social-image/pages.ts`, plus `public/images/social/default.jpg`. `OpenGraphImage.astro` only resolves the static path and falls back to the default image. lint-staged regenerates images for staged blog posts. See `documentation/development/build-cache.md` for the commands and `documentation/development/social-image-templates.md` for the templates.

## Related posts

`npm run build:related` (`src/scripts/build/build-related-posts.ts`; `--force`, `--check`) finds related posts with a local embedding model and writes the Git-tracked `src/data/related-posts.json`. Do not edit that file. lint-staged updates it for staged blog posts, and `npm run check` fails when it is outdated. Builds and deploys only read the file. See `documentation/development/related-posts.md`.

## Environment variables

Set in `.env` (gitignored):

| Variable | Required for |
| --- | --- |
| `YOUTUBE_API_KEY` | YouTube-related build scripts; use `fake_key_for_testing` for local development |
| `FRESHRSS_BASE_URL`, `FRESHRSS_USERNAME`, `FRESHRSS_API_PASSWORD` | RSS follower feed generation in `build-hooks.ts` |
| `GH_TOKEN` / `GITHUB_TOKEN` | GitHub release and repository scripts |

Worker secrets (`RESEND_API_KEY`, `RESEND_FROM`, `RESEND_TO`, `GITHUB_USERNAME`, `GITHUB_TOKEN`) are declared with `bindings.secret()` in `cloudflare.config.ts` and set in Cloudflare with `npx cf workers secrets update <NAME> --worker kollitsch-dev`.

## Cloudflare hosting

- The Cloudflare CLI (`cf`) replaces Wrangler. Wrangler is not installed; do not add it back or use `npx wrangler`. Find `cf` commands with `npx cf cli search "<task>"`.
- `cloudflare.config.ts` configures the `kollitsch-dev` Worker (`src/worker.ts`). It has no assets directory setting: `vite.worker.config.ts` (`@cloudflare/vite-plugin` 2, `publicDir: 'dist'`) bundles the Worker and copies `dist/` into the static assets in `.cloudflare/output/v1/` (gitignored).
- Deploy commands run `vite build --config vite.worker.config.ts`, then `cf deploy --prebuilt` or `cf workers versions create --prebuilt`. Plain `cf build` and `cf deploy` detect Astro, run only `astro build`, and fail with no Worker Build Output.
- `assets.htmlHandling = "auto-trailing-slash"` keeps Astro's directory-style URLs.
- `assets.runWorkerFirst` is `true`: the Worker sees every request, redirects `www.kollitsch.dev` to `kollitsch.dev` (301), handles `/api/send-email`, and passes everything else to the `ASSETS` binding.
- Cache headers come from `src/data/headers.ts` (rendered to `dist/_headers`). Only content-hashed `/assets/*` files are `immutable`; files that keep their URL use `public, max-age=300, must-revalidate`, and HTML keeps Cloudflare's default. Cloudflare joins header values from all matching rules, so a narrower rule must detach (`! Cache-Control`) before setting a new value. A deploy needs no cache purge: the new Worker version serves its own assets at once, and a purge cannot clear browser caches. See `documentation/content/headers.md`.
- `observability` is disabled (logs, invocation logs, and traces) to stay below the daily Workers Logs limit. Do not enable it again without asking. Use the dashboard live logs for debugging; `cf observability tail` needs Workers Logs.
- Cloudflare DNS hosts the zone. Keep `kollitsch.dev` and `www.kollitsch.dev` attached to the Worker through Cloudflare Domains & Routes, so routine deploys do not reconcile DNS.
- Cloudflare provides agent-readable documentation at [https://developers.cloudflare.com/docs-for-agents/](https://developers.cloudflare.com/docs-for-agents/). Use the installed Cloudflare skills for hosting tasks.

## Deployment

Deployment is local-first with `cf`, not GitHub Actions. The workstation is signed in to several Cloudflare accounts: this repository uses the `cf` profile `kollitsch`, bound to the checkout with `npx cf auth activate kollitsch`, and `cloudflare.config.ts` pins `accountId`. Never run `npx cf auth login` here, because it replaces the `default` profile that other projects use. Every deploy script first runs `npm run deploy:auth-check`, which fails when the active profile cannot access the pinned account. Commands:

- `npm run deploy:preview`: upload a non-production Worker version preview.
- `npm run deploy:dry-run`: build, preflight, and dry-run the deploy.
- `npm run deploy`: build, preflight, and deploy.
- `npm run hosting:check`: verify `dist/` against Cloudflare Static Assets limits.
- `npm run deploy:auth-check`: verify that the active `cf` profile can access the pinned account.
- `npm run worker:preview`: after `npm run build`, run the bundled Worker locally on port `4400`.

See `documentation/setup/deployment.md` for the full procedure.

## GitHub Actions workflows

None of these deploy or run on push:

- `e2e-tests.yml`: daily run of all end-to-end tests against `main`, including the `@details` tests that a release skips. See `documentation/development/end-to-end-tests.md`.
- `check-youtube-videos.yml`: weekly liveness check of referenced YouTube/Vimeo ids; files or updates a tracking issue on failure.
- `lighthouse.yml`: daily Lighthouse audit of the live site. See `documentation/development/lighthouse-audit.md`.
- `live-tests.yml`: Playwright smoke tests against the live site (`npm run test:live`), started by `npm run deploy` or by hand.
- `screenshot.yml`: weekly homepage screenshot commit.
- `update-issues.yml`: removes a fixed list of labels when an issue is closed.
