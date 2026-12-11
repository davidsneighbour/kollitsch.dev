#!/usr/bin/env node
// Checks the `description` frontmatter of content files.
//
// Usage:
//   node src/scripts/linting/lint-descriptions.ts [FILE|DIR ...]
//
// Without FILE or DIR, it checks every .md/.mdx file in src/content (blog
// posts and tag files). With them, it checks only those files (or the
// .md/.mdx files below those directories).
//
// A missing or empty description is an error (exit 1). A length outside
// 110-160 characters is a warning only (exit 0). The 110-160 band is the
// repository warning range; the kdev-postreview skill uses 140-160 as its
// editorial target for new or edited descriptions. Both are deliberate:
// see documentation/content/post-review.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import {
  ContentTargetError,
  collectContentFiles,
  parseContentLintArgs,
} from './content-files.ts';

export const DEFAULT_CONTENT_DIR = 'src/content';
export const MIN = 110;
export const MAX = 160;

export type DescriptionResult =
  | { file: string; status: 'ok'; length: number }
  | { file: string; status: 'warning'; length: number }
  | { file: string; status: 'error' };

/** Checks one file's trimmed `description` frontmatter. */
export function lintDescriptionFile(file: string): DescriptionResult {
  const { data } = matter(fs.readFileSync(file, 'utf8'));
  const description =
    typeof data.description === 'string' ? data.description.trim() : '';

  if (!description) return { file, status: 'error' };

  const length = description.length;
  return {
    file,
    length,
    status: length < MIN || length > MAX ? 'warning' : 'ok',
  };
}

/** Runs the CLI and returns its exit code. */
export function main(argv: readonly string[]): number {
  let files: string[];
  try {
    const args = parseContentLintArgs(argv);
    files = collectContentFiles(args.targets, DEFAULT_CONTENT_DIR);
  } catch (error) {
    if (error instanceof ContentTargetError) {
      console.error(`ERROR lint-descriptions: ${error.message}`);
      return 2;
    }
    throw error;
  }

  let hasErrors = false;
  for (const file of files) {
    const result = lintDescriptionFile(file);

    if (result.status === 'error') {
      console.error(
        `ERROR ${file}:1:1 description frontmatter MUST exist and MUST NOT be empty`,
      );
      hasErrors = true;
    } else if (result.status === 'warning') {
      console.warn(
        `WARNING ${file}:1:1 description length ${result.length} (expected ${MIN}-${MAX})`,
      );
    }
  }

  return hasErrors ? 1 : 0;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  process.exit(main(process.argv.slice(2)));
}
