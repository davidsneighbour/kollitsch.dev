import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const homeEnvPath = process.env['HOME']
  ? path.resolve(process.env['HOME'], '.env')
  : undefined;

if (homeEnvPath) {
  try {
    process.loadEnvFile(homeEnvPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

const projectEnvPath = path.resolve(__dirname, '.env');

try {
  process.loadEnvFile(projectEnvPath);
} catch (error) {
  if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
    console.info(`Note: no .env found at ${projectEnvPath}`);
  } else {
    throw error;
  }
}

export default defineConfig({
  forbidOnly: !!process.env['CI'],
  fullyParallel: true,
  // Takes the page reload that a fresh dev server sends to its first browser.
  globalSetup: './src/test/support/global-setup.ts',
  outputDir: 'src/test/logs/playwright',

  projects: [
    {
      name: 'chromium',
      // Use the OS-installed Google Chrome instead of a Playwright-managed
      // browser build, so `npm install` never needs to download browsers.
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' }, // or 'chrome-beta'
    // },
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' }, // or "msedge-beta" or 'msedge-dev'
    // },
  ],

  reporter: process.env['CI']
    ? [
        ['github'],
        ['list'],
        [
          'html',
          { open: 'never', outputFolder: 'src/test/logs/playwright-report' },
        ],
      ]
    : [
        ['list'],
        ['json', { outputFile: 'src/test/logs/test-results.json' }],
        [
          'html',
          {
            open: 'on-failure',
            outputFolder: 'src/test/logs/playwright-report',
          },
        ],
      ],
  // No retries: they hide flaky tests. Fix the cause.
  retries: 0,
  testDir: 'src/test',
  testIgnore: ['**/*.test.*', '**/browser/**', '**/live/**'],

  use: {
    baseURL: process.env['PLAYWRIGHT_BASE_URL'] || 'https://127.0.0.1:4400',
    colorScheme: 'dark',
    ignoreHTTPSErrors: true,
    locale: 'en-US',
    screenshot: 'only-on-failure',
    serviceWorkers: 'allow',
    timezoneId: 'Asia/Bangkok',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    viewport: { height: 720, width: 1280 },
  },

  webServer: {
    command: 'npm run dev:site -- --ignore-lock --host 127.0.0.1 --port 4400',
    ignoreHTTPSErrors: true,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
    url: 'https://127.0.0.1:4400/',
  },
  timeout: 60_000,
  // All specs share a single `astro dev` instance rather than per-worker
  // servers, so running many workers in parallel starves it under load and
  // makes timing-sensitive specs (view-transition duration checks, the
  // breadcrumb switcher's navigation) flake. Match CI's serial run locally.
  workers: 1,
});
