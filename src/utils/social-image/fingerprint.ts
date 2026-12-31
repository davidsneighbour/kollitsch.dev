/**
 * Content fingerprint for a generated social image.
 *
 * Filenames are stable/deterministic (see paths.ts), so staleness is
 * tracked separately via a fingerprint stored in the build manifest
 * (see manifest.ts) rather than encoded in the filename.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { OgFormat } from './generate.ts';

export interface SocialImageFingerprintInput {
  title: string;
  /** ISO publish date, when displayed on the image. */
  date?: string | undefined;
  /** ISO modified date, when displayed on the image (falls back to date). */
  modifiedDate?: string | undefined;
  backgroundImage: string;
  backgroundImageHash?: string | undefined;
  /** Text below the title, only on images of standalone pages. */
  byline?: string | undefined;
  /** Portrait key, only on images of standalone pages. */
  portrait?: string | undefined;
  portraitHash?: string | undefined;
  width: number;
  height: number;
  format: OgFormat;
  /** Hash of the template, from getTemplateVersion(). */
  templateVersion: string;
  author: string;
  siteTitle: string;
}

/** Share file reads between post variants and pages within one generator run. */
export function createImageHasher(): (key: string) => string | undefined {
  const hashes = new Map<string, string>();
  return (key) => {
    if (!key || key === 'none' || /^https?:\/\//i.test(key)) return undefined;
    const file = path.join(process.cwd(), key.replace(/^\/+/, ''));
    const cached = hashes.get(file);
    if (cached) return cached;

    const digest = crypto
      .createHash('sha256')
      .update(fs.readFileSync(file))
      .digest('hex');
    hashes.set(file, digest);
    return digest;
  };
}

/**
 * Fingerprint of every input that affects the rendered pixels. Any change
 * yields a new fingerprint, which `build-og-images.ts` uses to detect
 * staleness under the deterministic filename scheme.
 */
export function computeFingerprint(input: SocialImageFingerprintInput): string {
  const payload = JSON.stringify({
    author: input.author,
    backgroundImage: input.backgroundImage,
    backgroundImageHash: input.backgroundImageHash,
    byline: input.byline,
    date: input.date ?? null,
    format: input.format,
    height: input.height,
    modifiedDate: input.modifiedDate ?? null,
    portrait: input.portrait,
    portraitHash: input.portraitHash,
    siteTitle: input.siteTitle,
    templateVersion: input.templateVersion,
    title: input.title,
    width: input.width,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}
