import { bindings, defineConfig } from 'cf/config';

// Cloudflare CLI (`cf`) configuration for the `kollitsch-dev` Worker.
// `vite.worker.config.ts` bundles the Worker and packages the Astro output in
// `dist/` as its static assets. See `documentation/setup/deployment.md`.
export default defineConfig({
  // The Cloudflare account that owns the kollitsch.dev zone. Pinned because
  // the deploying machine is signed in to several accounts: `cf` records this
  // ID in the Build Output and deploys only there. `npm run deploy:auth-check`
  // fails early when the active `cf` profile cannot access it.
  accountId: 'ee331da3fce411a524e580a704be2c93',
  worker: {
    name: 'kollitsch-dev',
    compatibilityDate: '2026-09-13',
    entrypoint: 'src/worker.ts',
    workersDev: true,
    previewUrls: true,
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
      // The Worker redirects `www` to the apex domain, so it sees every request.
      runWorkerFirst: true,
    },
    // Workers Logs and traces are off: the Worker runs first for every request
    // and filled the daily observability quota. Use the dashboard live logs.
    observability: {
      enabled: false,
      logs: {
        enabled: false,
        invocationLogs: false,
      },
      traces: {
        enabled: false,
      },
    },
    env: {
      ASSETS: bindings.assets(),
      // Secrets are set in Cloudflare with `cf workers secrets update`.
      RESEND_API_KEY: bindings.secret(),
      RESEND_FROM: bindings.secret(),
      RESEND_TO: bindings.secret(),
      GITHUB_USERNAME: bindings.secret(),
      GITHUB_TOKEN: bindings.secret(),
    },
  },
});
