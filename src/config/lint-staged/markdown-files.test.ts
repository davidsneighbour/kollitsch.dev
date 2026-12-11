// @vitest-environment node

import { describe, expect, it } from 'vitest';

import { isLintedMarkdownFile, lintedMarkdownFiles } from './markdown-files.ts';

const root = '/repo';

describe('isLintedMarkdownFile', () => {
  it('lints README.md in the repository root', () => {
    expect(isLintedMarkdownFile('/repo/README.md', root)).toBe(true);
  });

  it('skips other Markdown files in the repository root', () => {
    for (const file of ['AGENTS.md', 'DESIGN.md', 'PRODUCT.md', 'TODO.md', '.lychee.report.md', 'notes.markdown']) {
      expect(isLintedMarkdownFile(`/repo/${file}`, root)).toBe(false);
    }
  });

  it('lints Markdown files in folders, including uppercase names', () => {
    for (const file of [
      'documentation/content/vale.md',
      'src/content/blog/2024/post/index.md',
      '.agents/references/build-and-deploy.md',
      'src/packages/example/README.md',
      'documentation/notes.markdown',
    ]) {
      expect(isLintedMarkdownFile(`/repo/${file}`, root)).toBe(true);
    }
  });

  it('skips CHANGELOG.md in every folder', () => {
    expect(isLintedMarkdownFile('/repo/CHANGELOG.md', root)).toBe(false);
    expect(isLintedMarkdownFile('/repo/src/packages/example/CHANGELOG.md', root)).toBe(false);
  });

  it('skips generated agent definitions', () => {
    expect(isLintedMarkdownFile('/repo/.claude/agents/impeccable-documenter.md', root)).toBe(false);
  });

  it('skips files outside the repository', () => {
    expect(isLintedMarkdownFile('/other/README.md', root)).toBe(false);
  });

  it('accepts paths relative to the repository root', () => {
    expect(isLintedMarkdownFile('README.md', root)).toBe(true);
    expect(isLintedMarkdownFile('DESIGN.md', root)).toBe(false);
  });
});

describe('lintedMarkdownFiles', () => {
  it('keeps the linted files in their original order', () => {
    expect(
      lintedMarkdownFiles(['/repo/docs/b.md', '/repo/AGENTS.md', '/repo/README.md', '/repo/docs/a.md'], root),
    ).toEqual(['/repo/docs/b.md', '/repo/README.md', '/repo/docs/a.md']);
  });
});
