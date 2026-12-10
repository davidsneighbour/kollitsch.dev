// @vitest-environment node
import browserslist from 'browserslist';
import { transform } from 'lightningcss';
import { describe, expect, it } from 'vitest';
import { cssTargetsFromBrowserslist } from './css-target.ts';

describe('cssTargetsFromBrowserslist', () => {
  it('keeps the lowest version per browser in esbuild form', () => {
    expect(
      cssTargetsFromBrowserslist([
        'chrome 158',
        'chrome 112',
        'and_chr 157',
        'edge 112',
        'firefox 121',
        'and_ff 160',
        'ios_saf 16.6-16.7',
        'ios_saf 16.0',
        'safari 16.4',
        'safari 27',
      ]),
    ).toEqual(['chrome112', 'edge112', 'firefox121', 'ios16', 'safari16.4']);
  });

  it('skips browsers that Vite cannot map', () => {
    expect(
      cssTargetsFromBrowserslist(['kaios 3.0-3.1', 'samsung 31', 'chrome 120']),
    ).toEqual(['chrome120']);
  });

  it('throws when no supported browser remains', () => {
    expect(() => cssTargetsFromBrowserslist(['samsung 31'])).toThrow(
      /no supported browser/,
    );
  });

  it('gives targets that keep animation-timeline out of the shorthand', () => {
    const list = browserslist(undefined, {
      env: 'production',
      path: process.cwd(),
    });
    // Convert like Vite's convertTargets(): `chrome112` -> { chrome: 112 << 16 },
    // `ios16.4` -> { ios_saf: 16 << 16 | 4 << 8 }.
    const targets: Record<string, number> = {};
    for (const target of cssTargetsFromBrowserslist(list)) {
      const match = /^([a-z]+)(\d+)(?:\.(\d+))?$/.exec(target);
      expect(match).not.toBeNull();
      const [, name = '', major = '0', minor = '0'] = match ?? [];
      targets[name === 'ios' ? 'ios_saf' : name] =
        (Number(major) << 16) | (Number(minor) << 8);
    }

    const css =
      '.a{animation:x linear both;animation-timeline:scroll(root);animation-range:0px 10px}';
    const minified = (withTargets: boolean) =>
      transform({
        code: Buffer.from(css),
        filename: 'a.css',
        minify: true,
        ...(withTargets ? { targets } : {}),
      }).code.toString();

    // Without targets (what Vite does for Astro's `esnext`), the timeline
    // moves into the shorthand, which browsers reject.
    expect(minified(false)).toContain('scroll(root);');
    expect(minified(false)).not.toContain('animation-timeline');
    expect(minified(true)).toContain('animation-timeline:scroll(root)');
  });
});
