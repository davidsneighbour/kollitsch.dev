import fs from 'node:fs';
import path from 'node:path';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import { getBlogSocialImagePath } from '../../utils/social-image/paths.ts';

/**
 * Rendered checks for one blog post: route, anchors, local links and media,
 * canonical URL, robots policy, social image, and structured data. The
 * expected values come from the post's source file, so the checks compare
 * the rendered page with what the post says.
 *
 * Select the post with the POST environment variable. It accepts a post id
 * (`2026/my-post`), a route (`/blog/2026/my-post/`), or a source path
 * (`src/content/blog/2026/my-post/index.md`). Without POST, the spec checks
 * the first post on /blog/, so it also runs in the normal e2e suite:
 *
 *   POST=2026/my-post npx playwright test --tsconfig ./tsconfig.playwright.json src/test/content/post-render.spec.ts
 *
 * The page comes from the Playwright dev server (see playwright.config.ts),
 * so this is render evidence for the working tree, not for the live site.
 */

const BLOG_DIR = 'src/content/blog';
// Read with fs: the Playwright tsconfig does not allow JSON import attributes.
const SITE_URL: string = (
  JSON.parse(fs.readFileSync('src/data/setup.json', 'utf8')) as { url: string }
).url;

interface PostSource {
  id: string;
  file: string;
  title: string;
  description: string;
  draft: boolean;
}

/** Turns any accepted POST form into a post id such as `2026/my-post`. */
function toPostId(selector: string): string {
  let value = selector.trim();
  if (/^https?:\/\//.test(value)) value = new URL(value).pathname;
  value = value.replace(/\\/g, '/');
  if (value.startsWith(`${BLOG_DIR}/`)) {
    value = value
      .slice(BLOG_DIR.length + 1)
      .replace(/\/index\.mdx?$/, '')
      .replace(/\.mdx?$/, '');
  }
  value = value.replace(/^\/?blog\//, '').replace(/^\/+|\/+$/g, '');
  return value;
}

function readPostSource(id: string): PostSource {
  const candidates = ['index.md', 'index.mdx'].map((name) =>
    path.join(BLOG_DIR, id, name),
  );
  candidates.push(`${path.join(BLOG_DIR, id)}.md`, `${path.join(BLOG_DIR, id)}.mdx`);

  const file = candidates.find((candidate) => fs.existsSync(candidate));
  if (!file) {
    throw new Error(
      `No source file for post "${id}". Tried: ${candidates.join(', ')}`,
    );
  }

  const { data } = matter(fs.readFileSync(file, 'utf8'));
  return {
    description: String(data['description'] ?? '').trim(),
    draft: data['draft'] === true,
    file,
    id,
    title: String(data['title'] ?? ''),
  };
}

async function resolvePost(page: Page): Promise<PostSource> {
  const selected = process.env['POST'];
  if (selected) return readPostSource(toPostId(selected));

  await page.goto('/blog/');
  const href = await page
    .locator('.grid-entrance a.heading-link')
    .first()
    .getAttribute('href');
  if (!href) throw new Error('No post link found on /blog/.');
  return readPostSource(toPostId(href));
}

async function expectOk(
  request: APIRequestContext,
  url: string,
  what: string,
): Promise<string> {
  const response = await request.get(url);
  expect(response.status(), `${what}: ${url}`).toBeLessThan(400);
  return response.text();
}

function idExistsInHtml(html: string, id: string): boolean {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\sid=["']${escaped}["']`).test(html);
}

test.describe('Rendered post checks', () => {
  let post: PostSource;
  let route: string;

  test.beforeEach(async ({ page }) => {
    post = await resolvePost(page);
    route = `/blog/${post.id}/`;
    const response = await page.goto(route);
    expect(response?.status(), `route ${route} (${post.file})`).toBe(200);
  });

  test('page anchors point to existing elements', async ({ page }) => {
    const missing = await page.locator('main a[href^="#"]').evaluateAll(
      (links) =>
        links
          .map((link) => link.getAttribute('href') ?? '')
          .filter((href) => href.length > 1)
          .filter((href) => {
            const fragment = href.slice(1);
            // Code playground settings links (`#<example>.<control>=<value>`)
            // name playgrounds, not element ids.
            if (/^[a-z0-9-]+\.[a-zA-Z0-9]+=/.test(fragment)) {
              return [...new URLSearchParams(fragment).keys()].some(
                (key) =>
                  !document.querySelector(
                    `[data-playground-example="${key.split('.')[0]}"]`,
                  ),
              );
            }
            return !document.getElementById(decodeURIComponent(fragment));
          }),
    );
    expect(missing, `anchors without a target in ${post.file}`).toEqual([]);
  });

  test('local links, their anchors, and local media resolve', async ({
    page,
    request,
  }) => {
    // One request for each link, so the time depends on the post.
    test.slow();
    const { links, media } = await page.locator('main').evaluate((main) => {
      const local = (value: string | null): value is string =>
        !!value && value.startsWith('/') && !value.startsWith('//');
      return {
        links: [...main.querySelectorAll('a[href]')]
          .map((link) => link.getAttribute('href'))
          .filter(local),
        media: [...main.querySelectorAll('img[src], video[src], source[src]')]
          .map((element) => element.getAttribute('src'))
          .filter(local),
      };
    });

    const pages = new Map<string, Set<string>>();
    for (const link of links) {
      const [pathname = '', hash] = link.split('#');
      if (!pages.has(pathname)) pages.set(pathname, new Set());
      if (hash) pages.get(pathname)?.add(decodeURIComponent(hash));
    }

    for (const [pathname, anchors] of pages) {
      // Same-page anchors are covered by the anchor test.
      if (pathname === route || pathname === '') continue;
      const html = await expectOk(request, pathname, 'local link');
      for (const anchor of anchors) {
        expect(
          idExistsInHtml(html, anchor),
          `anchor #${anchor} on ${pathname}`,
        ).toBe(true);
      }
    }

    for (const src of new Set(media)) {
      await expectOk(request, src, 'local media');
    }
  });

  test('canonical URL and robots policy match the post', async ({ page }) => {
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    const expected = new URL(route, SITE_URL).toString();
    await expect(canonical).toHaveAttribute('href', expected);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      expected,
    );

    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveCount(1);
    await expect(robots).toHaveAttribute(
      'content',
      post.draft ? 'noindex, nofollow, noarchive' : 'index, follow',
    );
  });

  test('descriptions agree and the Markdown alternate exists', async ({
    page,
    request,
  }) => {
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute('content');
    expect(description, `meta description (${post.file})`).toBeTruthy();
    for (const selector of [
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
    ]) {
      await expect(page.locator(selector)).toHaveAttribute(
        'content',
        description ?? '',
      );
    }

    const alternate = await page
      .locator('link[rel="alternate"][type="text/markdown"]')
      .getAttribute('href');
    expect(alternate, 'Markdown alternate link').toBeTruthy();
    await expectOk(
      request,
      new URL(alternate ?? '').pathname,
      'Markdown alternate',
    );
  });

  test('Twitter card tags use name and match Open Graph', async ({ page }) => {
    await expect(page.locator('meta[property^="twitter:"]')).toHaveCount(0);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    const ogTitle = await page
      .locator('meta[property="og:title"]')
      .getAttribute('content');
    expect(ogTitle, 'og:title').toBeTruthy();
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      'content',
      ogTitle ?? '',
    );
  });

  test('social image is the generated post image and loads', async ({
    page,
    request,
  }) => {
    const expectedPath = getBlogSocialImagePath(post.id);
    expect(expectedPath, `social image path for ${post.id}`).toBeTruthy();

    for (const selector of [
      'meta[property="og:image"]',
      'meta[name="twitter:image"]',
    ]) {
      const content = await page.locator(selector).first().getAttribute('content');
      expect(content, selector).toBeTruthy();
      const url = new URL(content ?? '', SITE_URL);
      expect(
        url.pathname,
        `${selector} falls back instead of using the post image; run the social image build`,
      ).toBe(expectedPath);
    }

    const response = await request.get(expectedPath ?? '');
    expect(response.status(), `social image ${expectedPath}`).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\//);
  });

  test('structured data describes the post', async ({ page }) => {
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((script) => script.textContent ?? ''));

    const parsed = blocks.map((text, index) => {
      try {
        return JSON.parse(text) as Record<string, unknown>;
      } catch (error) {
        throw new Error(`JSON-LD block ${index} is not valid JSON: ${error}`);
      }
    });

    const postings = parsed.filter((block) => block['@type'] === 'BlogPosting');
    expect(postings, 'BlogPosting JSON-LD blocks').toHaveLength(1);

    const posting = postings[0] ?? {};
    const md = new MarkdownIt();
    expect(posting['headline']).toBe(md.renderInline(post.title));
    expect(posting['description']).toBe(post.description);
    expect(posting['datePublished'], 'datePublished').toBeTruthy();
  });
});
