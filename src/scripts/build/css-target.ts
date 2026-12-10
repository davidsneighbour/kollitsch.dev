/**
 * Browser targets for Vite's CSS minifier.
 *
 * Astro sets Vite's `build.target` to `esnext`, and Vite uses it as
 * `build.cssTarget` too. With `esnext`, Vite calls Lightning CSS without
 * browser targets. Lightning CSS then folds `animation-timeline` into the
 * `animation` shorthand (for example `animation: linear both x scroll(root)`),
 * which browsers reject, so every scroll-driven animation is dropped from the
 * production CSS. With real targets it keeps the longhand.
 *
 * This converts a browserslist result (the `production` list in
 * `package.json`) into the esbuild-style target names that Vite's
 * `build.cssTarget` accepts, so the browser list stays in one place.
 */

/** browserslist name -> esbuild/Vite target name. Others are skipped. */
const BROWSER_NAMES: Readonly<Record<string, string>> = {
  and_chr: 'chrome',
  and_ff: 'firefox',
  chrome: 'chrome',
  edge: 'edge',
  firefox: 'firefox',
  ios_saf: 'ios',
  safari: 'safari',
};

/**
 * Turn browserslist entries such as `chrome 112` or `ios_saf 16.6-16.7` into
 * the lowest version per browser, as esbuild-style targets (`chrome112`,
 * `ios16.6`). Browsers that Vite cannot map (for example `kaios`, `samsung`)
 * are skipped. Throws when nothing usable remains, so a broken list fails
 * the build instead of silently minifying without targets.
 */
export function cssTargetsFromBrowserslist(entries: readonly string[]): string[] {
  const lowest = new Map<string, number[]>();

  for (const entry of entries) {
    const [name, range] = entry.trim().split(/\s+/);
    const browser = name ? BROWSER_NAMES[name] : undefined;
    if (!browser || !range) continue;

    const version = (range.split('-')[0] ?? '').split('.').map(Number);
    const major = version[0];
    const minor = version[1] ?? 0;
    if (major === undefined || !Number.isFinite(major) || !Number.isFinite(minor)) {
      continue;
    }

    const current = lowest.get(browser);
    if (
      !current ||
      major < (current[0] ?? 0) ||
      (major === current[0] && minor < (current[1] ?? 0))
    ) {
      lowest.set(browser, [major, minor]);
    }
  }

  if (lowest.size === 0) {
    throw new Error(
      'cssTargetsFromBrowserslist: no supported browser in the browserslist result',
    );
  }

  return [...lowest.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([browser, [major, minor]]) =>
      minor ? `${browser}${major}.${minor}` : `${browser}${major}`,
    );
}
