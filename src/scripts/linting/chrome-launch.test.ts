// @vitest-environment node

import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { LaunchedChrome, Options } from 'chrome-launcher';
import { describe, expect, it, vi } from 'vitest';

import { launchChromeWithRetry, parsePositiveInteger, toMaxConnectionRetries } from './chrome-launch.ts';

const fakeChrome = { pid: 1, port: 9222, kill: () => {} } as unknown as LaunchedChrome;

describe('toMaxConnectionRetries', () => {
  it('converts seconds to 500 ms polls', () => {
    expect(toMaxConnectionRetries(60)).toBe(120);
    expect(toMaxConnectionRetries(25)).toBe(50);
  });
});

describe('parsePositiveInteger', () => {
  it('returns the fallback when the option is missing', () => {
    expect(parsePositiveInteger('chrome-attempts', undefined, 3)).toBe(3);
    expect(parsePositiveInteger('chrome-attempts', '', 3)).toBe(3);
  });

  it('parses a positive integer', () => {
    expect(parsePositiveInteger('chrome-attempts', '5', 3)).toBe(5);
  });

  it('rejects zero, negative, and non-integer values', () => {
    for (const value of ['0', '-1', '1.5', 'abc']) {
      expect(() => parsePositiveInteger('chrome-attempts', value, 3)).toThrow('--chrome-attempts');
    }
  });
});

describe('launchChromeWithRetry', () => {
  it('passes the timeout and its own profile folder to chrome-launcher', async () => {
    const launchChrome = vi.fn(async (_options: Options) => fakeChrome);

    const chrome = await launchChromeWithRetry({ attempts: 3, timeoutSeconds: 60, launchChrome, killChrome: vi.fn() });
    await chrome.kill();

    expect(launchChrome).toHaveBeenCalledOnce();
    expect(launchChrome.mock.calls[0]?.[0]).toMatchObject({
      connectionPollInterval: 500,
      maxConnectionRetries: 120,
      userDataDir: expect.stringContaining('lighthouse-chrome-'),
    });
  });

  it('removes the profile folder when the returned Chrome is killed', async () => {
    const chromeKill = vi.fn();
    const launchChrome = vi.fn(async (_options: Options) => ({ ...fakeChrome, kill: chromeKill }));

    const chrome = await launchChromeWithRetry({ attempts: 1, timeoutSeconds: 60, launchChrome, killChrome: vi.fn() });
    const userDataDir = launchChrome.mock.calls[0]?.[0].userDataDir as string;

    expect(existsSync(userDataDir)).toBe(true);
    await chrome.kill();
    expect(chromeKill).toHaveBeenCalledOnce();
    expect(existsSync(userDataDir)).toBe(false);
  });

  it('prints chrome-err.log and removes the profile folder after a failed launch', async () => {
    const userDataDirs: string[] = [];
    const launchChrome = vi.fn(async (options: Options) => {
      const userDataDir = options.userDataDir as string;
      userDataDirs.push(userDataDir);
      await writeFile(path.join(userDataDir, 'chrome-err.log'), 'synthetic Chrome start error\n');
      throw new Error('waiting for dynamic debugging port in chrome-err.log');
    });
    const log = vi.fn();

    await expect(
      launchChromeWithRetry({ attempts: 1, timeoutSeconds: 1, launchChrome, killChrome: vi.fn(), log }),
    ).rejects.toThrow('Chrome did not start after 1 attempts.');

    expect(log).toHaveBeenCalledWith('chrome-err.log:\nsynthetic Chrome start error');
    expect(existsSync(userDataDirs[0] as string)).toBe(false);
  });

  it('kills Chrome and retries after a failed launch', async () => {
    const launchChrome = vi
      .fn<(options: Options) => Promise<LaunchedChrome>>()
      .mockRejectedValueOnce(new Error('waiting for dynamic debugging port in chrome-err.log'))
      .mockResolvedValueOnce(fakeChrome);
    const killChrome = vi.fn();
    const log = vi.fn();

    const chrome = await launchChromeWithRetry({ attempts: 3, timeoutSeconds: 60, launchChrome, killChrome, log });
    await chrome.kill();

    expect(chrome.port).toBe(fakeChrome.port);
    expect(launchChrome).toHaveBeenCalledTimes(2);
    expect(killChrome).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('attempt 1/3 failed'));
  });

  it('throws with the last error as cause after all attempts fail', async () => {
    const lastError = new Error('third failure');
    const launchChrome = vi
      .fn<(options: Options) => Promise<LaunchedChrome>>()
      .mockRejectedValueOnce(new Error('first failure'))
      .mockRejectedValueOnce(new Error('second failure'))
      .mockRejectedValueOnce(lastError);
    const killChrome = vi.fn();

    const result = launchChromeWithRetry({ attempts: 3, timeoutSeconds: 1, launchChrome, killChrome, log: vi.fn() });

    await expect(result).rejects.toThrow('Chrome did not start after 3 attempts.');
    await expect(result).rejects.toHaveProperty('cause', lastError);
    expect(killChrome).toHaveBeenCalledTimes(3);
  });

  it('rejects an invalid number of attempts', async () => {
    await expect(launchChromeWithRetry({ attempts: 0, timeoutSeconds: 60 })).rejects.toThrow('attempts');
  });
});
