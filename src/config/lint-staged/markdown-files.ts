// Chooses the staged Markdown files that the commit hook lints.
// See documentation/content/vale.md, section "Commit hook".

import path from 'node:path';

/** The only Markdown file in the repository root that the hook lints. */
export const LINTED_ROOT_MARKDOWN_FILES = new Set(['README.md']);

/**
 * Returns true when the commit hook lints this Markdown file.
 *
 * - Files in the repository root are skipped, except `README.md`. Root files such
 *   as `AGENTS.md`, `DESIGN.md`, and `PRODUCT.md` are not linted.
 * - `CHANGELOG.md` files are skipped in every folder; release tooling writes them.
 * - Agent definitions under `.claude/agents/` are skipped; skill installers write
 *   and overwrite them.
 */
export function isLintedMarkdownFile(file: string, rootDir: string): boolean {
  const relativePath = path.relative(rootDir, path.resolve(rootDir, file)).split(path.sep).join('/');

  if (relativePath.startsWith('../') || path.isAbsolute(relativePath)) return false;
  if (path.posix.basename(relativePath) === 'CHANGELOG.md') return false;
  if (relativePath.startsWith('.claude/agents/')) return false;
  if (!relativePath.includes('/')) return LINTED_ROOT_MARKDOWN_FILES.has(relativePath);

  return true;
}

/** Keeps the files that the commit hook lints, in their original order and form. */
export function lintedMarkdownFiles(files: readonly string[], rootDir: string): string[] {
  return files.filter((file) => isLintedMarkdownFile(file, rootDir));
}
