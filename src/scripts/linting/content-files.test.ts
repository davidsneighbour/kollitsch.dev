// @vitest-environment node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import fg from 'fast-glob';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  ContentTargetError,
  collectContentFiles,
  parseContentLintArgs,
  walkContentFiles,
} from './content-files.ts';

let root: string;

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'content-files-'));
  fs.mkdirSync(path.join(root, 'a'));
  fs.mkdirSync(path.join(root, 'b'));
  fs.mkdirSync(path.join(root, 'empty'));
  fs.writeFileSync(path.join(root, 'a', 'one.md'), '---\n---\n');
  fs.writeFileSync(path.join(root, 'a', 'two.mdx'), '---\n---\n');
  fs.writeFileSync(path.join(root, 'b', 'three.md'), '---\n---\n');
  fs.writeFileSync(path.join(root, 'b', 'notes.txt'), 'not content');
  fs.writeFileSync(path.join(root, 'empty', 'image.png'), '');
});

afterAll(() => {
  fs.rmSync(root, { force: true, recursive: true });
});

describe('collectContentFiles', () => {
  it('scans the whole default directory when no target is given', () => {
    expect(collectContentFiles([], root)).toEqual([
      path.join(root, 'a', 'one.md'),
      path.join(root, 'a', 'two.mdx'),
      path.join(root, 'b', 'three.md'),
    ]);
  });

  it('keeps the repository-wide default for the blog and content folders', () => {
    for (const dir of ['src/content/blog', 'src/content']) {
      const expected = fg.sync(`${dir}/**/*.{md,mdx}`).sort();
      expect(collectContentFiles([], dir)).toEqual(expected);
    }
  });

  it('returns only the selected files, not the rest of the default directory', () => {
    const target = path.join(root, 'b', 'three.md');
    expect(collectContentFiles([target], root)).toEqual([target]);
  });

  it('expands a directory target and removes duplicates', () => {
    const file = path.join(root, 'a', 'one.md');
    expect(collectContentFiles([path.join(root, 'a'), file], root)).toEqual([
      file,
      path.join(root, 'a', 'two.mdx'),
    ]);
  });

  it('rejects a missing target', () => {
    expect(() =>
      collectContentFiles([path.join(root, 'missing.md')], root),
    ).toThrow(ContentTargetError);
  });

  it('rejects a file that is not Markdown or MDX', () => {
    expect(() =>
      collectContentFiles([path.join(root, 'b', 'notes.txt')], root),
    ).toThrow(/not a Markdown file/);
  });

  it('rejects a directory without content files', () => {
    expect(() =>
      collectContentFiles([path.join(root, 'empty')], root),
    ).toThrow(/contains no \.md or \.mdx files/);
  });
});

describe('walkContentFiles', () => {
  it('ignores files that are not Markdown or MDX', () => {
    expect(walkContentFiles(path.join(root, 'b'))).toEqual([
      path.join(root, 'b', 'three.md'),
    ]);
  });
});

describe('parseContentLintArgs', () => {
  it('splits targets from known flags', () => {
    const args = parseContentLintArgs(['--soft', 'a.md', 'dir'], ['soft']);
    expect(args.targets).toEqual(['a.md', 'dir']);
    expect([...args.flags]).toEqual(['soft']);
  });

  it('rejects an unknown flag instead of treating it as a target', () => {
    expect(() => parseContentLintArgs(['--sof'], ['soft'])).toThrow(
      /unknown option --sof/,
    );
  });
});
