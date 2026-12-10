import { SOCIALSPEC_CORS_HEADERS, SOCIALSPEC_FILES } from '../utils/socialspec.pure.ts';

export interface HeaderEntry {
  name: string;
  /** Ignored when `detach` is set. */
  value: string;
  /** Renders the header as a comment line (`  # Name: value`) rather than an active header. */
  disabled?: boolean;
  /**
   * Renders `  ! Name`: removes the header that earlier matching rules added.
   * Cloudflare joins the values of all matching rules with commas, so a rule
   * that must replace a value (for example `Cache-Control`) detaches it first
   * and then sets it again. The rule must come after the rules it overrides.
   * See https://developers.cloudflare.com/workers/static-assets/headers/#detach-a-header
   */
  detach?: boolean;
}

export interface PathRule {
  path: string;
  /** Optional comment block rendered above the path line. */
  comment?: string;
  headers: HeaderEntry[];
  /**
   * When true the generator appends an `Expires` header set to build time + 1 year.
   * Rules that already carry `Cache-Control: immutable` should set this so the date
   * is always accurate to the deploy rather than being hardcoded.
   */
  addExpires?: boolean;
}

/**
 * For content-hashed build output only (`/assets/*`): the URL changes when
 * the content changes, so browsers may keep the file for a year unchecked.
 */
export const CACHE_IMMUTABLE = 'public, max-age=31536000, immutable';

/**
 * For files that keep their URL when their content changes (Pagefind, OG
 * images, icons, the manifest, the giscus stylesheets). Browsers reuse the
 * file for five minutes, then revalidate it with the ETag that Cloudflare
 * sends and usually get `304 Not Modified`. HTML keeps Cloudflare's default
 * (`max-age=0, must-revalidate`).
 */
export const CACHE_REVALIDATE = 'public, max-age=300, must-revalidate';

/** Removes the `Cache-Control` value of earlier rules (see `HeaderEntry.detach`). */
const detachCacheControl: HeaderEntry = { name: 'Cache-Control', value: '', detach: true };

const analyticsPreconnectLink = '<https://analytics.dnbhub.xyz>; rel="preconnect"';

const homepageAgentDiscoveryLink = [
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '</llms.txt>; rel="service-desc"; type="text/markdown"',
  '</llms-full.txt>; rel="service-doc"; type="text/markdown"',
  analyticsPreconnectLink,
].join(', ');

/**
 * Base Cloudflare Workers Static Assets `_headers` rules.
 *
 * FRONTMATTER HEADERS
 * ────────────────────
 * A blog post can add headers scoped to its own permalink via frontmatter:
 *
 *   headers:
 *     X-Robots-Tag: noindex
 *
 * No path is given because it's implicit (the post's own URL). See the
 * `headers` field on `blogSchema` in `src/content.config.ts`, and
 * `src/scripts/build/collect-frontmatter-headers.ts`, which scans post
 * frontmatter at build time and turns matches into `PathRule` objects
 * appended after `headerRules`/`moduleHeaderRules` by
 * `generateHeadersIntegration` in `build-hooks.ts`.
 */
export const headerRules: PathRule[] = [
  {
    path: '/*',
    headers: [
      {
        name: 'Content-Security-Policy',
        value:
          "base-uri 'self'; child-src 'self'; connect-src 'self' https://analytics.dnbhub.xyz/ https://api.github.com/ cloudflareinsights.com; default-src 'self'; font-src 'self'; form-action 'self' https://formspree.io/f/xoqyzooe; frame-ancestors 'self'; frame-src 'self' https://open.spotify.com/ https://giscus.app/ https://www.youtube-nocookie.com; img-src 'self' https://analytics.dnbhub.xyz/ ytimg.googleusercontent.com https://i.ytimg.com; manifest-src 'self'; media-src 'self'; object-src 'none'; script-src 'self' 'unsafe-eval' 'unsafe-inline' 'wasm-unsafe-eval' https://giscus.app/ https://unpkg.com static.cloudflareinsights.com https://analytics.dnbhub.xyz/; style-src 'self' 'unsafe-inline' https://giscus.app/; worker-src 'self'; upgrade-insecure-requests;",
        disabled: true,
      },
      { name: 'Referrer-Policy', value: 'no-referrer' },
      { name: 'X-Content-Type-Options', value: 'nosniff' },
      { name: 'X-Frame-Options', value: 'DENY' },
      { name: 'X-XSS-Protection', value: '1; mode=block' },
      { name: 'Link', value: analyticsPreconnectLink },
    ],
  },
  {
    path: '/',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Link', value: homepageAgentDiscoveryLink },
      {
        name: 'Permissions-Policy',
        value:
          'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
      },
    ],
  },
  {
    path: '/blog/:year/:slug/',
    comment: 'Pattern-based Markdown alternate discovery for rendered blog posts.',
    headers: [
      { name: 'Link', value: '</blog/:year/:slug.md>; rel="alternate"; type="text/markdown"' },
      { name: 'Vary', value: 'Accept' },
    ],
  },
  {
    path: '/blog/:year/:slug.md',
    comment: 'Pattern-based HTML alternate discovery for Markdown blog representations.',
    headers: [
      { name: 'Content-Type', value: 'text/markdown; charset=utf-8' },
      { name: 'Link', value: '</blog/:year/:slug/>; rel="alternate"; type="text/html"' },
      { name: 'Vary', value: 'Accept' },
    ],
  },
  {
    path: '/*.html',
    headers: [{ name: 'Accept-Encoding', value: 'gzip, deflate, br' }],
  },
  {
    path: '/*.manifest',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
      { name: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
    ],
  },
  {
    path: '/*.js',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
      { name: 'Content-Type', value: 'text/javascript; charset=utf-8' },
    ],
  },
  {
    path: '/*.ico',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
  {
    path: '/*.css',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
  {
    path: '/*.jpg',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
  {
    path: '/*.jpeg',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
  {
    path: '/*.png',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
  {
    path: '/*.gif',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
  {
    path: '/*.eot',
    headers: [{ name: 'Accept-Encoding', value: 'gzip, deflate, br' }],
  },
  {
    path: '/*.ttf',
    headers: [{ name: 'Accept-Encoding', value: 'gzip, deflate, br' }],
  },
  {
    path: '/assets/*',
    comment:
      "Astro's content-hashed build output: a changed file gets a new URL. Detach the " +
      'short value of the file-type rules above, otherwise Cloudflare joins both values.',
    headers: [detachCacheControl, { name: 'Cache-Control', value: CACHE_IMMUTABLE }],
    addExpires: true,
  },
  {
    path: '/assets/styles/*',
    comment:
      "giscus.app fetches custom theme stylesheets via fetch() from its own origin, which " +
      'requires an explicit CORS allowance - see Giscus.astro. ' +
      "Cache-Control and Expires are detached and set short (no `immutable`) because these " +
      "files aren't content-hashed and can change without a URL bump - the `/assets/*` " +
      "immutable value would otherwise leave stale responses cached in giscus.app's request " +
      'partition for up to a year.',
    headers: [
      { name: 'Access-Control-Allow-Origin', value: 'https://giscus.app' },
      detachCacheControl,
      { name: 'Expires', value: '', detach: true },
      { name: 'Cache-Control', value: CACHE_REVALIDATE },
    ],
  },
];

/**
 * Rules contributed by site modules or integrations.
 * These are appended after `headerRules` in the generated file under a
 * labelled section comment so they are easy to identify.
 */
export const moduleHeaderRules: PathRule[] = [
  {
    path: '/feed.json',
    headers: [
      { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
      { name: 'Content-Type', value: 'application/json; charset=utf-8' },
    ],
  },
  ...Object.values(SOCIALSPEC_FILES).map(
    (file): PathRule => ({
      path: file.path,
      comment:
        'SocialSpec file (https://socialspec.org/), readable from any origin. ' +
        'CORS preflight requests are answered in src/worker.ts.',
      headers: [
        { name: 'Content-Type', value: file.contentType },
        ...Object.entries(SOCIALSPEC_CORS_HEADERS).map(([name, value]) => ({ name, value })),
      ],
    }),
  ),
  {
    path: '/.well-known/avatar',
    comment:
      'The avatar has no file extension, so Cloudflare sends no Content-Type. ' +
      'contact.vcf and about.md use this URL as the profile image.',
    headers: [{ name: 'Content-Type', value: 'image/png' }],
  },
];
