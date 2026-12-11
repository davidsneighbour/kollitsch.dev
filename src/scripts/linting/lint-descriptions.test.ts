// @vitest-environment node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import fg from 'fast-glob';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { lintDescriptionFile, MAX, MIN, main } from './lint-descriptions.ts';

let root: string;
const files: Record<string, string> = {};

function write(name: string, description: string | undefined): string {
  const file = path.join(root, name);
  const line =
    description === undefined ? '' : `description: "${description}"\n`;
  fs.writeFileSync(file, `---\ntitle: Test\n${line}---\n`);
  return file;
}

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-descriptions-'));
  files.ok = write('ok.md', 'x'.repeat(MIN));
  files.short = write('short.md', 'x'.repeat(MIN - 1));
  files.long = write('long.mdx', 'x'.repeat(MAX + 1));
  files.empty = write('empty.md', '   ');
  files.missing = write('missing.md', undefined);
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
  vi.spyOn(console, 'warn').mockImplementation(record);
  return lines;
}

describe('lintDescriptionFile', () => {
  it('accepts a trimmed description inside the 110-160 band', () => {
    expect(lintDescriptionFile(files.ok!)).toEqual({
      file: files.ok,
      length: MIN,
      status: 'ok',
    });
  });

  it('warns below and above the band', () => {
    expect(lintDescriptionFile(files.short!).status).toBe('warning');
    expect(lintDescriptionFile(files.long!).status).toBe('warning');
  });

  it('fails for an empty or missing description', () => {
    expect(lintDescriptionFile(files.empty!).status).toBe('error');
    expect(lintDescriptionFile(files.missing!).status).toBe('error');
  });
});

describe('lint-descriptions CLI', () => {
  it('checks only the selected files', () => {
    const output = captureConsole();
    expect(main([files.ok!, files.short!])).toBe(0);
    expect(output).toEqual([
      `WARNING ${files.short}:1:1 description length ${MIN - 1} (expected ${MIN}-${MAX})`,
    ]);
  });

  it('exits 1 when a selected file has no description', () => {
    const output = captureConsole();
    expect(main([files.missing!])).toBe(1);
    expect(output).toEqual([
      `ERROR ${files.missing}:1:1 description frontmatter MUST exist and MUST NOT be empty`,
    ]);
  });

  it('exits 2 for a target that cannot be linted', () => {
    const output = captureConsole();
    expect(main([path.join(root, 'missing-file.md')])).toBe(2);
    expect(output[0]).toMatch(/file or directory not found/);
  });

  it('still checks every file in src/content when no target is given', () => {
    const output = captureConsole();
    main([]);
    const reported = new Set(
      output.map((line) => line.replace(/^(?:ERROR|WARNING) /, '').split(':')[0]),
    );
    const all = fg.sync('src/content/**/*.{md,mdx}');
    // Every reported file is in the default scope, and the scope still
    // includes tag files, not only blog posts.
    for (const file of reported) expect(all).toContain(file);
    expect([...reported].some((file) => file?.startsWith('src/content/tags/'))).toBe(true);
  });
});
