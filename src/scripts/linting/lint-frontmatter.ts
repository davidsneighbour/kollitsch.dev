#!/usr/bin/env node
// Astro's content-collection loader only ever surfaces the FIRST Zod issue for
// an invalid entry (it formats `error.issues[0]` into the dev overlay / build
// error). That means fixing one frontmatter problem and reloading can just
// reveal the next one, one at a time. This script runs the same `blogSchema`
// directly against every post's frontmatter and prints every failing field at
// once, so all issues in a post are visible together.
//
// Usage:
//   node src/scripts/linting/lint-frontmatter.ts [--soft] [FILE|DIR ...]
//
// Without FILE or DIR, it checks all posts in src/content/blog. With them, it
// checks only those files (or the .md/.mdx files below those directories).
// --soft always exits 0, so it is not a passing gate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { blogSchema, deriveContentFormat } from '../../content/blog-schema.ts';
import {
  ContentTargetError,
  collectContentFiles,
  parseContentLintArgs,
} from './content-files.ts';

export const DEFAULT_BLOG_DIR = 'src/content/blog';

export interface FrontmatterIssue {
  field: string;
  message: string;
}

export interface FrontmatterResult {
  file: string;
  issues: FrontmatterIssue[];
}

/** Validates one post's frontmatter against `blogSchema`. */
export function lintFrontmatterFile(file: string): FrontmatterResult {
  const { data } = matter(fs.readFileSync(file, 'utf8'));
  const result = blogSchema.safeParse({
    ...data,
    contentFormat: deriveContentFormat(file),
  });

  if (result.success) return { file, issues: [] };

  return {
    file,
    issues: result.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : '(root)',
      message: issue.message,
    })),
  };
}

/** Runs the CLI and returns its exit code. */
export function main(argv: readonly string[]): number {
  let files: string[];
  let soft: boolean;
  try {
    const args = parseContentLintArgs(argv, ['soft']);
    soft = args.flags.has('soft');
    files = collectContentFiles(args.targets, DEFAULT_BLOG_DIR);
  } catch (error) {
    if (error instanceof ContentTargetError) {
      console.error(`✖ lint-frontmatter: ${error.message}`);
      return 2;
    }
    throw error;
  }

  let hasErrors = false;
  for (const file of files) {
    const { issues } = lintFrontmatterFile(file);
    if (issues.length === 0) continue;

    hasErrors = true;
    console.error(`\n✖ ${file}`);
    for (const issue of issues) {
      console.error(`  - ${issue.field}: ${issue.message}`);
    }
  }

  if (!hasErrors) {
    console.log(`✔ Frontmatter is valid in ${files.length} file(s).`);
  }

  return hasErrors && !soft ? 1 : 0;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  process.exit(main(process.argv.slice(2)));
}
