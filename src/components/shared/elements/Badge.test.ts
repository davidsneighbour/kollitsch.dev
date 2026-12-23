// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

describe('Badge component (props contract)', () => {
  it('exports a Props interface/type', async () => {
    // resolve the .astro component path relative to this test file
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'Badge.astro');

    const src = await fs.readFile(componentPath, 'utf8');

    // heuristic: match `export interface XProps` or `export type XProps =`
    const regex = /export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/;
    expect(regex.test(src)).toBe(true);
  });

  it('supports shadcn-style variants and custom classes', async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'Badge.astro');
    const src = await fs.readFile(componentPath, 'utf8');

    expect(src).toContain('export type BadgeVariant');
    expect(src).toContain('variant?: BadgeVariant');
    expect(src).toContain('green:');
    expect(src).toContain('${extraClass}');
  });

  it('uses solid focus rings, because tints fall below 3:1', async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const src = await fs.readFile(path.join(testDir, 'Badge.astro'), 'utf8');

    expect(src).not.toMatch(/focus-visible:ring-[a-z]+-\d+\/\d+/);
  });

  it('never replaces the visible text as the accessible name', async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const src = await fs.readFile(path.join(testDir, 'Badge.astro'), 'utf8');

    expect(src).not.toContain('aria-label=');
  });
});
