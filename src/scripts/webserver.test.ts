// @vitest-environment node

import process from 'node:process';
import { describe, expect, it } from 'vitest';

import { astroDevCommand, isAlwaysIgnored, restartReason } from './webserver.ts';

// Unit tests for the `npm run dev` supervisor.
describe('dev server supervisor', () => {
  describe('restartReason', () => {
    it('does not restart when an existing source file changes', () => {
      expect(restartReason('change', 'src/components/layout/header/title/SiteTitle.astro')).toBeNull();
      expect(restartReason('change', 'src/utils/date.ts')).toBeNull();
      expect(restartReason('change', 'src/styles/global.css')).toBeNull();
    });

    it('restarts when a new source file is added', () => {
      expect(restartReason('add', 'src/components/NewThing.astro')).toBe(
        'new file: src/components/NewThing.astro',
      );
      expect(restartReason('add', 'src/utils/new-helper.ts')).toBe('new file: src/utils/new-helper.ts');
    });

    it('ignores the temporary files that editors and agents write while saving', () => {
      expect(restartReason('add', 'src/scripts/webserver.ts.tmp.586144.c81a8637604c')).toBeNull();
      expect(restartReason('add', 'src/components/Card.astro~')).toBeNull();
      expect(restartReason('add', 'src/components/.Card.astro.swp')).toBeNull();
      expect(restartReason('add', 'src/data/.#menu.json')).toBeNull();
    });

    it('does not restart for new content entries', () => {
      expect(restartReason('add', 'src/content/blog/2026/new-post/index.ts')).toBeNull();
      expect(restartReason('add', 'src/content/tags/astro.ts')).toBeNull();
    });

    it('restarts for any event in folders that Vite does not reload', () => {
      expect(restartReason('change', 'src/data/redirects.json')).toBe('change src/data/redirects.json');
      expect(restartReason('unlink', 'src/config/site.ts')).toBe('unlink src/config/site.ts');
      expect(restartReason('change', 'src/scripts/build/build-hooks.ts')).toBe(
        'change src/scripts/build/build-hooks.ts',
      );
      expect(restartReason('change', 'src/utils/rehype-heading-anchors.ts')).toBe(
        'change src/utils/rehype-heading-anchors.ts',
      );
    });

    it('restarts for root configuration files only', () => {
      expect(restartReason('change', 'astro.config.ts')).toBe('change astro.config.ts');
      expect(restartReason('change', 'package.json')).toBe('change package.json');
      expect(restartReason('change', '.env')).toBe('change .env');
      expect(restartReason('add', '.env.local')).toBe('add .env.local');
      expect(restartReason('change', 'README.md')).toBeNull();
      expect(restartReason('add', 'RESTART')).toBeNull();
    });
  });

  describe('isAlwaysIgnored', () => {
    it('ignores generated and dependency folders', () => {
      expect(isAlwaysIgnored('node_modules')).toBe(true);
      expect(isAlwaysIgnored('src/content/_generated/posts.json')).toBe(true);
      expect(isAlwaysIgnored('public/images/social/blog/a.jpg')).toBe(true);
      expect(isAlwaysIgnored('src/components/Card.astro')).toBe(false);
    });
  });

  describe('astroDevCommand', () => {
    it('runs Astro directly with Node.js, not through npx', () => {
      const { command, args } = astroDevCommand(4321);
      expect(command).toBe(process.execPath);
      expect(args[0]).toMatch(/node_modules[\\/]astro[\\/]bin[\\/]astro\.mjs$/);
      expect(args.slice(1)).toEqual(['dev', '--port', '4321', '--ignore-lock']);
    });
  });
});
