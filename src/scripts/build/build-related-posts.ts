#!/usr/bin/env node
/**
 * Finds related posts with a small local embedding model and writes them to
 * src/data/related-posts.json, which is tracked in Git.
 *
 * The file holds a fingerprint of all inputs and settings. When it still
 * matches, the script stops before it loads the model.
 *
 * See documentation/development/related-posts.md.
 *
 * Usage:
 *   node src/scripts/build/build-related-posts.ts
 *     → update the file when a published post or a setting changed
 *   node src/scripts/build/build-related-posts.ts --force
 *     → always calculate again
 *   node src/scripts/build/build-related-posts.ts --check
 *     → validate only; exits non-zero when the file is missing or outdated
 *   Options: --out=<file> --limit=<number> --min-score=<0..1>
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs as parseNodeArgs } from 'node:util';
import fg from 'fast-glob';
import matter from 'gray-matter';
import { blogSchema, deriveContentFormat } from '../../content/blog-schema.ts';
import { stripHtmlTags } from '../../utils/content.pure.ts';
import {
  buildRelatedInput,
  type EmbeddedPost,
  getPostSeries,
  rankRelatedPosts,
} from '../../utils/related-posts.pure.ts';

const CONTENT_ROOT = path.resolve(process.cwd(), 'src/content/blog');
const MODEL_CACHE = path.resolve(process.cwd(), '.cache/transformers');

/** The revision is pinned, so the same input always gives the same result. */
const MODEL = {
  dtype: 'q8',
  id: 'Xenova/gte-small',
  pooling: 'mean',
  revision: '5927d1727bb12db490052a1b33265ad78058de08',
} as const;

/** Increase after a change in the ranking that alters the result. */
const RANKING_VERSION = 1;

export interface CliOptions {
  readonly check: boolean;
  readonly force: boolean;
  readonly limit: number;
  readonly minScore: number;
  readonly out: string;
}

export interface RelatedInput {
  readonly id: string;
  readonly input: string;
  readonly series?: string | undefined;
}

interface RelatedFile {
  readonly fingerprint: string;
  readonly posts: Record<string, string[]>;
}

export function parseArgs(argv: readonly string[]): CliOptions {
  const { values } = parseNodeArgs({
    args: [...argv],
    options: {
      check: { default: false, type: 'boolean' },
      force: { default: false, type: 'boolean' },
      limit: { default: '3', type: 'string' },
      'min-score': { default: '0.83', type: 'string' },
      out: { default: 'src/data/related-posts.json', type: 'string' },
    },
    strict: true,
  });

  const limit = Number(values.limit);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('--limit must be a whole number of 1 or more.');
  }
  const minScore = Number(values['min-score']);
  if (!(minScore >= 0 && minScore <= 1)) {
    throw new Error('--min-score must be a number from 0 to 1.');
  }
  return {
    check: values.check,
    force: values.force,
    limit,
    minScore,
    out: path.resolve(process.cwd(), values.out),
  };
}

/** Changes when a published post, the model, or a setting changes. */
export function computeRelatedFingerprint(
  posts: readonly RelatedInput[],
  options: Pick<CliOptions, 'limit' | 'minScore'>,
): string {
  const entries = posts
    .map(({ id, input, series }) => [id, input, series ?? ''])
    .sort(([a = ''], [b = '']) => (a < b ? -1 : 1));
  return createHash('sha256')
    .update(
      JSON.stringify([
        RANKING_VERSION,
        MODEL.id,
        MODEL.revision,
        MODEL.dtype,
        MODEL.pooling,
        options.limit,
        options.minScore,
        entries,
      ]),
    )
    .digest('hex');
}

async function loadPublishedPosts(): Promise<RelatedInput[]> {
  const files = await fg('**/*.{md,mdx}', { cwd: CONTENT_ROOT });
  const posts: RelatedInput[] = [];
  for (const file of files.sort()) {
    const { content, data } = matter(
      fs.readFileSync(path.join(CONTENT_ROOT, file), 'utf8'),
    );
    const result = blogSchema.safeParse({
      ...data,
      contentFormat: deriveContentFormat(file),
    });
    if (!result.success) {
      const fields = result.error.issues
        .map((issue) => issue.path.join('.') || '(root)')
        .join(', ');
      throw new Error(`${file}: invalid frontmatter (${fields}).`);
    }
    if (result.data.draft) continue;

    const tags = result.data.tags ?? [];
    posts.push({
      id: file.replace(/\.mdx?$/i, '').replace(/\/index$/, ''),
      input: buildRelatedInput({
        body: content,
        description: result.data.description,
        tags,
        // The schema renders the title to HTML; the model gets plain text.
        title: stripHtmlTags(String(data['title'])),
      }),
      series: getPostSeries(tags),
    });
  }
  return posts;
}

function readFingerprint(file: string): string | undefined {
  if (!fs.existsSync(file)) return undefined;
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as RelatedFile;
  return data.fingerprint;
}

async function embedPosts(
  posts: readonly RelatedInput[],
): Promise<EmbeddedPost[]> {
  // Loaded here, so that --check and unchanged runs do not need the package.
  const { env, pipeline } = await import('@huggingface/transformers');
  env.cacheDir = MODEL_CACHE;
  const extract = await pipeline('feature-extraction', MODEL.id, {
    dtype: MODEL.dtype,
    revision: MODEL.revision,
  });

  const embedded: EmbeddedPost[] = [];
  for (const { id, input, series } of posts) {
    const output = await extract(input, {
      normalize: true,
      pooling: MODEL.pooling,
    });
    embedded.push({
      id,
      series,
      vector: Float32Array.from(output.data as Float32Array),
    });
  }
  await extract.dispose();
  return embedded;
}

function writeFileAtomic(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(temporary, content);
  fs.renameSync(temporary, file);
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const posts = await loadPublishedPosts();
  const fingerprint = computeRelatedFingerprint(posts, options);
  const isCurrent = readFingerprint(options.out) === fingerprint;
  const name = path.relative(process.cwd(), options.out);

  if (options.check) {
    if (!isCurrent) {
      throw new Error(
        `${name} is missing or outdated. Run \`npm run build:related\` and commit the result.`,
      );
    }
    console.log(`✔ ${name} is up to date (${posts.length} posts).`);
    return;
  }

  if (isCurrent && !options.force) {
    console.log(`✔ ${name} is up to date (${posts.length} posts).`);
    return;
  }

  const related = rankRelatedPosts(await embedPosts(posts), options);
  const file: RelatedFile = { fingerprint, posts: related };
  writeFileAtomic(options.out, `${JSON.stringify(file, null, 2)}\n`);
  console.log(
    `✔ Wrote ${name}: ${Object.keys(related).length} of ${posts.length} posts have related posts.`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(`✖ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  });
}
