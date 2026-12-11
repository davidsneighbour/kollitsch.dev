// Launches headless Chrome for Lighthouse with a longer start timeout and retries.
// A start that hangs on a CI runner is retried instead of failing the whole run.

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { killAll, launch, type LaunchedChrome, type Options } from 'chrome-launcher';

/** chrome-launcher polls for the debug port at this interval (milliseconds). */
export const CONNECTION_POLL_INTERVAL_MS = 500;

export const DEFAULT_CHROME_FLAGS = ['--headless', '--no-sandbox', '--disable-dev-shm-usage'];

/** Maximum number of characters from the end of chrome-err.log that a failed attempt prints. */
const STDERR_TAIL_CHARS = 4000;

export interface ChromeLaunchRetryOptions {
  /** Number of launch attempts, 1 or more. */
  attempts: number;
  /** Seconds to wait for the debug port on each attempt. */
  timeoutSeconds: number;
  chromeFlags?: string[];
  /** Replaces `launch` from chrome-launcher, for tests. */
  launchChrome?: (options: Options) => Promise<LaunchedChrome>;
  /** Replaces `killAll` from chrome-launcher, for tests. */
  killChrome?: () => unknown;
  log?: (message: string) => void;
}

/** Converts a timeout in seconds to chrome-launcher's `maxConnectionRetries`. */
export function toMaxConnectionRetries(timeoutSeconds: number): number {
  return Math.ceil((timeoutSeconds * 1000) / CONNECTION_POLL_INTERVAL_MS);
}

/** Parses a positive integer option value and throws a clear error otherwise. */
export function parsePositiveInteger(name: string, value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`--${name} must be a positive integer, got "${value}".`);
  }
  return parsed;
}

async function readStderrTail(userDataDir: string): Promise<string> {
  try {
    const stderr = (await readFile(path.join(userDataDir, 'chrome-err.log'), 'utf8')).trim();
    return stderr.length > STDERR_TAIL_CHARS ? `...${stderr.slice(-STDERR_TAIL_CHARS)}` : stderr;
  } catch {
    return '';
  }
}

/**
 * Launches Chrome and retries when it does not start in time.
 *
 * Every attempt uses its own temporary profile folder. chrome-launcher keeps a folder
 * that the caller gives it, so a failed attempt can print Chrome's `chrome-err.log`
 * from it. A failed launch also leaves Chrome running, so every failed attempt kills
 * all Chrome instances that chrome-launcher started. The returned `kill()` stops
 * Chrome and removes the profile folder.
 */
export async function launchChromeWithRetry(options: ChromeLaunchRetryOptions): Promise<LaunchedChrome> {
  const {
    attempts,
    timeoutSeconds,
    chromeFlags = DEFAULT_CHROME_FLAGS,
    launchChrome = launch,
    killChrome = killAll,
    log = console.warn,
  } = options;

  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new Error(`attempts must be a positive integer, got ${attempts}.`);
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const userDataDir = await mkdtemp(path.join(tmpdir(), 'lighthouse-chrome-'));
    try {
      const chrome = await launchChrome({
        chromeFlags,
        userDataDir,
        connectionPollInterval: CONNECTION_POLL_INTERVAL_MS,
        maxConnectionRetries: toMaxConnectionRetries(timeoutSeconds),
      });
      return {
        ...chrome,
        kill: async () => {
          try {
            await chrome.kill();
          } finally {
            await rm(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
          }
        },
      };
    } catch (error) {
      lastError = error;
      killChrome();
      const reason = error instanceof Error ? error.message : String(error);
      log(`Chrome launch attempt ${attempt}/${attempts} failed: ${reason}`);
      const stderr = await readStderrTail(userDataDir);
      log(stderr ? `chrome-err.log:\n${stderr}` : 'chrome-err.log is empty.');
      await rm(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
    }
  }

  throw new Error(`Chrome did not start after ${attempts} attempts.`, { cause: lastError });
}
