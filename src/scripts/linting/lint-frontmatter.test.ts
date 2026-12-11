// @vitest-environment node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import fg from 'fast-glob';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { lintFrontmatterFile, main } from './lint-frontmatter.ts';

let root: string;
let validPost: string;
let invalidPost: string;

const validFrontmatter = [
  '---',
  'title: A valid post',
  'description: A description that is long enough to be valid for this test.',
  'date: 2026-01-01',
  'fmContentType: blog',
  'tags:',
  '  - testing',
  '---',
  '',
  'Body.',
].join('\n');

const invalidFrontmatter = [
  '---',
  'description: ""',
  'date: 2026-01-01',
  'fmContentType: blog',
  'tags:',
  '  - Not Kebab',
  '---',
].join('\n');

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-frontmatter-'));
  validPost = path.join(root, 'valid', 'index.md');
  invalidPost = path.join(root, 'invalid', 'index.mdx');
  fs.mkdirSync(path.dirname(validPost));
  fs.mkdirSync(path.dirname(invalidPost));
  fs.writeFileSync(validPost, validFrontmatter);
  fs.writeFileSync(invalidPost, invalidFrontmatter);
});

afterAll(() => {
  fs.rmSync(root, { force: true, recursive: true });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function captureConsole() {
  const lines: string[] = [];
  const record = (...parts: unknown[]) => {
    lines.push(parts.join(' '));
  };
  vi.spyOn(console, 'error').mockImplementation(record);
  vi.spyOn(console, 'log').mockImplementation(record);
  return lines;
}

describe('lintFrontmatterFile', () => {
  it('reports no issues for valid frontmatter', () => {
    expect(lintFrontmatterFile(validPost).issues).toEqual([]);
  });

  it('reports every issue of an invalid post at once', () => {
    const fields = lintFrontmatterFile(invalidPost).issues.map(
      (issue) => issue.field,
    );
    expect(fields).toEqual(
      expect.arrayContaining(['title', 'description', 'tags.0']),
    );
  });
});

describe('lint-frontmatter CLI', () => {
  it('checks only the selected file', () => {
    const output = captureConsole();
    expect(main([validPost])).toBe(0);
    expect(output).toEqual(['✔ Frontmatter is valid in 1 file(s).']);
  });

  it('fails for an invalid selected file and names only that file', () => {
    const output = captureConsole();
    expect(main([invalidPost])).toBe(1);
    expect(output.filter((line) => line.includes('✖'))).toEqual([
      `\n✖ ${invalidPost}`,
    ]);
  });

  it('exits 0 with --soft, even when a file is invalid', () => {
    captureConsole();
    expect(main(['--soft', invalidPost])).toBe(0);
  });

  it('exits 2 for a target that cannot be linted', () => {
    const output = captureConsole();
    expect(main([path.join(root, 'missing.md')])).toBe(2);
    expect(output[0]).toMatch(/file or directory not found/);
  });

  it('still checks every blog post when no target is given', () => {
    const output = captureConsole();
    const posts = fg.sync('src/content/blog/**/*.{md,mdx}');
    expect(main([])).toBe(0);
    expect(output.at(-1)).toBe(
      `✔ Frontmatter is valid in ${posts.length} file(s).`,
    );
  });
});
