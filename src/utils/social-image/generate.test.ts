// @vitest-environment node
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { renderSocialImage } from './generate.ts';

describe('renderSocialImage', () => {
  it('keeps the output size when the layout is scaled', async () => {
    const { buffer } = await renderSocialImage({
      backgroundSrc: '',
      format: 'jpeg',
      height: 1350,
      postDateDisplay: '',
      scale: 1.5,
      title: 'Example post',
      width: 1080,
    });
    const { format, height, width } = await sharp(buffer).metadata();
    expect({ format, height, width }).toEqual({
      format: 'jpeg',
      height: 1350,
      width: 1080,
    });
  });
});
