---
title: Deployment
tags: []
created: 2026-07-27T00:00:00+07:00
updated: 2026-12-11T00:00:00+07:00
---

KOLLITSCH.dev deploys from a local workstation to Cloudflare Workers Static Assets with the Cloudflare CLI (`cf`). GitHub Actions validate the project, but they do not deploy it. Wrangler is not used.

## When to reuse this pattern

This site is the reference implementation for hosting an ordinary Astro static site directly on Cloudflare Workers Static Assets, without a separate origin server. Good candidates share its shape: static-site output, a small and slow-growing page count, and no requirement for a persistent filesystem or long-running server process. `hosting:check` (see [Preflight](#preflight)) keeps the asset-count headroom visible so this stays a deliberate decision rather than an assumption.

This differs from the pattern used for larger, long-running archive sites such as `samui-samui.de`, which keep a DreamHost static origin behind Cloudflare's cache (with a Cloudflare Worker handling only `/api/*`) because their output is too large or too actively rewritten to redeploy the whole tree on every change. Reach for that pattern instead of this one when the generated output approaches the Workers Static Assets file-count ceiling, or when the site needs a conventional filesystem/origin.

Extending this pattern with an API works the same way it already does here: `kollitsch-dev` sets `assets.runWorkerFirst` to `true` in [`cloudflare.config.ts`](../../cloudflare.config.ts) because the Worker needs to inspect the hostname of every request to redirect `www` to the apex domain, and the same Worker also handles `/api/send-email`. A site with no host-based redirect should instead scope `runWorkerFirst` to an array of path patterns (for example `["/api/*"]`), so ordinary static requests skip the Worker entirely and are served directly from the static assets.

## How the deploy is built

Three tools share the work:

1. Astro builds the static site into `dist/` (`npm run build`).
2. Vite with `@cloudflare/vite-plugin` 2 ([`vite.worker.config.ts`](../../vite.worker.config.ts)) bundles `src/worker.ts`, copies `dist/` into the Worker's static assets, and writes the Cloudflare Build Output to `.cloudflare/output/v1/` (`npm run deploy:bundle`). Vite uses `dist/` as its `publicDir`, so every file is copied unchanged, including `_headers` and `_redirects`.
3. `cf deploy --prebuilt` or `cf workers versions create --prebuilt` uploads that Build Output.

The deploy scripts call `vite build` themselves and pass `--prebuilt` to `cf`. Without `--prebuilt`, `cf` detects Astro and runs only `astro build`, which does not bundle `src/worker.ts`, so no Worker Build Output exists. `.cloudflare/` is generated and gitignored.

The deploy commands set `CF_SEND_TELEMETRY=0` to turn off `cf` usage telemetry.

## Hosting target

The production Worker is configured in [`cloudflare.config.ts`](../../cloudflare.config.ts):

- `entrypoint` is `src/worker.ts`.
- The static assets are the Astro output in `dist/`, copied by `vite.worker.config.ts`. `cloudflare.config.ts` has no assets directory setting.
- `assets.htmlHandling` is `auto-trailing-slash`, matching Astro's directory-style output.
- `assets.notFoundHandling` is `404-page`, so Cloudflare serves the generated `404.html` for missing assets.
- `assets.runWorkerFirst` is enabled, so the Worker can redirect `www.kollitsch.dev` requests before handing ordinary static page and asset requests to the `ASSETS` binding.
- `observability` (Workers Logs and traces) is disabled. The Worker runs for every request, so logging filled the daily observability quota. The contact form does not need it to send email. For live debugging, open the Cloudflare dashboard under Workers & Pages → `kollitsch-dev` → Logs → Live; `console.error` output from `src/worker.ts` shows there. `cf observability tail` reads Workers Logs, so it shows nothing while observability is off.

Cloudflare DNS is already the zone authority. The canonical hostname remains the apex domain, `kollitsch.dev`, but the default local deploy does not update custom-domain routes or DNS records. Attach the Worker to the apex hostname separately in Cloudflare once the upload path is known-good.

The `www` hostname is attached to the same Worker as the apex hostname. The Worker redirects `https://www.kollitsch.dev/*` to `https://kollitsch.dev/*` with a permanent redirect while preserving the path and query string.

## Required local setup

The deploying machine is signed in to several Cloudflare accounts, so this repository uses its own `cf` profile. A profile bound to a directory is selected automatically for every `cf` command run in that directory. `cf` keeps its own credentials and does not reuse a Wrangler login.

Install dependencies, then create the profile and bind it to the repository. Before you approve the sign-in, make sure the browser is signed in to the Cloudflare account that owns the `kollitsch.dev` zone (use a private window if another account is signed in):

```bash
npm install
npx cf auth create kollitsch
npx cf auth activate kollitsch
npx cf auth whoami
```

`whoami` must list account `ee331da3fce411a524e580a704be2c93`. `npx cf auth list` shows the profiles and their bound directories. Other projects keep the `default` profile or their own bound profiles. A checkout in another directory (for example a second working tree of the repository) needs its own `npx cf auth activate kollitsch`.

`cloudflare.config.ts` pins this account as `accountId`. `cf` records it in the Build Output and deploys only to that account, so a wrong sign-in cannot create or change a Worker in another account. `npm run deploy:auth-check` (`src/scripts/hosting/cloudflare-auth-check.ts`) runs `cf auth whoami` and fails within seconds when the active credentials cannot access the pinned account, or when `CLOUDFLARE_ACCOUNT_ID` names a different account. Every deploy script runs it before the build.

Set the Worker secrets before the first production deploy and whenever a value changes. `cf` asks for the secret type (choose secret text) and then for the value:

```bash
npx cf workers secrets update RESEND_API_KEY --worker kollitsch-dev
npx cf workers secrets update RESEND_FROM --worker kollitsch-dev
npx cf workers secrets update RESEND_TO --worker kollitsch-dev
npx cf workers secrets update GITHUB_USERNAME --worker kollitsch-dev
npx cf workers secrets update GITHUB_TOKEN --worker kollitsch-dev
```

`cloudflare.config.ts` declares these names with `bindings.secret()`; the values live only in Cloudflare.

## Local Worker testing

`npm run dev` runs Astro only; it does not run `src/worker.ts`. To test the Worker endpoints locally, build the site and run the bundled Worker in the local Workers runtime:

```bash
npm run build
npm run worker:preview
```

`worker:preview` bundles the Worker and serves it with `vite preview` on `http://localhost:4400`. The Cloudflare Vite plugin reads local values for the Worker's secrets from the `.env` files and from a gitignored `.dev.vars` file. Stop the server when you are done.

## Preflight

Run the hosting preflight after a build:

```bash
npm run build
npm run hosting:check
```

The preflight reports regular files, directories, Cloudflare upload entries (files plus directories), total `dist/` size, largest asset, static asset size failures, `_headers` rule and line-length failures, and `_redirects` count and line-length failures.

The checked Cloudflare limits are the Workers Static Assets limits documented on 2026-09-13: 20,000 files per Worker version on the Free plan, 100,000 files on paid plans, 25 MiB per static asset, 100 `_headers` rules, 2,000 characters per `_headers` line, 2,000 static redirects, 100 dynamic redirects, and 1,000 characters per `_redirects` line.

## Preview deployment

Use the preview command for test deploys:

```bash
npm run deploy:preview
```

This checks the account, runs the normal cache-preserving build, runs the hosting preflight, bundles the Worker, and uploads a Worker version with the `preview` alias (`cf workers versions create --prebuilt --preview-alias preview`). It does not update the production custom domain.

Prototype routes use a stricter preview-only path:

```bash
npm run deploy:preview:prototypes
```

This keeps `dist/prototypes/` in the built output, runs the hosting preflight, and uploads a Worker version with the `prototypes` alias. Normal builds and production deploys remove prototype output. See [Prototypes](../development/prototypes.md) for the full workflow.

## Production deployment

Production deployment is local and explicit:

```bash
npm run deploy
```

`npm run deploy` runs the deployment pipeline in this order:

1. `npm run deploy:auth-check` and `npm run check:ogimages`
2. `npm run build`, which runs `astro check` once, then `npm run check:scripts` and `npm run check:types`
3. `npm run hosting:check`
4. `npm run deploy:bundle` (`vite build --config vite.worker.config.ts`)
5. `cf deploy --prebuilt`
6. `npm run deploy:live-tests`, which starts the [live site tests](../development/live-site-tests.md) on GitHub

The `cf deploy` command only runs after the account check, local checks, production build, Cloudflare hosting preflight, and Worker bundle have completed successfully.

Run a dry run before risky hosting changes and after `cf` or `@cloudflare/vite-plugin` upgrades. It checks the account, builds and bundles everything, lists the bindings, and uploads nothing:

```bash
npm run deploy:dry-run
```

The top-level deploy scripts wrap their Wireit-owned pipeline commands with `src/scripts/maintenance/timed-run.ts`, so the final output includes elapsed time for the whole deployment pipeline.

## Production domain cutover

`npm run deploy` intentionally leaves the production domain configuration alone. `cloudflare.config.ts` does not set `worker.domains` or routes, so repeat local deploys stay focused on the Worker and Static Assets upload and do not re-run Cloudflare's custom-domain DNS reconciliation.

Attach `kollitsch.dev` and `www.kollitsch.dev` to the `kollitsch-dev` Worker in the Cloudflare dashboard under Workers & Pages → `kollitsch-dev` → Settings → Domains & Routes.

## Rollback

Use Cloudflare's Worker version rollback in the dashboard if a production deploy needs to be reverted. From the command line, list the versions with `npx cf workers versions list` and deploy an earlier version with `npx cf workers deployments create`.

## Post-deploy checks

After production deployment, verify:

- `https://kollitsch.dev/` returns `200` from Cloudflare.
- `https://www.kollitsch.dev/` redirects to `https://kollitsch.dev/`.
- `https://kollitsch.dev/about` redirects to `https://kollitsch.dev/about/`.
- `https://kollitsch.dev/404-test-for-hosting` returns the generated 404 page with a `404` status.
- `https://kollitsch.dev/api/send-email` returns `405` for `GET`, confirming the contact endpoint is routed to the Worker.
- `npm run test:live` passes against the production URL.

`npm run build` preserves local processed-image caches. Use `npm run build:clean` only when Astro image output, generated OG images, or the image-index LQIP cache must be rebuilt from source.
