---
title: CSS minification targets
tags: []
created: 2026-12-11T00:00:00+07:00
updated: 2026-12-11T00:00:00+07:00
---

Production CSS is minified by Vite with Lightning CSS. The minifier gets its browser targets from Vite's `build.cssTarget`. `astro.config.ts` sets that option from the `production` browserslist in `package.json`, through `cssTargetsFromBrowserslist()` in [`src/scripts/build/css-target.ts`](../../src/scripts/build/css-target.ts).

## Why the setting exists

Astro builds with `build.target: "esnext"`, and Vite uses the build target as the CSS target. With `esnext`, Vite passes no targets to Lightning CSS. Lightning CSS then merges `animation-timeline` into the `animation` shorthand, for example `animation: linear both navbar-brand-morph scroll(root)`. Browsers reject that declaration, so every scroll-driven animation (the site title exit fade and the wordmark hand-over) was missing on the live site, while the dev server, which does not minify, showed them. With the browser targets, Lightning CSS keeps `animation-timeline` as its own declaration.

The targets also make Lightning CSS add the prefixes and fallbacks that the supported browsers need, for example `-webkit-backdrop-filter` for Safari before version 18.

## Conversion

`cssTargetsFromBrowserslist()` takes the browserslist result and keeps the lowest version per browser in the esbuild form that Vite accepts (`chrome112`, `edge112`, `firefox121`, `ios16`, `safari16.4`). Android Chrome and Firefox count as Chrome and Firefox. Browsers that Vite cannot map, such as KaiOS and Samsung Internet, are skipped. If no supported browser remains, the function throws, so the build fails instead of minifying without targets.

## Checking a change

The dev server does not minify CSS, so it cannot show minifier problems. To check new CSS syntax, build into a folder inside the repository and inspect or serve it:

```bash
npx astro build --outDir scratch/css-check
grep -rhoE 'animation:[^;}]*(scroll|view)\(' scratch/css-check --include=*.css
rm -rf scratch/css-check
```

The `grep` must find nothing. An output folder outside the repository fails with `EXDEV`, because Astro moves files from `.astro/` into it.

Tests: [`src/scripts/build/css-target.test.ts`](../../src/scripts/build/css-target.test.ts).
