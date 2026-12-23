import { execFile } from "node:child_process";
import { existsSync } from 'node:fs';
import { readdir, readFile, rm, stat } from 'node:fs/promises';
import { promisify } from "node:util";
import type { AstroIntegration } from "astro";
import path, { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';
import { generateHeaders } from './build-headers.ts';
import { collectFrontmatterHeaderRules } from './collect-frontmatter-headers.ts';

const execFileAsync = promisify(execFile);

const prunableImageExtensions = new Set([
    '.avif',
    '.gif',
    '.jpeg',
    '.jpg',
    '.png',
    '.webp',
]);

const searchableOutputExtensions = new Set([
    '.css',
    '.html',
    '.js',
    '.json',
    '.map',
    '.mjs',
    '.svg',
    '.txt',
    '.webmanifest',
    '.xml',
]);

async function listFiles(root: string): Promise<string[]> {
    const entries = await readdir(root, { withFileTypes: true });
    const files = await Promise.all(entries.map(async (entry) => {
        const fullPath = path.join(root, entry.name);
        if (entry.isDirectory()) return listFiles(fullPath);
        if (entry.isFile()) return [fullPath];
        return [];
    }));
    return files.flat();
}

const filenameCharacter = /[A-Za-z0-9._-]/;
const imageExtensionPattern = /\.(?:avif|gif|jpe?g|png|webp)/gi;

/**
 * Collects every image-like filename that appears in `text`, in one pass.
 *
 * For each image extension it finds, it walks back over filename characters
 * (`A-Z`, `a-z`, `0-9`, `.`, `_`, `-`) to the start of the name. Astro's
 * hashed asset names use only these characters.
 *
 * @param text - The build output text to scan.
 * @returns The set of filenames that the text contains.
 */
export function collectImageFilenames(text: string): Set<string> {
    const names = new Set<string>();
    for (const match of text.matchAll(imageExtensionPattern)) {
        const end = match.index + match[0].length;
        let start = match.index;
        while (start > 0 && filenameCharacter.test(text.charAt(start - 1))) start -= 1;
        names.add(text.slice(start, end));
    }
    return names;
}

/**
 * Returns the filenames that `text` does not contain as a substring.
 *
 * A fast set lookup finds the filenames that the text uses as whole names.
 * Only the rest go through the slow `String.includes()` check, so the result
 * is the same as checking every filename with `includes()`.
 *
 * @param filenames - The filenames to look for.
 * @param text - The build output text to search.
 * @returns The filenames that do not occur in the text.
 */
export function findUnreferencedFilenames(filenames: readonly string[], text: string): Set<string> {
    const referenced = collectImageFilenames(text);
    const unreferenced = new Set<string>();
    for (const filename of filenames) {
        if (referenced.has(filename) || text.includes(filename)) continue;
        unreferenced.add(filename);
    }
    return unreferenced;
}

async function pruneUnreferencedImageAssets(outDir: string): Promise<{ count: number; bytes: number }> {
    const assetsDir = path.join(outDir, 'assets');

    try {
        await stat(assetsDir);
    } catch {
        return { bytes: 0, count: 0 };
    }

    const files = await listFiles(outDir);
    const imageAssets = files.filter((file) => {
        return path.dirname(file) === assetsDir && prunableImageExtensions.has(extname(file).toLowerCase());
    });
    const imageAssetSet = new Set(imageAssets);
    const searchableFiles = files.filter((file) => {
        return !imageAssetSet.has(file) && searchableOutputExtensions.has(extname(file).toLowerCase());
    });

    const outputText = (
        await Promise.all(searchableFiles.map((file) => readFile(file, 'utf8').catch(() => '')))
    ).join('\n');

    const unreferenced = findUnreferencedFilenames(
        imageAssets.map((imageAsset) => path.basename(imageAsset)),
        outputText,
    );

    let count = 0;
    let bytes = 0;

    for (const imageAsset of imageAssets) {
        if (!unreferenced.has(path.basename(imageAsset))) continue;

        const fileStat = await stat(imageAsset);
        await rm(imageAsset);
        count += 1;
        bytes += fileStat.size;
    }

    return { bytes, count };
}

/**
 * Astro build hook that generates followers RSS feeds before the actual Astro 
 * production build starts.
 *
 * @returns {AstroIntegration} Astro integration definition.
 */
function generateFeedsIntegration(): AstroIntegration {
    return {
        name: "dnb-followerfeeds",
        hooks: {
            "astro:build:start": async ({ logger }) => {
                const feeds: Array<{ label: string; output: string }> = [
                    {
                        label: "dnb-entertainment",
                        output: "./public/dnb-entertainment.rss.xml",
                    },
                    {
                        label: "dnb-webdev",
                        output: "./public/dnb-webdev.rss.xml",
                    },
                ];

                const hasFreshRssConfig = Boolean(
                    process.env['FRESHRSS_BASE_URL']
                    && process.env['FRESHRSS_USERNAME']
                    && process.env['FRESHRSS_API_PASSWORD'],
                );

                if (!hasFreshRssConfig) {
                    logger.warn("Skipping feed generation: FreshRSS environment variables are not configured.");
                    return;
                }

                try {
                    logger.info("Generating feeds...");

                    for (const feed of feeds) {
                        await execFileAsync("node", [
                            "./src/scripts/build/starred-feed.ts",
                            `--label=${feed.label}`,
                            `--output=${feed.output}`,
                        ]);
                    }

                    logger.info("Feeds generated successfully.");
                } catch (error: unknown) {
                    logger.warn("Feed generation failed; continuing the build with any existing feed files.");
                    logger.debug(error instanceof Error ? error.message : String(error));
                }
            },
        },
    };
}

/**
 * Serves the Pagefind index from the build output in the dev server.
 *
 * The index itself is not built here: `npm run build` runs
 * `npm run build:pagefind` (`build-pagefind.ts`) after the prune steps, so
 * pages removed from `dist` never appear in search results. Run
 * `npm run build:pagefind` to restore a deleted index.
 *
 * @returns {AstroIntegration} Astro integration definition.
 */
function pagefindIntegration(): AstroIntegration {
    let clientDir: string | undefined;
    return {
        hooks: {
            'astro:config:setup': ({ config, logger }) => {
                if (config.output === 'server') {
                    logger.warn(
                        'Output type `server` does not produce static *.html pages in its output and thus will not work with astro-pagefind integration.',
                    );
                }
                if (config.adapter) {
                    clientDir = fileURLToPath(config.build.client);
                }
            },
            'astro:server:setup': ({ server, logger }) => {
                const outDir =
                    clientDir ??
                    path.join(server.config.root, server.config.build.outDir);
                logger.debug(`Serving pagefind from ${outDir}`);
                if (!existsSync(path.join(outDir, 'pagefind', 'pagefind.js'))) {
                    logger.warn(
                        `No Pagefind index in ${outDir}/pagefind, so search will not work. Run \`npm run build:pagefind\` after a build to create it.`,
                    );
                }
                const serve = sirv(outDir, {
                    dev: true,
                    etag: true,
                });
                server.middlewares.use((req, res, next) => {
                    if (req.url?.startsWith('/pagefind/')) {
                        serve(req, res, next);
                    } else {
                        next();
                    }
                });
            },
        },
        name: 'dnb-pagefind',
    };
}

/**
 * Astro build hook that generates `dist/_headers` after the Astro build
 * completes. Writing after the build (rather than copying from `public/`)
 * allows the Expires header to reflect the actual deploy timestamp and lets
 * it merge in rules collected from blog post frontmatter (see
 * `collect-frontmatter-headers.ts` and `src/data/headers.ts`).
 */
function generateHeadersIntegration(): AstroIntegration {
    return {
        name: 'dnb-headers',
        hooks: {
            'astro:build:done': async ({ dir, logger }) => {
                const outDir = fileURLToPath(dir);
                const extraRules = await collectFrontmatterHeaderRules();
                generateHeaders(outDir, extraRules);
                logger.info(`Generated _headers (${extraRules.length} rule(s) from frontmatter)`);
            },
        },
    };
}

/**
 * Adds the list of drafts at `/blog/drafts/` to the dev server only, so that
 * a build never publishes the titles and summaries of drafts.
 */
export function draftListIntegration(): AstroIntegration {
    return {
        hooks: {
            'astro:config:setup': ({ command, injectRoute }) => {
                if (command !== 'dev') return;
                injectRoute({
                    entrypoint: './src/components/pages/DraftList.astro',
                    pattern: '/blog/drafts/',
                });
            },
        },
        name: 'dnb-draft-list',
    };
}

function pruneImageAssetsIntegration(): AstroIntegration {
    return {
        name: 'dnb-prune-image-assets',
        hooks: {
            'astro:build:done': async ({ dir, logger }) => {
                const outDir = fileURLToPath(dir);
                const { bytes, count } = await pruneUnreferencedImageAssets(outDir);
                logger.info(`Pruned ${count} unreferenced image asset(s), saving ${(bytes / 1024 / 1024).toFixed(2)} MiB`);
            },
        },
    };
}

export function buildHooks() {
    return [
        generateFeedsIntegration(),
        pruneImageAssetsIntegration(),
        generateHeadersIntegration(),
        draftListIntegration(),
        pagefindIntegration(),
    ];
}
