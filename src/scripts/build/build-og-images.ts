#!/usr/bin/env node
/**
 * Pre-generate social/OG images and Instagram images for blog posts, for the pages in
 * src/utils/social-image/pages.ts, and for the site default.
 *
 * Runs outside Astro/Vite (plain Node), so it reads blog frontmatter
 * directly via gray-matter + the Node-safe `blogSchema` (see
 * src/content/blog-schema.ts and src/scripts/linting/lint-frontmatter.ts
 * for the same pattern), rather than via `astro:content`.
 *
 * See scratch/og-image-generation.plan.md for the full design.
 *
 * Usage:
 *   node src/scripts/build/build-og-images.ts
 *     → incremental: generate missing/stale images, prune orphans, ensure default.jpg
 *   node src/scripts/build/build-og-images.ts --force
 *     → regenerate every image (including default.jpg) unconditionally
 *   node src/scripts/build/build-og-images.ts --check
 *     → validate only (missing/stale/orphans); writes nothing; exits non-zero on problems
 *   node src/scripts/build/build-og-images.ts --file="src/content/blog/2026/foo/index.md" [--file=...]
 *     → only (re)generate the given posts' images; still prunes orphans and ensures default.jpg exists
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';
import matter from 'gray-matter';
import { blogSchema, deriveContentFormat } from '../../content/blog-schema.ts';
import { stripHtmlTags } from '../../utils/content.pure.ts';
import {
  backgroundImageCandidates,
  type PostImageIdentity,
  resolveCoverImageKey,
} from '../../utils/social-image/cover-image.ts';
import { formatDisplayDate } from '../../utils/social-image/format-date.ts';
import { computeFingerprint, createImageHasher } from '../../utils/social-image/fingerprint.ts';
import {
  renderSocialImage,
  toBackgroundImageSrc,
  toPortraitSrc,
} from '../../utils/social-image/generate.ts';
import {
  type Manifest,
  readManifest,
  writeManifest,
} from '../../utils/social-image/manifest.ts';
import {
  type SocialImagePage,
  socialImagePages,
} from '../../utils/social-image/pages.ts';
import {
  getBlogInstagramImageFsPath,
  getBlogSocialImageFsPath,
  getDefaultSocialImageFsPath,
  getPageSocialImageFsPath,
  INSTAGRAM_IMAGE_HEIGHT,
  INSTAGRAM_IMAGE_WIDTH,
  SOCIAL_IMAGE_HEIGHT,
  SOCIAL_IMAGE_WIDTH,
} from '../../utils/social-image/paths.ts';
import {
  siteAuthorName,
  siteDefaultImageKey,
  siteOgImageKey,
  siteTitle,
} from '../../utils/social-image/site-info.ts';
import {
  getTemplateVersion,
  type TemplateName,
  type TemplateTexts,
} from '../../utils/social-image/template.ts';

const CONTENT_ROOT = path.resolve(process.cwd(), 'src/content/blog');
const OG_FORMAT = 'jpeg' as const;
const CONCURRENT_POSTS = 4;

// ---------- CLI args ----------

interface CliOptions {
  force: boolean;
  check: boolean;
  files: string[] | null; // null = full scan
}

/**
 * Remove one pair of matching surrounding quotes. Callers that run without
 * a shell (lint-staged splits commands with `string-argv`) can leave quotes
 * inside a `--file="<path>"` token; see #2108.
 */
export function stripSurroundingQuotes(value: string): string {
  const match = /^(["'])(.*)\1$/s.exec(value);
  return match ? (match[2] ?? '') : value;
}

export function parseArgs(argv: string[]): CliOptions {
  const force = argv.includes('--force');
  const check = argv.includes('--check');
  const files = argv
    .filter((a) => a.startsWith('--file='))
    .map((a) => stripSurroundingQuotes(a.slice('--file='.length)))
    .map((file) => path.resolve(process.cwd(), file));
  return { check, files: files.length > 0 ? files : null, force };
}

/**
 * `--file` paths that match no loaded post. A path can fail to match when it
 * is outside the blog collection, when its frontmatter is invalid, or when
 * quoting went wrong. Report these so a mismatch cannot go unnoticed.
 */
export function findUnmatchedFiles(
  requested: readonly string[],
  postFiles: readonly string[],
): string[] {
  const known = new Set(postFiles);
  return requested.filter((file) => !known.has(file));
}

// ---------- Frontmatter parsing (Vite-independent) ----------

interface ParsedPost {
  id: string; // '2026/example-post'
  file: string; // absolute fs path
  title: string; // plain text, without the head postfix
  date: Date | undefined;
  lastModified: Date | undefined;
  draft: boolean;
  cover: PostImageIdentity['cover'];
}

export function idFromFile(file: string): string {
  const rel = path.relative(CONTENT_ROOT, file).replace(/\\/g, '/');
  return rel.replace(/\.(md|mdx)$/i, '').replace(/\/index$/, '');
}

/**
 * Plain-text title rendered on a post's social image. Uses the same
 * preference as resolvePostTitle() in src/utils/content.ts (linktitle, then
 * title, then the fallback; HTML tags stripped). The schema's `title` field
 * is markdown-rendered to HTML for page display, so the raw (pre-transform)
 * frontmatter value is used here instead.
 *
 * The `head.postfix` from src/data/setup.json is deliberately not appended:
 * the image already shows the site wordmark, so the postfix would repeat
 * the site name. See #2255.
 */
export function resolveImageTitle(
  data: Readonly<Record<string, unknown>>,
  fallback: string,
): string {
  const linktitle = data['linktitle'];
  const title = data['title'];
  const rawTitle =
    (typeof linktitle === 'string' && linktitle.trim()) ||
    (typeof title === 'string' && title.trim()) ||
    fallback;
  return stripHtmlTags(rawTitle);
}

function parsePostFile(file: string): ParsedPost | undefined {
  const raw = fs.readFileSync(file, 'utf8');
  const { data } = matter(raw);

  const result = blogSchema.safeParse({
    ...data,
    contentFormat: deriveContentFormat(file),
  });

  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => issue.path.join('.') || '(root)')
      .join(', ');
    console.error(`✖ ${file}: invalid frontmatter, skipping (${fields})`);
    return undefined;
  }

  const title = resolveImageTitle(data, siteTitle);

  return {
    cover: result.data.cover,
    date: result.data.date,
    draft: result.data.draft ?? false,
    file,
    id: idFromFile(file),
    lastModified: result.data.lastModified,
    title,
  };
}

async function loadAllPosts(): Promise<ParsedPost[]> {
  const files = await fg('**/*.{md,mdx}', {
    absolute: true,
    cwd: CONTENT_ROOT,
  });
  const posts: ParsedPost[] = [];
  for (const file of files) {
    const post = parsePostFile(file);
    if (post) posts.push(post);
  }
  return posts;
}

// ---------- Image resolution (fs-backed, no Vite) ----------

function existsFs(key: string): boolean {
  if (/^https?:\/\//i.test(key)) return true;
  const rel = key.replace(/^\/+/, '');
  return fs.existsSync(path.resolve(process.cwd(), rel));
}

// ---------- Pure decision logic (unit-tested directly) ----------

/**
 * Whether a post's image needs (re)generation: forced, missing on disk, or
 * its stored fingerprint no longer matches the freshly computed one.
 */
export function isImageStale(
  force: boolean,
  fileExists: boolean,
  storedFingerprint: string | undefined,
  currentFingerprint: string,
): boolean {
  return force || !fileExists || storedFingerprint !== currentFingerprint;
}

/**
 * Whether default.jpg should be (re)generated. In `--file` mode (lint-staged,
 * one post at a time) an unrelated post commit must not force-rewrite the
 * shared default image just because its fingerprint drifted — only its
 * absence triggers generation there. Full/`--force` runs regenerate on any
 * staleness.
 */
export function shouldGenerateDefault(
  opts: Pick<CliOptions, 'files' | 'force'>,
  fileExists: boolean,
  fingerprintStale: boolean,
): boolean {
  if (opts.force) return true;
  if (opts.files) return !fileExists;
  return !fileExists || fingerprintStale;
}

/** Social-image files with no corresponding blog post left. Pure set diff. */
export function computeOrphans(
  validPaths: ReadonlySet<string>,
  existingFiles: readonly string[],
): string[] {
  return existingFiles.filter((f) => !validPaths.has(f));
}

// ---------- Generation ----------

interface PostImageVariant {
  getFsPath: (id: string) => string | undefined;
  width: number;
  height: number;
  template: TemplateName;
}

/**
 * Images generated for every post. The Instagram image is published but not
 * linked in the page metadata; posting tools derive its URL.
 */
const POST_IMAGE_VARIANTS: readonly PostImageVariant[] = [
  {
    getFsPath: getBlogSocialImageFsPath,
    height: SOCIAL_IMAGE_HEIGHT,
    template: 'post',
    width: SOCIAL_IMAGE_WIDTH,
  },
  {
    getFsPath: getBlogInstagramImageFsPath,
    height: INSTAGRAM_IMAGE_HEIGHT,
    template: 'post-instagram',
    width: INSTAGRAM_IMAGE_WIDTH,
  },
];

/** Repo-relative paths of all images that belong to a post. */
export function postImagePaths(id: string): string[] {
  return POST_IMAGE_VARIANTS.map((variant) => variant.getFsPath(id)).filter(
    (fsPath): fsPath is string => Boolean(fsPath),
  );
}

/** All placeholders that a template can use. */
function templateTexts(values: {
  title: string;
  byline?: string;
  date?: string;
}): TemplateTexts {
  return {
    author: siteAuthorName,
    byline: '',
    date: '',
    'site-title': siteTitle,
    ...values,
  };
}

type PostStatus = 'generated' | 'ok' | 'missing' | 'stale';

interface ProcessResult {
  fsPath: string;
  status: PostStatus;
}

/**
 * Cheap (fs.existsSync-only, no Sharp) candidate selection — used for every
 * post on every run, including `--check`, to compute the fingerprint. The
 * chosen key only gets decoded/resized (via `resolveBackgroundPixels`) when
 * a render is actually about to happen. Checks hash the file without decoding it.
 */
function resolveBackgroundKey(
  cover: PostImageIdentity['cover'],
  id: string,
): string {
  const resolvedArticleImageKey = resolveCoverImageKey(
    { collection: 'blog', cover, id },
    existsFs,
    siteDefaultImageKey,
    siteOgImageKey,
  );
  const candidates = backgroundImageCandidates(
    resolvedArticleImageKey,
    siteDefaultImageKey,
    siteOgImageKey,
  );
  return candidates.find((candidate) => existsFs(candidate)) ?? 'none';
}

/** Decode/resize the already-chosen background key. Only call when rendering. */
async function resolveBackgroundPixels(
  backgroundImageKey: string,
  width: number,
  height: number,
): Promise<string> {
  if (backgroundImageKey === 'none') return '';
  const src = await toBackgroundImageSrc(backgroundImageKey, width, height);
  return src ?? '';
}

function writeImageAtomic(absPath: string, buffer: Buffer): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  const tmp = `${absPath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, absPath);
}

async function processPostImage(
  post: ParsedPost,
  variant: PostImageVariant,
  manifest: Manifest,
  opts: CliOptions,
  hashImage: ReturnType<typeof createImageHasher>,
): Promise<ProcessResult | undefined> {
  const { height, template, width } = variant;
  const fsPath = variant.getFsPath(post.id);
  if (!fsPath) return undefined; // id doesn't match '<year>/<slug>'; shouldn't happen for blog

  const absPath = path.resolve(process.cwd(), fsPath);
  const backgroundImageKey = resolveBackgroundKey(post.cover, post.id);
  const postDateDisplay = formatDisplayDate(post.lastModified ?? post.date);

  const fingerprint = computeFingerprint({
    author: siteAuthorName,
    backgroundImage: backgroundImageKey,
    backgroundImageHash: hashImage(backgroundImageKey),
    date: post.date?.toISOString(),
    format: OG_FORMAT,
    height,
    modifiedDate: post.lastModified?.toISOString(),
    siteTitle,
    templateVersion: getTemplateVersion(template),
    title: post.title,
    width,
  });

  const fileExists = fs.existsSync(absPath);
  const existingEntry = manifest[fsPath];
  const stale = isImageStale(
    opts.force,
    fileExists,
    existingEntry?.fingerprint,
    fingerprint,
  );

  if (opts.check) {
    if (!fileExists) return { fsPath, status: 'missing' };
    if (stale) return { fsPath, status: 'stale' };
    return { fsPath, status: 'ok' };
  }

  if (!stale) return { fsPath, status: 'ok' };

  const backgroundSrc = await resolveBackgroundPixels(
    backgroundImageKey,
    width,
    height,
  );
  const rendered = await renderSocialImage({
    format: OG_FORMAT,
    height,
    images: { cover: backgroundSrc },
    template,
    texts: templateTexts({ date: postDateDisplay, title: post.title }),
    width,
  });
  writeImageAtomic(absPath, rendered.buffer);
  manifest[fsPath] = { fingerprint, generatedAt: new Date().toISOString() };
  return { fsPath, status: 'generated' };
}

async function processDefaultImage(
  manifest: Manifest,
  opts: CliOptions,
): Promise<ProcessResult> {
  const fsPath = getDefaultSocialImageFsPath();
  const absPath = path.resolve(process.cwd(), fsPath);
  const fileExists = fs.existsSync(absPath);

  const fingerprint = computeFingerprint({
    author: siteAuthorName,
    backgroundImage: 'none',
    format: OG_FORMAT,
    height: SOCIAL_IMAGE_HEIGHT,
    siteTitle,
    templateVersion: getTemplateVersion('default'),
    title: siteTitle,
    width: SOCIAL_IMAGE_WIDTH,
  });
  const existingEntry = manifest[fsPath];
  const fingerprintStale = isImageStale(
    opts.force,
    fileExists,
    existingEntry?.fingerprint,
    fingerprint,
  );

  if (opts.check) {
    if (!fileExists) return { fsPath, status: 'missing' };
    if (fingerprintStale) return { fsPath, status: 'stale' };
    return { fsPath, status: 'ok' };
  }

  if (!shouldGenerateDefault(opts, fileExists, fingerprintStale)) {
    return { fsPath, status: 'ok' };
  }

  const rendered = await renderSocialImage({
    format: OG_FORMAT,
    height: SOCIAL_IMAGE_HEIGHT,
    template: 'default',
    texts: templateTexts({ title: siteTitle }),
    width: SOCIAL_IMAGE_WIDTH,
  });
  writeImageAtomic(absPath, rendered.buffer);
  manifest[fsPath] = { fingerprint, generatedAt: new Date().toISOString() };
  return { fsPath, status: 'generated' };
}

/** Like the default image: `--file` runs only create it when it is missing. */
async function processPageImage(
  { byline, file, page, portrait }: SocialImagePage,
  manifest: Manifest,
  opts: CliOptions,
  hashImage: ReturnType<typeof createImageHasher>,
): Promise<ProcessResult> {
  const fsPath = getPageSocialImageFsPath(page);
  if (!fsPath) throw new Error(`Invalid page for a social image: ${page}`);
  const absPath = path.resolve(process.cwd(), fsPath);
  const fileExists = fs.existsSync(absPath);
  const { data } = matter(fs.readFileSync(path.resolve(process.cwd(), file), 'utf8'));
  const title = resolveImageTitle(data, siteTitle);

  const fingerprint = computeFingerprint({
    author: siteAuthorName,
    backgroundImage: 'none',
    byline,
    format: OG_FORMAT,
    height: SOCIAL_IMAGE_HEIGHT,
    portrait,
    portraitHash: hashImage(portrait),
    siteTitle,
    templateVersion: getTemplateVersion('portrait'),
    title,
    width: SOCIAL_IMAGE_WIDTH,
  });
  const stale = isImageStale(
    opts.force,
    fileExists,
    manifest[fsPath]?.fingerprint,
    fingerprint,
  );

  if (opts.check) {
    if (!fileExists) return { fsPath, status: 'missing' };
    return { fsPath, status: stale ? 'stale' : 'ok' };
  }
  if (!shouldGenerateDefault(opts, fileExists, stale)) {
    return { fsPath, status: 'ok' };
  }

  const rendered = await renderSocialImage({
    format: OG_FORMAT,
    height: SOCIAL_IMAGE_HEIGHT,
    images: { portrait: await toPortraitSrc(portrait) },
    template: 'portrait',
    texts: templateTexts({ byline, title }),
    width: SOCIAL_IMAGE_WIDTH,
  });
  writeImageAtomic(absPath, rendered.buffer);
  manifest[fsPath] = { fingerprint, generatedAt: new Date().toISOString() };
  return { fsPath, status: 'generated' };
}

// ---------- Orphan pruning ----------

function pruneOrphans(
  allPosts: ParsedPost[],
  manifest: Manifest,
  opts: CliOptions,
): string[] {
  const validPaths = new Set(allPosts.flatMap((p) => postImagePaths(p.id)));

  const existingFiles = fg.sync('public/images/social/blog/**/*.jpg', {
    cwd: process.cwd(),
  });
  const orphans = computeOrphans(validPaths, existingFiles);

  if (!opts.check) {
    for (const orphan of orphans) {
      fs.rmSync(path.resolve(process.cwd(), orphan));
      delete manifest[orphan];
    }
  }

  return orphans;
}

// ---------- Main ----------

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  const manifest = readManifest();
  const hashImage = createImageHasher();

  // Drafts are generated and tracked too — a draft is a normal, previewable
  // state on the way to publishing, not a reason to withhold its social
  // image (see scratch/og-image-generation.plan.md "Draft posts").
  const allPosts = await loadAllPosts();

  // --check always audits the whole repo; --file only narrows generation.
  const targetPosts =
    !opts.check && opts.files
      ? allPosts.filter((p) => opts.files!.includes(p.file))
      : allPosts;

  if (!opts.check && opts.files) {
    const unmatched = findUnmatchedFiles(
      opts.files,
      allPosts.map((p) => p.file),
    );
    for (const file of unmatched) {
      console.warn(`⚠ --file matches no blog post, skipped: ${file}`);
    }
  }

  const results: ProcessResult[] = [];
  const queue = targetPosts.values();
  const processQueue = async (): Promise<void> => {
    for (const post of queue) {
      for (const variant of POST_IMAGE_VARIANTS) {
        const result = await processPostImage(post, variant, manifest, opts, hashImage);
        if (result) results.push(result);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENT_POSTS }, processQueue));

  const defaultResult = await processDefaultImage(manifest, opts);
  results.push(defaultResult);
  for (const page of socialImagePages) {
    results.push(await processPageImage(page, manifest, opts, hashImage));
  }

  const orphans = pruneOrphans(allPosts, manifest, opts);

  if (!opts.check) {
    writeManifest(manifest);
  }

  const generated = results.filter((r) => r.status === 'generated');
  const missing = results.filter((r) => r.status === 'missing');
  const stale = results.filter((r) => r.status === 'stale');

  if (opts.check) {
    for (const r of missing) console.error(`✖ missing: ${r.fsPath}`);
    for (const r of stale) console.error(`✖ stale: ${r.fsPath}`);
    for (const o of orphans) console.error(`✖ orphaned: ${o}`);

    const problems = missing.length + stale.length + orphans.length;
    if (problems > 0) {
      console.error(`\n✖ ${problems} social-image issue(s) found.`);
      console.error(
        'Run `npm run build:ogimages` and commit the result before deploying. Drafts are checked too.',
      );
      process.exit(1);
    }
    console.log(`✔ All ${results.length} social images are present and current.`);
    return;
  }

  console.log(
    `✔ ${generated.length} generated, ${results.length - generated.length} unchanged, ${orphans.length} orphan(s) pruned.`,
  );
}

function isMainModule(): boolean {
  return process.argv[1] === fileURLToPath(import.meta.url);
}

if (isMainModule()) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
