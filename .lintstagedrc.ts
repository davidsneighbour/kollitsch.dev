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

  // Run optimisation and generation in sequence. A shared cover can affect
  // several posts, and a portrait can affect a standalone page. Do one
  // incremental scan for those changes, even when a post is staged too.
  '{src/content/blog/**/*.{md,mdx},{**/,}*.{png,jpeg,jpg,gif,svg,webp,avif}}': (files: string[]) => {
    const commands: string[] = [];
    const posts = files.filter((file) => /\.mdx?$/i.test(file));
    const images = files.filter((file) => !/\.mdx?$/i.test(file));
    // Brand artwork, template layers and the favicon depend on SVG details
    // that the optimiser removes. Keep the same set of optimised formats.
    const optimisable = images.filter((file) => {
      const key = file.replaceAll('\\', '/');
      return /\.(png|jpeg|jpg|gif|svg)$/i.test(key) &&
        !key.includes('/src/brand/') &&
        !key.includes('/src/templates/') &&
        !key.endsWith('/src/assets/favicon/favicon.svg');
    });
    if (optimisable.length > 0) {
      commands.push(`imagemin-lint-staged ${optimisable.map(shellQuote).join(' ')}`);
    }

    const sourceImage = images.some((file) =>
      /(?:^|\/)src\/(?:assets\/images|content\/blog)\//.test(file.replaceAll('\\', '/')),
    );
    if (!sourceImage && posts.length === 0) return commands;

    if (posts.length > 0) {
      commands.push('node src/scripts/content/fetch-youtube-thumbnails.ts');
    }
    // string-argv needs quotes around the complete token. Refs #2108.
    const args = sourceImage ? [] : posts.map((file) => shellQuote(`--file=${file}`));
    commands.push(
      ['node src/scripts/build/build-og-images.ts', ...args].join(' '),
      'git add public/images/social',
    );
    if (posts.length > 0) {
      commands.push(
        'node src/scripts/build/build-related-posts.ts',
        'git add src/data/related-posts.json',
      );
    }
    return commands;
  },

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
};
