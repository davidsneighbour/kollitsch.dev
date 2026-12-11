// Shared file selection for the content lint scripts (`lint-frontmatter.ts`,
// `lint-descriptions.ts`). Without targets, a script scans its default
// directory, exactly as before file selection existed. With targets, it scans
// only those files and directories.
import fs from 'node:fs';
import path from 'node:path';

const CONTENT_EXTENSIONS = ['.md', '.mdx'];

/** Thrown when a target cannot be linted. The message names the target. */
export class ContentTargetError extends Error {
  override name = 'ContentTargetError';
}

function isContentFile(file: string): boolean {
  return CONTENT_EXTENSIONS.includes(path.extname(file).toLowerCase());
}

/**
 * Returns every Markdown and MDX file below `dir`, sorted, so the output
 * order does not depend on the file system.
 */
export function walkContentFiles(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .flatMap((entry) => {
      const full = path.join(dir, entry);
      if (fs.statSync(full).isDirectory()) return walkContentFiles(full);
      return isContentFile(full) ? [full] : [];
    })
    .sort();
}

/**
 * Resolves the files to lint.
 *
 * - No targets: all content files below `defaultDir`.
 * - A file target must exist and end in `.md` or `.mdx`.
 * - A directory target adds all content files below it, and must hold at
 *   least one.
 *
 * Duplicates are removed. Paths keep the form the caller passed, so findings
 * point to the path the user typed.
 *
 * @throws {ContentTargetError} for a missing target, a file that is not
 *   Markdown or MDX, or a directory without content files.
 */
export function collectContentFiles(
  targets: readonly string[],
  defaultDir: string,
): string[] {
  if (targets.length === 0) return walkContentFiles(defaultDir);

  const files = new Set<string>();
  for (const target of targets) {
    if (!fs.existsSync(target)) {
      throw new ContentTargetError(`${target}: file or directory not found`);
    }

    if (fs.statSync(target).isDirectory()) {
      const found = walkContentFiles(target);
      if (found.length === 0) {
        throw new ContentTargetError(
          `${target}: directory contains no .md or .mdx files`,
        );
      }
      for (const file of found) files.add(file);
      continue;
    }

    if (!isContentFile(target)) {
      throw new ContentTargetError(
        `${target}: not a Markdown file (expected .md or .mdx)`,
      );
    }
    files.add(target);
  }

  return [...files];
}

export interface ContentLintArgs {
  /** Files and directories to lint; empty means the default directory. */
  targets: string[];
  /** Flags such as `--soft`, without their leading dashes. */
  flags: Set<string>;
}

/**
 * Splits CLI arguments into targets and `--flags`. Unknown flags are
 * rejected, so a typo does not silently become a file target.
 *
 * @throws {ContentTargetError} for a flag that is not in `knownFlags`.
 */
export function parseContentLintArgs(
  argv: readonly string[],
  knownFlags: readonly string[] = [],
): ContentLintArgs {
  const targets: string[] = [];
  const flags = new Set<string>();

  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const flag = arg.slice(2);
      if (!knownFlags.includes(flag)) {
        throw new ContentTargetError(`unknown option ${arg}`);
      }
      flags.add(flag);
      continue;
    }
    targets.push(arg);
  }

  return { flags, targets };
}
