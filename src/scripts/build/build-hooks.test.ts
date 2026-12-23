// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';

const { execFile } = vi.hoisted(() => ({ execFile: vi.fn() }));
vi.mock('node:child_process', () => ({ execFile }));

import { buildHooks, collectImageFilenames, draftListIntegration, findUnreferencedFilenames } from './build-hooks.ts';

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn() };

async function generateFeeds() {
    const integration = buildHooks().find(({ name }) => name === 'dnb-followerfeeds');
    const hook = integration?.hooks['astro:build:start'];
    if (!hook) throw new Error('Missing feed integration');
    await hook({ logger } as never);
}

afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetAllMocks();
});

describe('draft list', () => {
    const routesFor = (command: string) => {
        const injectRoute = vi.fn();
        const setup = draftListIntegration().hooks['astro:config:setup'];
        void setup?.({ command, injectRoute } as never);
        return injectRoute.mock.calls.map(([route]) => route.pattern);
    };

    it('exists in the dev server, and never in a build or preview', () => {
        expect(routesFor('dev')).toEqual(['/blog/drafts/']);
        expect(routesFor('build')).toEqual([]);
        expect(routesFor('preview')).toEqual([]);
        expect(buildHooks().map(({ name }) => name)).toContain('dnb-draft-list');
    });
});

describe('optional follower feed generation', () => {
    it('continues the build with a warning when FreshRSS fails', async () => {
        vi.stubEnv('FRESHRSS_BASE_URL', 'https://example.com');
        vi.stubEnv('FRESHRSS_USERNAME', 'test');
        vi.stubEnv('FRESHRSS_API_PASSWORD', 'test');
        execFile.mockImplementation((_command, _args, callback) => callback(new Error('Login failed')));

        await expect(generateFeeds()).resolves.toBeUndefined();
        expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('continuing the build'));
    });

    it('generates both feeds when FreshRSS succeeds', async () => {
        vi.stubEnv('FRESHRSS_BASE_URL', 'https://example.com');
        vi.stubEnv('FRESHRSS_USERNAME', 'test');
        vi.stubEnv('FRESHRSS_API_PASSWORD', 'test');
        execFile.mockImplementation((_command, _args, callback) => callback(null, '', ''));

        await generateFeeds();
        expect(execFile).toHaveBeenCalledTimes(2);
        expect(logger.warn).not.toHaveBeenCalled();
    });

    it('skips generation when credentials are absent', async () => {
        vi.stubEnv('FRESHRSS_BASE_URL', '');
        await generateFeeds();
        expect(execFile).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Skipping feed generation'));
    });
});

describe('image asset reference search', () => {
    it('collects whole image filenames from build output', () => {
        const text = '<img src="/assets/a.Ab_1-x.webp" srcset="/assets/b.C2.avif 640w, /assets/c.JPG 2x">'
            + ' url(\\/assets\\/d.png) text without images';
        expect(collectImageFilenames(text)).toEqual(new Set(['a.Ab_1-x.webp', 'b.C2.avif', 'c.JPG', 'd.png']));
    });

    it('returns only filenames that the output does not contain', () => {
        const text = '<img src="/assets/used.Ab1.webp"><a href="/assets/linked.jpeg">';
        const result = findUnreferencedFilenames(['used.Ab1.webp', 'linked.jpeg', 'unused.Zz9.png'], text);
        expect(result).toEqual(new Set(['unused.Zz9.png']));
    });

    it('keeps substring matches like the plain includes() search', () => {
        // The collected token is "prefix.photo.webp", so only the includes() fallback finds "photo.webp".
        const result = findUnreferencedFilenames(['photo.webp'], 'see /assets/prefix.photo.webp');
        expect(result).toEqual(new Set());
    });
});
