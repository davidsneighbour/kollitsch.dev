// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

describe('PostImage component (props contract)', () => {
  it('exports a Props interface/type', async () => {
    // resolve the .astro component path relative to this test file
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'PostImage.astro');

    const src = await fs.readFile(componentPath, 'utf8');

    // heuristic: match `export interface XProps` or `export type XProps =`
    const regex = /export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/;
    expect(regex.test(src)).toBe(true);
  });

  it('keeps the caption info button keyboard-reachable', async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const src = await fs.readFile(
      path.join(testDir, 'PostImage.astro'),
      'utf8',
    );

    expect(src).toContain('focus-visible:opacity-100');
    expect(src).toContain('[@media(hover:none)]:opacity-100');
  });

  it('activates caption links only while the caption is visible', async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const src = await fs.readFile(
      path.join(testDir, 'PostImage.astro'),
      'utf8',
    );

    // An always active link would catch taps on the cover while invisible.
    expect(src).not.toMatch(/[\s"]\[&_a\]:pointer-events-auto/);
    expect(src).toContain(
      'group-[.caption-visible]/postimg:[&_a]:pointer-events-auto',
    );
  });

  it('shows no caption and no player on post cards', async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const src = await fs.readFile(
      path.join(testDir, 'PostImage.astro'),
      'utf8',
    );

    expect(src).toContain(
      'const caption = preview || captionRepeatsTitle ? undefined : captionHtml;',
    );
    expect(src).toContain("preview && resolvedCover.type === 'video'");
  });
});
