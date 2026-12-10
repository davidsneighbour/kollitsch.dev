// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  CACHE_IMMUTABLE,
  CACHE_REVALIDATE,
  headerRules,
  moduleHeaderRules,
} from './headers.ts';
import { renderHeaders } from '../scripts/build/build-headers.ts';

describe('headerRules homepage agent discovery', () => {
  it('advertises the API catalogue and LLM resources in one homepage Link field', () => {
    const homepageRule = headerRules.find((rule) => rule.path === '/');
    const linkValues =
      homepageRule?.headers
        .filter((header) => header.name === 'Link')
        .map((header) => header.value) ?? [];

    expect(linkValues).toHaveLength(1);
    expect(linkValues[0]).toContain(
      '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
    );
    expect(linkValues[0]).toContain(
      '</llms.txt>; rel="service-desc"; type="text/markdown"',
    );
    expect(linkValues[0]).toContain(
      '</llms-full.txt>; rel="service-doc"; type="text/markdown"',
    );
    expect(linkValues[0]).toContain(
      '<https://analytics.dnbhub.xyz>; rel="preconnect"',
    );
  });

  it('renders the homepage rule after the broad wildcard rule', () => {
    const wildcardRuleIndex = headerRules.findIndex((rule) => rule.path === '/*');
    const homepageRuleIndex = headerRules.findIndex((rule) => rule.path === '/');

    expect(wildcardRuleIndex).toBeGreaterThanOrEqual(0);
    expect(homepageRuleIndex).toBeGreaterThan(wildcardRuleIndex);
  });

  it('renders homepage agent discovery after the wildcard preconnect Link header', () => {
    const rendered = renderHeaders();

    const wildcardLinkIndex = rendered.indexOf(
      'Link: <https://analytics.dnbhub.xyz>; rel="preconnect"',
    );
    const homepageLinkIndex = rendered.indexOf(
      'Link: </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
    );

    expect(wildcardLinkIndex).toBeGreaterThanOrEqual(0);
    expect(homepageLinkIndex).toBeGreaterThan(wildcardLinkIndex);
  });
});

describe('moduleHeaderRules SocialSpec files', () => {
  it.each([
    ['/.well-known/following.opml', 'text/x-opml; charset=utf-8'],
    ['/.well-known/about.md', 'text/markdown; charset=utf-8'],
    ['/.well-known/contact.vcf', 'text/vcard; charset=utf-8'],
  ])('serves %s with its media type and open CORS', (path, contentType) => {
    const rule = moduleHeaderRules.find((entry) => entry.path === path);
    const header = (name: string): string | undefined =>
      rule?.headers.find((entry) => entry.name === name)?.value;

    expect(header('Content-Type')).toBe(contentType);
    expect(header('Access-Control-Allow-Origin')).toBe('*');
  });
});

/**
 * Applies a rendered `_headers` file to one URL path the way Cloudflare
 * documents it: every matching rule in file order, values of the same header
 * joined with ", ", and `! Name` removing what earlier rules added.
 * https://developers.cloudflare.com/workers/static-assets/headers/
 */
function resolveHeaders(file: string, path: string): Map<string, string> {
  const result = new Map<string, string>();
  let matches = false;
  for (const line of file.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue;
    if (!line.startsWith(' ')) {
      const pattern = line
        .trim()
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/:[A-Za-z]\w*/g, '[^/]+');
      matches = new RegExp(`^${pattern}$`).test(path);
      continue;
    }
    if (!matches) continue;
    const entry = line.trim();
    if (entry.startsWith('#')) continue;
    if (entry.startsWith('! ')) {
      result.delete(entry.slice(2).trim().toLowerCase());
      continue;
    }
    const colon = entry.indexOf(':');
    const name = entry.slice(0, colon).trim().toLowerCase();
    const value = entry.slice(colon + 1).trim();
    const current = result.get(name);
    result.set(name, current ? `${current}, ${value}` : value);
  }
  return result;
}

describe('Cache-Control as Cloudflare applies the rendered rules', () => {
  const file = renderHeaders();

  it.each([
    '/pagefind/pagefind-component-ui.js',
    '/pagefind/pagefind-component-ui.css',
    '/images/social/default.jpg',
    '/images/social/blog/2026/some-post.jpg',
    '/favicon.ico',
    '/icon-512.png',
    '/site.manifest',
  ])('revalidates %s, which keeps its URL when it changes', (path) => {
    const headers = resolveHeaders(file, path);
    expect(headers.get('cache-control')).toBe(CACHE_REVALIDATE);
    expect(headers.has('expires')).toBe(false);
  });

  it.each([
    '/assets/Header.CBIKP0-Y.css',
    '/assets/ec.ce64u.css',
    '/assets/favicon.oX_bwvrS.png',
    '/assets/fonts/exo2.a1b2c3.woff2',
  ])('keeps the content-hashed %s for a year, with one value', (path) => {
    const headers = resolveHeaders(file, path);
    expect(headers.get('cache-control')).toBe(CACHE_IMMUTABLE);
    expect(headers.get('expires')?.split(', ').length).toBeLessThanOrEqual(2);
    expect(headers.get('expires')).toMatch(/GMT$/);
  });

  it('serves the giscus theme stylesheets short-cached, with CORS and no Expires', () => {
    const headers = resolveHeaders(file, '/assets/styles/giscus-dark.css');
    expect(headers.get('cache-control')).toBe(CACHE_REVALIDATE);
    expect(headers.has('expires')).toBe(false);
    expect(headers.get('access-control-allow-origin')).toBe('https://giscus.app');
  });

  it('leaves HTML pages on the Cloudflare default (no Cache-Control rule)', () => {
    expect(resolveHeaders(file, '/').has('cache-control')).toBe(false);
    expect(
      resolveHeaders(file, '/blog/2026/some-post/').has('cache-control'),
    ).toBe(false);
  });

  it('renders detach entries as `! Name` after the rules they override', () => {
    const assets = file.indexOf('\n/assets/*\n');
    const css = file.indexOf('\n/*.css\n');
    expect(css).toBeGreaterThan(-1);
    expect(assets).toBeGreaterThan(css);
    expect(file.slice(assets)).toMatch(/^\n\/assets\/\*\n {2}! Cache-Control\n/);
  });
});
