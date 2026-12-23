// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { socialImagePages } from './pages.ts';
import { getPageSocialImageFsPath } from './paths.ts';

describe('socialImagePages', () => {
  it.each(socialImagePages)(
    'has all files for /$page/',
    ({ file, page, portrait }) => {
      const fsPath = getPageSocialImageFsPath(page);

      expect(fsPath).toBeDefined();
      for (const needed of [file, portrait.replace(/^\/+/, ''), fsPath ?? '']) {
        expect(fs.existsSync(path.resolve(process.cwd(), needed)), needed).toBe(
          true,
        );
      }
    },
  );
});
