import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

// Bundles the Worker from `cloudflare.config.ts` and copies the finished Astro
// build in `dist/` into the Worker's static assets. Run it after `npm run build`.
// The output goes to `.cloudflare/output/v1/`, which `cf deploy --prebuilt`
// uploads. Astro does not read this file.
export default defineConfig({
  publicDir: 'dist',
  plugins: [cloudflare()],
});
