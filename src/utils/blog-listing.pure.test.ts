// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { describeBlogListing } from './blog-listing.pure.ts';

const dates = [
  new Date('2024-06-08T05:00:00Z'),
  new Date('2024-05-03T05:00:00Z'),
];

describe('describeBlogListing', () => {
  it('names the first page without a number', () => {
    const text = describeBlogListing({ currentPage: 1, dates, totalPages: 16 });
    expect(text.title).toBe('Blog');
    expect(text.basePath).toBe('/blog');
    const intro = (text.intro ?? [])
      .map((part) => (typeof part === 'string' ? part : part.text))
      .join('');
    expect(intro).toContain(text.description);
    expect(intro).toContain(
      'Mostly Git, Linux, Bash, and Hugo, with some films and music',
    );
    // Longer descriptions are cut in the head of the page.
    expect(text.description.length).toBeLessThan(150);
  });

  it('gives every other page its own title and description', () => {
    const text = describeBlogListing({ currentPage: 8, dates, totalPages: 16 });
    expect(text.title).toBe('Blog, page 8');
    expect(text.description).toBe(
      'The blog of Patrick Kollitsch, page 8 of 16, published 3 May to 8 June 2024.',
    );
  });

  it('names the year on the year pages', () => {
    const input = { dates, totalPages: 4, year: '2024' };
    const first = describeBlogListing({ ...input, currentPage: 1 });
    const second = describeBlogListing({ ...input, currentPage: 2 });
    expect(first.title).toBe('Posts from 2024');
    expect(first.intro).toBeUndefined();
    expect(second.title).toBe('Posts from 2024, page 2');
    expect(second.heading).toBe('Posts from 2024');
    expect(second.basePath).toBe('/blog/2024');
    expect(second.description).toContain('Posts from 2024');
  });
});
