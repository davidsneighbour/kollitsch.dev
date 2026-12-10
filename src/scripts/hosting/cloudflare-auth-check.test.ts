// @vitest-environment node

import { describe, expect, it } from 'vitest';

import cloudflareConfig from '../../../cloudflare.config.ts';
import packageJson from '../../../package.json' with { type: 'json' };
import { evaluateWhoami, parseArgs } from './cloudflare-auth-check.ts';

const expected = 'ee331da3fce411a524e580a704be2c93';
const other = '7ec8fc42fd4df4ba464dd8440bee90ba';

function whoami(accountIds: string[], authenticated = true): unknown {
  return {
    authenticated,
    tokenValid: authenticated,
    accounts: accountIds.map((id) => ({ id, name: 'Account' })),
    profile: { name: 'kollitsch' },
  };
}

describe('evaluateWhoami', () => {
  it('accepts credentials that can access the pinned account', () => {
    expect(evaluateWhoami(whoami([other, expected]), expected)).toEqual({
      ok: true,
      profile: 'kollitsch',
    });
  });

  it('rejects credentials for a different account', () => {
    const result = evaluateWhoami(whoami([other]), expected);

    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.reason).toContain(`cannot access account ${expected}`);
    expect(result.ok ? '' : result.reason).toContain(other);
  });

  it('rejects signed-out credentials', () => {
    const result = evaluateWhoami(whoami([], false), expected);

    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.reason).toContain('is not signed in');
  });

  it('rejects output that is not a JSON object', () => {
    expect(evaluateWhoami(undefined, expected).ok).toBe(false);
  });
});

describe('parseArgs', () => {
  it('uses cloudflare.config.ts by default', () => {
    expect(parseArgs([])).toEqual({ configPath: 'cloudflare.config.ts', help: false });
  });

  it('reads --config', () => {
    expect(parseArgs(['--config', 'other.config.ts']).configPath).toBe('other.config.ts');
  });

  it('rejects unknown arguments and a missing --config value', () => {
    expect(() => parseArgs(['--nope'])).toThrow('Unknown argument');
    expect(() => parseArgs(['--config'])).toThrow('--config needs a file path');
  });
});

describe('deploy account pinning', () => {
  it('pins the kollitsch.dev Cloudflare account in cloudflare.config.ts', () => {
    expect(cloudflareConfig.accountId).toBe(expected);
  });

  it('runs the account check before every uploading build', () => {
    for (const script of [
      'deploy:build',
      'deploy:preview:build',
      'deploy:preview:prototypes:build',
    ] as const) {
      expect(packageJson.wireit[script].dependencies).toContain('deploy:auth-check');
    }
  });
});
