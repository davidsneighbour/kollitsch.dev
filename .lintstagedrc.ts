/**
 * @see https://github.com/lint-staged/lint-staged
 * @type {import('lint-staged').Configuration}
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintedMarkdownFiles } from './src/config/lint-staged/markdown-files.ts';

const repositoryRoot = path.dirname(fileURLToPath(import.meta.url));

const shellQuote = (value: string) => JSON.stringify(value);

const lychee = (files: string[]) => {
  const contentFiles = files.filter((file) => file.includes('/src/content/'));

  if (contentFiles.length === 0) return [];

  return [
    '/home/linuxbrew/.linuxbrew/bin/lychee --no-progress',
    ...contentFiles.map(shellQuote),
  ].join(' ');
};

// Markdown checks skip root files except README.md, CHANGELOG.md files, and
// the generated agent definitions under .claude/agents/. See
// src/config/lint-staged/markdown-files.ts and documentation/content/vale.md.
const markdownCommand =
  (command: string) =>
  (files: string[]): string | string[] => {
    const ownFiles = lintedMarkdownFiles(files, repositoryRoot);

    if (ownFiles.length === 0) return [];

    return [command, ...ownFiles.map(shellQuote)].join(' ');
  };

export default {
  // Audit when settings.json is staged (VS Code or an extension wrote to it
  // directly). Exit 3 if the file has keys/values not in base or local — the
  // developer must carry those back to the right source file before committing.
  '.vscode/settings.json': () =>
    'node src/scripts/maintenance/vscode/merge-vscode-config.ts --audit',

  // Audit when either source file is staged: catches "source edited but
  // vscode:sync not re-run" — settings.json would be out of date.
  '.vscode/settings.{base,local}.jsonc': () =>
    'node src/scripts/maintenance/vscode/merge-vscode-config.ts --audit',

  // lint-staged matches paths relative to the repository root, so this glob
  // includes root files; markdownCommand chooses the files to lint.
  '**/*.{md,markdown}': [
    markdownCommand('markdownlint-cli2 --config "src/config/.markdownlint.jsonc"'),
    // Vale errors block the commit. Only the staged files are checked;
    // warnings and suggestions are review aids and do not block.
    // See documentation/content/vale.md.
    markdownCommand(
      'vale --config src/config/.vale.ini --minAlertLevel=error --output=line',
    ),
    lychee,
    markdownCommand('typos --config src/config/typos.toml'),
  ],

  // Fetches (and stages) local poster images for any YouTube/Vimeo video
  // ids referenced in staged blog content, so a new/edited post never ships
  // without a local thumbnail. Already-downloaded thumbnails are skipped —
  // see src/scripts/content/fetch-youtube-thumbnails.ts.
  //
  // Also (re)generates the staged posts' social/OG images and stages the
  // result — additions, updates, and deletions from a rename/removal — so
  // the image always ships in the same commit as the content change. See
  // src/scripts/build/build-og-images.ts and
  // scratch/og-image-generation.plan.md.
  //
  // lint-staged runs commands without a shell and splits them with
  // `string-argv`, which strips quotes only when they wrap a whole token.
  // Quote the complete `--file=<path>` token, never only the path, or the
  // quote characters reach the script and no post matches. Refs #2108.
  'src/content/blog/**/*.{md,mdx}': (files) => [
    'node src/scripts/content/fetch-youtube-thumbnails.ts',
    [
      'node src/scripts/build/build-og-images.ts',
      ...files.map((file) => shellQuote(`--file=${file}`)),
    ].join(' '),
    'git add public/images/social',
    // Updates the related posts when a published post changed. Stops before it
    // loads the model when nothing relevant changed.
    'node src/scripts/build/build-related-posts.ts',
    'git add src/data/related-posts.json',
  ],

  '*': [
    'secretlint --no-glob --secretlintrc node_modules/@dnbhq/secretlint-config/config/secretlintrc.json --secretlintignore src/config/secretlint/.secretlintignore',
    'npm run lint:filenames',
  ],

  '*.{js,ts,cjs,mjs,d.cts,d.mts,jsx,tsx,json,jsonc}': [
    'biome check --write --no-errors-on-unmatched',
  ],

  '*.{scss,css}': [
    'stylelint --fix --config src/config/stylelint/index.js --color --report-descriptionless-disables --report-invalid-scope-disables --report-needless-disables --ignore-path src/config/stylelint/.stylelintignore ',
  ],

  '*.astro': [
    'npx astro check --minimumFailingSeverity=error --minimumSeverity=error',
  ],

  '*.jsonnet': ['jsonnetfmt --in-place'],

  '*.y(aml|ml)': ['yamllint --config-file ./src/config/yamllint.yaml'],

  // Brand artwork and the favicon generated from it are not optimised:
  // SVGO rounds the master geometry and inlines the favicon's CSS custom
  // properties, which breaks its light-mode palette switch. It would also
  // remove the ids and layers of the social image templates.
  '*.{png,jpeg,jpg,gif,svg}': (files: string[]) => {
    const optimisable = files.filter(
      (file) =>
        !file.includes('/src/brand/') &&
        !file.includes('/src/templates/') &&
        !file.endsWith('/src/assets/favicon/favicon.svg'),
    );
    return optimisable.length === 0
      ? []
      : `imagemin-lint-staged ${optimisable.map(shellQuote).join(' ')}`;
  },

};
