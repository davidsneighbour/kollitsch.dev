# Build Cache

The normal production build is cache-preserving:

```bash
npm run build
```

It runs the image-index prebuild, `astro check`, `astro build`, removes the generated `dist/test/` route output, and builds the Pagefind search index. During `astro build`, the `dnb-prune-image-assets` integration removes image files in `dist/assets/` that are not referenced by any generated text output, so source originals emitted while creating responsive variants are not uploaded to Cloudflare. It reads the text output once and looks up the image names in a set; only names it does not find that way go through a full substring search, so the step takes well under a second. It does not delete `.astro`, `node_modules/.astro`, `.cache/image-index`, or `.cache/social-images`. Social/OG image generation is **not** part of the normal build — see "Social/OG images" below.

Use the clean build only when processed image output must be regenerated from source:

```bash
npm run build:clean
```

This first deletes `.astro`, `node_modules/.astro`, `.cache/image-index`, and `.cache/social-images`, then runs the normal build. `.cache/social-images` only holds the fingerprint manifest — deleting it makes the next `build:ogimages` run treat every image as needing a fingerprint recheck (it still won't rewrite files whose current fingerprint matches what gets recomputed).

`npm run build:image-index` writes `src/content/_generated/image-index.json`. The script scans `src/assets/images/` and merges Frontmatter CMS metadata from `.frontmatter/database/mediaDb.json`. Expensive per-image work, including dimension reads and LQIP generation, is cached in `.cache/image-index/cache.json` and reused while the source image size, modified time, format, and requested LQIP width are unchanged.

## Social/OG images

Blog post social/OG images live under `public/images/social/blog/<year>/<slug>.jpg`, plus a single `public/images/social/default.jpg` fallback — all tracked in Git, deterministic filenames, no content hashes. They are **pre-generated**, not built during `astro build` or rendered on demand in `astro dev`; see [OpenGraphImage.astro](../components/layout/head/open-graph-image.md) for how pages resolve them at request time.

Single pages can have their own image under `public/images/social/pages/<page>.jpg`, with a portrait beside the title. `/about/` uses this. The list is in `src/utils/social-image/pages.ts`, and the title comes from the frontmatter of the page. Add an entry there and run `npm run build:ogimages` to give another top-level page its own image. When you stage a portrait, lint-staged checks the standalone pages too.

The design of all images comes from SVG templates. See [Social image templates](social-image-templates.md) to change it.

### Instagram images

Every blog post also has a 1080 × 1350 (4:5) JPEG for Instagram at `public/images/social/blog/<year>/<slug>_insta.jpg`. Its public address is the Open Graph image address with `_insta` before the extension, for example `https://kollitsch.dev/images/social/blog/2026/css-corner-icons_insta.jpg`. It has its own template, `post-instagram.svg`, with larger text that is readable on a phone, and the background is cropped at the centre.

No page links to these images and they are not in the meta tags, because a second `og:image` could make other networks show the portrait image. Astro copies everything in `public/` to `dist/`, so they are published without a link. The commands below, `--check`, orphan pruning, and lint-staged handle them together with the Open Graph images.

The rules for choosing an image for a social media post are in `.agents/instructions/posthaste-images.instructions.md`.

### Commands

Generate/update them with:

```bash
npm run build:ogimages                              # incremental: missing/stale only, prunes orphans
npm run build:ogimages -- --force                    # regenerate everything unconditionally
npm run build:ogimages -- --check                    # validate only, no writes; non-zero exit on problems
npm run build:ogimages -- --file="src/content/blog/2026/example/index.md"  # one or more specific posts
```

`--check` is wired into `npm run check` (via the `check:ogimages` `wireit` task), and `npm run check:ogimages` runs the same check on its own, so a CI run that calls `npm run check` catches missing/stale/orphaned social images. On failure it prints a hint to run `npm run build:ogimages` and commit the result before deploying.

Staleness is tracked in a fingerprint manifest at `.cache/social-images/manifest.json` (not tracked in Git) rather than in the filename, since filenames are deterministic. The fingerprint covers the title, dates, dimensions, format, SVG template and fonts. It also includes the path and content of each local cover or portrait. Replacing a file under the same name makes its images stale. Each run reads a shared file once for its hash. Remote images use their URL only. After a change in the rendering code that alters the images, increase `RENDERER_VERSION` in `src/utils/social-image/template.ts`.

For post edits, lint-staged runs `build-og-images.ts --file=<staged post>`. If you stage an image under `src/assets/images/` or `src/content/blog/`, it runs one incremental scan after image optimisation instead. This includes every post that shares the cover. The hook stages the resulting changes with `git add public/images/social`.

lint-staged runs commands without a shell and splits them with `string-argv`, which removes quotes only when they wrap a whole token. `.lintstagedrc.ts` therefore quotes the complete `"--file=<path>"` token. As a second safeguard, `parseArgs` removes one pair of quotes around a `--file` value, and the script prints a warning for each `--file` path that matches no blog post (path outside `src/content/blog/`, invalid frontmatter, or wrong quoting).

## Search index

The Pagefind search index lives in `dist/pagefind/` and is not tracked in Git. `npm run build` builds it after it removes `dist/test/` and `dist/prototypes/`, so those pages never reach search results.

```bash
npm run build:pagefind              # index dist, or reuse the cache when no HTML changed
npm run build:pagefind -- --force   # ignore the cache and index again
npm run build:pagefind -- --site=dir # index another build directory
```

The cache in `.cache/pagefind/` is keyed by a hash of every HTML file in the build, so a deleted `dist/pagefind/` comes back in well under a second when the pages are unchanged. Run `npm run build:pagefind` after a bare `astro build` or after deleting `dist/pagefind/`; the dev server serves `/pagefind/` from `dist`, so search in `npm run dev` needs it too.

## Clearing caches

These scripts delete local caches only. None of them touches tracked files.

| Script | Deletes | Use it when |
| --- | --- | --- |
| `npm run clean:dev-cache` | `.astro`, `node_modules/.astro`, `node_modules/.vite` | the dev server shows stale state after many edits or restarts. Restart `npm run dev` afterwards. The next start pre-bundles dependencies again, which takes a few seconds more. |
| `npm run clean:astro` | `.astro`, `dist`, `node_modules/.astro` | you want to remove the build output too. This also deletes the search index; after the next `astro build`, run `npm run build:pagefind`. |
| `npm run clean:build-caches` | `.astro`, `node_modules/.astro`, `.cache/image-index`, `.cache/social-images` | processed images must be built again from source (`build:clean` runs it first). |
| `npm run clean:og` | `.cache/social-images` | the social-image fingerprint manifest must be built again. |

`node_modules/.vite` is the Vite dependency pre-bundling cache. It is separate from the Astro caches, so only `clean:dev-cache` removes it without a full reinstall.
