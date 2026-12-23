// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import FeedReader from './FeedReader.astro';

describe('FeedReader', () => {
  it('renders defaults for label, description, and feed cards', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FeedReader);
    const { document } = new JSDOM(html).window;

    const heading = document.querySelector('h3');
    expect(heading?.textContent.trim()).toBe('Follower Feeds');

    const description = document.querySelector('#follower-feeds-description');
    expect(description?.textContent.trim()).toBe(
      "Read an eclectic selection of Patrick's reading",
    );
    expect(heading?.getAttribute('aria-describedby')).toBe(
      'follower-feeds-description',
    );

    const cards = [...document.querySelectorAll('a')];
    expect(cards).toHaveLength(2);

    const webCards = cards.filter((card) =>
      card.textContent.includes('Web, Tech & Development'),
    );
    expect(webCards).toHaveLength(1);
    const webCard = webCards[0];
    expect(webCard?.getAttribute('href')).toBe(
      'https://kollitsch.dev/dnb-webdev.rss.xml',
    );
    expect(webCard?.getAttribute('target')).toBe('_blank');
    expect(webCard?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(webCard?.querySelector('img')?.getAttribute('alt')).toBe(
      'Web, Tech and Development feed',
    );

    const thisCards = cards.filter((card) =>
      card.textContent.includes('This & That'),
    );
    expect(thisCards).toHaveLength(1);
    const thisCard = thisCards[0];
    expect(thisCard?.getAttribute('href')).toBe(
      'https://kollitsch.dev/dnb-entertainment.rss.xml',
    );
    expect(thisCard?.getAttribute('target')).toBe('_blank');
    expect(thisCard?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(thisCard?.querySelector('img')?.getAttribute('alt')).toBe(
      'This & That feed',
    );
  });

  it('accepts custom copy and URLs', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FeedReader, {
      props: {
        description: 'Custom description for feeds',
        label: 'Custom Label',
        linkThisAndThat: 'https://example.com/this',
        linkWebTech: 'https://example.com/web',
      },
    });
    const { document } = new JSDOM(html).window;

    const heading = document.querySelector('h3');
    expect(heading?.textContent.trim()).toBe('Custom Label');
    expect(
      document.querySelector('#follower-feeds-description')?.textContent.trim(),
    ).toBe('Custom description for feeds');

    const links = [...document.querySelectorAll('a')].map((link) =>
      link.getAttribute('href'),
    );

    expect(links).toEqual([
      'https://example.com/web',
      'https://example.com/this',
    ]);
  });
});
