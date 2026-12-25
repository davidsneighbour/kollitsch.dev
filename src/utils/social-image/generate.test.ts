// @vitest-environment node
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { renderSocialImage } from './generate.ts';

const params = {
  format: 'jpeg' as const,
  images: { cover: '' },
  template: 'post-instagram' as const,
  texts: {
    author: 'Author',
    byline: '',
    date: '',
    'site-title': 'Site',
    title: 'Example post',
  },
};

describe('renderSocialImage', () => {
  it('renders a template at its output size', async () => {
    const { buffer } = await renderSocialImage({
      ...params,
      height: 1350,
      width: 1080,
    });
    const { format, height, width } = await sharp(buffer).metadata();
    expect({ format, height, width }).toEqual({
      format: 'jpeg',
      height: 1350,
      width: 1080,
    });
  });

  it('rejects a template with a different aspect ratio', async () => {
    await expect(
      renderSocialImage({ ...params, height: 630, width: 1200 }),
    ).rejects.toThrow('expected 1200x630');
  });
});
