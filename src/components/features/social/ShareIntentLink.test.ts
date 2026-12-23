// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';
import ShareIntentLink from './ShareIntentLink.astro';

it('renders a normal static share without instance-trigger attributes', async () => {
  const container = await AstroContainer.create();
  const { document } = new JSDOM(
    await container.renderToString(ShareIntentLink, {
      props: {
        share: { url: 'https://example.test/share?text={title}' },
        values: { title: 'A & B' },
      },
      slots: { default: 'Share' },
    }),
  ).window;
  const link = document.querySelector('a');
  expect(link?.getAttribute('href')).toBe(
    'https://example.test/share?text=A%20%26%20B',
  );
  expect(link?.getAttribute('data-share-intent')).toBeNull();
  expect(link?.textContent.trim()).toBe('Share');
});

it('normalises the configured default for the no-script destination', async () => {
  const container = await AstroContainer.create();
  const { document } = new JSDOM(
    await container.renderToString(ShareIntentLink, {
      props: {
        share: {
          instance: {
            default: 'https://MAS.TO/',
            prompt: 'Choose a server',
            storageKey: 'test_instance',
          },
          url: 'https://{instance}/share?text={title}',
        },
        values: { title: 'Example' },
      },
      slots: { default: 'Share' },
    }),
  ).window;
  const link = document.querySelector('a');
  expect(link?.getAttribute('href')).toBe('https://mas.to/share?text=Example');
  expect(link?.getAttribute('data-share-intent')).toBe('');
});
