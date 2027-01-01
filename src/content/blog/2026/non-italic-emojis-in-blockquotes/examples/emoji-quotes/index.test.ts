// @vitest-environment node

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDescriptor } from '@utils/code-playground.schema.ts';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const directory = fileURLToPath(new URL('.', import.meta.url));
const read = (name: string): string => readFileSync(`${directory}${name}`, 'utf8');
const files = Object.fromEntries(
  readdirSync(directory)
    .filter((name) => /\.(html|css|js|json)$/.test(name))
    .map((name) => [name, read(name)]),
);
const script = read('index.js').replace(/^import state[^\n]+\n/, '');

function run(state: unknown, supported = true, missing = false) {
  const quotations = Array.from({ length: 3 }, () => ({ textContent: '' }));
  const comparison = { dataset: { italic: '' }, querySelectorAll: () => quotations };
  const status = { textContent: '' };
  const report = vi.fn();
  const document = {
    querySelector: (selector: string) => selector === '#status' ? status : missing ? null : comparison,
  };
  runInNewContext(script, { addEventListener: () => undefined, state, document, CSS: { supports: () => supported }, console: { error: report } });
  return { comparison, quotations, status, report };
}

describe('emoji quotation playground', () => {
  it('loads a valid descriptor and preserves complete sample sequences', () => {
    expect(createDescriptor({ example: 'emoji-quotes', files, leaf: '2026/non-italic-emojis-in-blockquotes' })).toBeDefined();
    const state = JSON.parse(read('playground-state.json'));
    expect(state.sample).toContain('\u{1f469}\u200d\u{1f4bb}');
    expect(state.sample).toContain('\u{1f1f9}\u{1f1ed}');
    expect(state.sample).toContain('\u{1f44d}\u{1f3fd}');
  });

  it('assigns the same literal text to every quote and toggles italics', () => {
    const sample = '<strong>Literal markup</strong> \u2764\ufe0f';
    const result = run({ italic: false, sample });
    expect(result.comparison.dataset.italic).toBe('false');
    expect(result.quotations.map((q) => q.textContent)).toEqual([sample, sample, sample]);
    expect(run({ italic: true, sample }).comparison.dataset.italic).toBe('true');
  });

  it('disables synthesis only for the first method', () => {
    const css = read('styles.css');
    const rule = (name: string) => css.match(new RegExp(`\\.${name} \\{([^}]*)\\}`))?.[1];
    expect(rule('no-synthesis')).toContain('font-synthesis-style: none');
    expect(rule('font-alias')).toContain('Quote Emoji');
    expect(rule('font-alias')).not.toContain('font-synthesis');
  });

  it('explains missing browser support', () => {
    expect(run({ italic: true, sample: 'A quote' }, false).status.textContent).toContain('does not support');
  });

  it('reports malformed configuration and missing markup', () => {
    expect(run({ italic: 'yes', sample: 'A quote' }).report).toHaveBeenCalledOnce();
    expect(run({ italic: true, sample: 'A quote' }, true, true).report).toHaveBeenCalledOnce();
  });
});
