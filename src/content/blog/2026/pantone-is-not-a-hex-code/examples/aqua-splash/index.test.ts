// @vitest-environment node

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createDescriptor } from '@utils/code-playground.schema.ts';
import { describe, expect, it } from 'vitest';

const directory = fileURLToPath(new URL('.', import.meta.url));
const read = (name: string): string => readFileSync(`${directory}${name}`, 'utf8');
const script = read('index.js').replace(/^import state[^\n]+\n/, '');

function simulate(brightness: number, warmth: number) {
  const swatch = { style: { backgroundColor: '' } };
  const result = { textContent: '' };
  const document = {
    querySelector: (selector: string) => selector === '#simulation' ? swatch : result,
  };
  runInNewContext(script, { addEventListener: () => undefined, document, state: { brightness, warmth } });
  return { swatch, result };
}

describe('Aqua Splash playground', () => {
  it('validates its authored files and control defaults with the shared schema', () => {
    const descriptor = createDescriptor({
      example: 'aqua-splash',
      files: Object.fromEntries(
        readdirSync(directory)
          .filter((name) => /\.(html|css|js|json)$/.test(name))
          .map((name) => [name, read(name)]),
      ),
      leaf: '2026/pantone-is-not-a-hex-code',
    });
    expect(descriptor.exampleId).toBe('aqua-splash');
  });

  it('keeps neutral conditions equal to the published RGB approximation', () => {
    const { swatch, result } = simulate(100, 0);
    expect(result.textContent).toBe('rgb(133 206 209)');
    expect(swatch.style.backgroundColor)
      .toBe('rgb(133 206 209)');
  });

  it('clips the cool extreme without exceeding an RGB channel', () => {
    const { result } = simulate(120, -60);
    expect(result.textContent).toBe('rgb(88 247 255)');
  });

  it('applies a warm shift and reduced brightness', () => {
    const { swatch, result } = simulate(30, 60);
    expect(result.textContent).toBe('rgb(58 62 45)');
    expect(swatch.style.backgroundColor).toBe(result.textContent);
  });
});
