// @vitest-environment node
import {
  getBlogPostsForYear,
  getBlogYears,
  getVSCodeURL,
  getVSCodeUrlById,
} from '@utils/content';
import { stripHtmlTags } from '@utils/content.pure';
import { afterEach, describe, expect, it, vi } from 'vitest';

interface FixturePost {
  id: string;
  data: { date: Date; draft?: boolean; title: string };
}

// Fixture blog collection, deliberately out of date order, so the tests
// prove that the functions sort and do not rely on collection order.
const blogFixture = vi.hoisted((): FixturePost[] => {
  const post = (id: string, date: string, draft = false): FixturePost => ({
    data: { date: new Date(date), draft, title: id },
    id,
  });
  return [
    post('2024/spring', '2024-04-10T10:00:00Z'),
    post('2026/latest', '2026-11-30T10:00:00Z'),
    post('2025/only-post', '2025-06-01T10:00:00Z'),
    post('2024/winter', '2024-12-20T10:00:00Z'),
    post('2026/early', '2026-02-01T10:00:00Z'),
    post('2023/draft-only', '2023-05-05T10:00:00Z', true),
    post('2026/draft', '2026-12-01T10:00:00Z', true),
    post('2027/moved-draft', '2025-05-01T10:00:00Z', true),
  ];
});

// Partial mock: `content.config.ts` still needs the real `defineCollection`.
vi.mock(import('astro:content'), async (importOriginal) => ({
  ...(await importOriginal()),
  getCollection: vi.fn(async (name: string) =>
    name === 'blog' ? blogFixture : [],
  ) as never,
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getBlogYears', () => {
  it('returns each year with posts once, newest first (dev shows drafts)', async () => {
    vi.stubEnv('DEV', true);
    const years = await getBlogYears();

    expect(years.map((year) => year.id)).toEqual([
      '2027',
      '2026',
      '2025',
      '2024',
      '2023',
    ]);
    expect(years[0]).toEqual({
      href: '/blog/2027/',
      id: '2027',
      label: '2027',
    });
  });

  it('leaves out a year that only has drafts in production', async () => {
    vi.stubEnv('DEV', false);
    const years = await getBlogYears();

    expect(years.map((year) => year.id)).toEqual(['2026', '2025', '2024']);
    expect(years[0]?.href).toMatch(/^https?:\/\/[^/]+\/blog\/2026\/$/);
  });
});

describe('getBlogPostsForYear', () => {
  it('returns only posts of the given year, newest first', async () => {
    vi.stubEnv('DEV', false);
    const posts = await getBlogPostsForYear('2024');

    expect(posts.map((post) => post.id)).toEqual([
      '2024/winter',
      '2024/spring',
    ]);
  });

  it('includes drafts in dev and leaves them out in production', async () => {
    vi.stubEnv('DEV', true);
    expect((await getBlogPostsForYear('2026')).map((post) => post.id)).toEqual([
      '2026/draft',
      '2026/latest',
      '2026/early',
    ]);

    vi.stubEnv('DEV', false);
    expect((await getBlogPostsForYear('2026')).map((post) => post.id)).toEqual([
      '2026/latest',
      '2026/early',
    ]);
  });

  it('returns a single post for a year with one post', async () => {
    vi.stubEnv('DEV', false);
    const posts = await getBlogPostsForYear('2025');

    expect(posts.map((post) => post.id)).toEqual(['2025/only-post']);
  });

  it('lists a moved draft under its folder year in dev', async () => {
    vi.stubEnv('DEV', true);
    expect((await getBlogPostsForYear('2027')).map((post) => post.id)).toEqual([
      '2027/moved-draft',
    ]);
    expect((await getBlogPostsForYear('2025')).map((post) => post.id)).toEqual([
      '2025/only-post',
    ]);
  });

  it('returns an empty list for a year without posts', async () => {
    vi.stubEnv('DEV', false);
    expect(await getBlogPostsForYear('1999')).toEqual([]);
  });
});

describe('getVSCodeURL', () => {
  it('returns a vscode://file/ URL', () => {
    expect(getVSCodeURL('src/utils/content.ts')).toMatch(/^vscode:\/\/file\//);
  });

  it('produces the same path whether relativePath has a leading slash or not', () => {
    const withSlash = getVSCodeURL('/src/utils/content.ts');
    const withoutSlash = getVSCodeURL('src/utils/content.ts');
    expect(withSlash).toBe(withoutSlash);
  });

  it('does not double the separator between project root and relative path', () => {
    // path.join normalises both forms — the old string-concat would produce
    // `projectRoot + 'src/...'` → `…/kollitsch.devsrc/…` (missing separator)
    const url = getVSCodeURL('src/utils/content.ts');
    expect(url).not.toMatch(/[^/]src\//); // no missing separator before src/
  });
});

describe('getVSCodeUrlById', () => {
  it('builds a vscode URL for a blog post by id', () => {
    const url = getVSCodeUrlById('2024/my-post');
    expect(url).toMatch(/^vscode:\/\/file\//);
    expect(url).toContain('src/content/blog/2024/my-post/index.md');
  });
});

describe('stripHtmlTags', () => {
  it('removes inline HTML tags from post titles', () => {
    expect(
      stripHtmlTags(
        'Keeping <code>engines.node</code> aligned with the Node release schedule',
      ),
    ).toBe('Keeping engines.node aligned with the Node release schedule');
  });

  it('collapses redundant whitespace after stripping tags', () => {
    expect(stripHtmlTags('Hello <em>there</em>   world')).toBe(
      'Hello there world',
    );
  });
});
