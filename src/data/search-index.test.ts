// @vitest-environment node

import { readFile } from 'node:fs/promises';
import fg from 'fast-glob';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFile(file, 'utf8');

describe('content of the search index', () => {
  it('has the post, but not the parts around it', async () => {
    const post = await read('src/components/content/article/Post.astro');
    expect(post).toContain('data-pagefind-body');
    expect(post).toContain('searchable = false');
    const ignored = post.slice(post.indexOf('<div data-pagefind-ignore>'));
    for (const part of ['ShareSeparator', 'Meta', 'Giscus', 'PaginationSingle'])
      expect(ignored).toContain(`<${part}`);
  });

  it('has each post once, from its own page', async () => {
    const files = await fg('src/**/*.astro');
    const users: string[] = [];
    for (const file of files) {
      if (/<BlogPost[^>]*\ssearchable/.test(await read(file))) users.push(file);
    }
    expect(users).toEqual(['src/pages/blog/[year]/[slug]/index.astro']);
  });

  it('has only the pages that ask for it', async () => {
    const layout = await read('src/layouts/ContentPage.astro');
    expect(layout).toContain('frontmatter?.config?.pagefind === true');

    const pages = await fg('src/pages/**/*.md');
    const searchable: string[] = [];
    for (const page of pages) {
      const { data } = matter(await read(page));
      if (data['config']?.pagefind === true) searchable.push(page);
    }
    expect(searchable.sort()).toEqual([
      'src/pages/about.md',
      'src/pages/connect.md',
      'src/pages/privacy-policy.md',
      'src/pages/security-policy.md',
      'src/pages/uses.md',
    ]);
  });
});
