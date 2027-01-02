import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { remarkKbdNested } from 'remark-kbd-nested';
import { remarkDefinitionList, defListHastHandlers } from 'remark-definition-list';
import { defineConfig, fontProviders } from 'astro/config';
import expressiveCode from 'astro-expressive-code';
import matter from 'gray-matter';
import fg from 'fast-glob';
import basicSsl from '@vitejs/plugin-basic-ssl';
import devtoolsJson from 'vite-plugin-devtools-json';
import redirects from './src/data/redirects.json' with { type: 'json' };
import { buildHooks } from "./src/scripts/build/build-hooks.ts";
import { cssTargetsFromBrowserslist } from "./src/scripts/build/css-target.ts";
import { reachableDevUrls } from "./src/scripts/build/reachable-dev-urls.ts";
import browserslist from "browserslist";
import {
  collectBlogAliasRedirectsFromFiles,
  mergeRedirects,
  type RedirectMap,
} from './src/utils/redirects.ts';
import { rehypeFormulas, remarkFormulas } from './src/utils/markdown-math.ts';
import { remarkDnbTypography } from './src/utils/markdown-typography.ts';
import { rehypeArchiveLinks } from './src/utils/rehype-archive-links.ts';
import { rehypeCodeTranscripts } from './src/utils/rehype-code-transcripts.ts';
import { rehypeHeadingAnchors } from './src/utils/rehype-heading-anchors.ts';
import tailwindcss from '@tailwindcss/vite';

// env variables are not automatically loaded
// import { loadEnv } from "vite";
// const { SECRET_PASSWORD } = loadEnv(process.env.NODE_ENV, process.cwd(), "");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Prefer a locally-trusted mkcert certificate (see `npm run dev:certs`) so the
// dev origin is treated as fully secure by the browser (secure cookies, Web
// Crypto, service workers). Falls back to @vitejs/plugin-basic-ssl's
// self-signed cert when no mkcert certificate has been generated.
const mkcertCertPath = path.resolve(__dirname, '.certs/localhost.pem');
const mkcertKeyPath = path.resolve(__dirname, '.certs/localhost-key.pem');
const hasMkcertCert =
  fs.existsSync(mkcertCertPath) && fs.existsSync(mkcertKeyPath);
const httpsConfig = hasMkcertCert
  ? { cert: fs.readFileSync(mkcertCertPath), key: fs.readFileSync(mkcertKeyPath) }
  : undefined;

const draftPagePaths = (() => {
  const pagesRoot = path.resolve(__dirname, 'src/pages');
  const draftPaths = new Set<string>();
  const pageFiles = fg.sync('src/pages/**/*.{md,mdx}', {
    absolute: true,
  });

  const addRouteVariants = (route: string) => {
    const normalized = route.startsWith('/') ? route : `/${route}`;
    const trimmed =
      normalized.endsWith('/') && normalized !== '/'
        ? normalized.slice(0, -1)
        : normalized;
    const withSlash = normalized.endsWith('/') ? normalized : `${normalized}/`;
    draftPaths.add(trimmed);
    draftPaths.add(withSlash);
  };

  for (const filePath of pageFiles) {
    const contents = fs.readFileSync(filePath, 'utf-8');
    const { data } = matter(contents);
    if (data?.draft !== true) continue;

    const relative = path.relative(pagesRoot, filePath).replace(/\\/g, '/');
    const withoutExt = relative.replace(/\.(md|mdx)$/, '');
    if (withoutExt === 'index') {
      addRouteVariants('/');
      continue;
    }

    if (withoutExt.endsWith('/index')) {
      addRouteVariants(`/${withoutExt.slice(0, -'/index'.length)}/`);
      continue;
    }

    addRouteVariants(`/${withoutExt}`);
  }

  return draftPaths;
})();

const blogContentRoot = path.resolve(__dirname, 'src/content/blog');
const blogContentFiles = fg.sync('src/content/blog/**/*.{md,mdx}', {
  absolute: true,
});
const generatedAliasRedirects = collectBlogAliasRedirectsFromFiles(
  blogContentFiles,
  blogContentRoot,
);
const configuredRedirects = mergeRedirects(
  redirects as RedirectMap,
  generatedAliasRedirects,
);

// https://astro.build/config
export default defineConfig({
  compressHTML: import.meta.env.PROD,
  redirects: configuredRedirects,
  devToolbar: {
    enabled: true,
  },
  experimental: {
    chromeDevtoolsWorkspace: true,
    clientPrerender: true,
    contentIntellisense: true,
  },
  image: {
    breakpoints: [640, 750, 828, 1080, 1280],
    layout: 'constrained',
    objectFit: 'cover',
    objectPosition: 'center',
    responsiveStyles: true,
  },
  integrations: [
    // see src/scripts/build/build-hooks.ts for build hooks
    ...buildHooks(),
    sitemap({
    namespaces: { image: false, news: false, video: false, xhtml: false },
    xslURL: '/feeds/sitemap.xsl',
    filter: (page) =>
      // Exclude any page URL that starts with this string
      !page.startsWith('https://kollitsch.dev/test/') &&
      !page.startsWith('https://kollitsch.dev/blog/1/') &&
      !draftPagePaths.has(new URL(page).pathname),
    }),
    // Options live in ec.config.mjs so the <Code> component can read them.
    expressiveCode(),
    mdx(), react()],
  markdown: {
    processor: unified({
      // Formulas: see documentation/content/formulas.md.
      remarkPlugins: [
        remarkFormulas,
        remarkKbdNested,
        remarkDefinitionList,
        remarkDnbTypography,
      ],
      // Marks web.archive.org snapshot links with the Internet Archive icon.
      // Heading ids are added first (Astro would add them only after user
      // plugins) so the section anchors can link to them.
      rehypePlugins: [
        rehypeFormulas,
        rehypeArchiveLinks,
        rehypeCodeTranscripts,
        rehypeHeadingIds,
        rehypeHeadingAnchors,
      ],
      // Blank-line-separated `Term`/`: Definition` pairs stay one <dl>; a
      // definition list only ends where a non-definition block begins.
      remarkRehype: { handlers: { ...defListHastHandlers } },
    }),
    shikiConfig: {
      themes: { dark: 'dark-plus', light: 'github-light' },
      wrap: true,
    },
  },
  output: 'static',
  prefetch: { defaultStrategy: 'hover' },
  server: { host: '192.168.1.201' },
  site: 'https://kollitsch.dev/',
  trailingSlash: 'always',
  vite: {
    build: {
      // Astro builds with `target: "esnext"`, which leaves Vite's CSS
      // minifier (Lightning CSS) without browser targets. It then merges
      // `animation-timeline` into the `animation` shorthand, which browsers
      // reject, and every scroll-driven animation disappears from the
      // production CSS. Give it the production browserslist from
      // package.json instead (see src/scripts/build/css-target.ts).
      cssTarget: cssTargetsFromBrowserslist(
        browserslist(undefined, { env: 'production', path: __dirname }),
      ),
    },
    plugins: [
      ...(hasMkcertCert ? [] : [basicSsl()]),
      devtoolsJson(),
      reachableDevUrls(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        // @styles is used in CSS @reference directives inside .astro <style> blocks.
        // Astro 7 / Vite 8's transform filter no longer rewrites @reference paths via
        // the tsconfig alias plugin (only @import in .css files), so we register it
        // explicitly here so Tailwind's resolver can find it.
        '@styles': path.resolve(__dirname, 'src/styles'),
      },
    },
    server: {
      https: httpsConfig,
      watch: {
        ignored: [
          '**/ai/**',
          '**/scratch/**',
          '**/.vscode/**',
          '**/.agents/**',
          '**/.claude/**',
          '**/.codex/**',
          // Root-level all-uppercase docs (README.md, LICENSE.md, TODO.md, etc.).
          // Scoped to the project root so blog/content Markdown is unaffected.
          `${__dirname}/[A-Z]*.md`,
        ],
      },
    },
    optimizeDeps: {
      include: [
        '@tailwindplus/elements',
        'astro/virtual-modules/transitions-events.js',
        'astro/virtual-modules/transitions-router.js',
        'astro/virtual-modules/transitions-swap-functions.js',
        'astro/virtual-modules/transitions-types.js',
        'lenis',
        'markdown-it',
        'tinykeys',
      ],
    },
  },
  build: {
    format: 'directory',
    assets: 'assets',
    // @see https://docs.astro.build/en/reference/configuration-reference/#buildinlinestylesheets
    inlineStylesheets: `auto`
  }
});
