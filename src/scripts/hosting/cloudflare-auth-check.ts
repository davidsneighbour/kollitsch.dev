#!/usr/bin/env node

/**
 * Checks before a deploy that the active Cloudflare CLI (`cf`) credentials can
 * access the account pinned as `accountId` in `cloudflare.config.ts`.
 *
 * The deploying machine is signed in to several Cloudflare accounts. A `cf`
 * profile bound to this repository (`cf auth activate <profile>`) selects the
 * right one automatically; this check stops the deploy in seconds, before the
 * build, when that binding is missing or signed in to the wrong account.
 *
 * Usage: node src/scripts/hosting/cloudflare-auth-check.ts [--config <path>]
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

type ParsedArgs = {
  configPath: string;
  help: boolean;
};

export type AuthCheckResult =
  | { ok: true; profile: string | undefined }
  | { ok: false; reason: string };

const accountIdPattern = /^[0-9a-f]{32}$/;
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

if (isMainModule()) {
  main().catch((error: unknown) => {
    console.error(`[cloudflare-auth-check] ERROR: ${formatError(error)}`);
    process.exit(1);
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  const expectedAccountId = await readPinnedAccountId(args.configPath);
  const envAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;

  if (envAccountId && envAccountId !== expectedAccountId) {
    throw new Error(
      `CLOUDFLARE_ACCOUNT_ID is "${envAccountId}", but ${args.configPath} pins "${expectedAccountId}". Unset CLOUDFLARE_ACCOUNT_ID or set it to the pinned account.`,
    );
  }

  const whoamiOutput = await runWhoami();
  const result = evaluateWhoami(parseJson(whoamiOutput), expectedAccountId);

  if (!result.ok) {
    throw new Error(result.reason);
  }

  console.log(
    `[cloudflare-auth-check] OK: cf profile "${result.profile ?? 'unknown'}" can access account ${expectedAccountId}.`,
  );
}

export function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = { configPath: 'cloudflare.config.ts', help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--config') {
      const value = argv[index + 1];

      if (!value || value.startsWith('-')) {
        throw new Error('--config needs a file path.');
      }

      args.configPath = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

/**
 * Decides whether `cf auth whoami` output grants access to the expected account.
 */
export function evaluateWhoami(
  whoami: unknown,
  expectedAccountId: string,
): AuthCheckResult {
  if (!isRecord(whoami)) {
    return { ok: false, reason: '`cf auth whoami` did not return a JSON object.' };
  }

  const profile = isRecord(whoami.profile) && typeof whoami.profile.name === 'string'
    ? whoami.profile.name
    : undefined;
  const profileLabel = profile ? `cf profile "${profile}"` : 'The active cf credentials';
  const fix =
    'Sign in to the right account in a profile and bind it to this repository: `npx cf auth create <profile>`, then `npx cf auth activate <profile>`. See documentation/setup/deployment.md.';

  if (whoami.authenticated !== true || whoami.tokenValid === false) {
    return { ok: false, reason: `${profileLabel} is not signed in. ${fix}` };
  }

  const accounts = Array.isArray(whoami.accounts) ? whoami.accounts : [];
  const accountIds = accounts
    .filter(isRecord)
    .map((account) => account.id)
    .filter((id): id is string => typeof id === 'string');

  if (!accountIds.includes(expectedAccountId)) {
    const available = accountIds.length > 0 ? accountIds.join(', ') : 'none';

    return {
      ok: false,
      reason: `${profileLabel} cannot access account ${expectedAccountId} (it can access: ${available}). ${fix}`,
    };
  }

  return { ok: true, profile };
}

async function readPinnedAccountId(configPath: string): Promise<string> {
  const absolutePath = path.resolve(configPath);
  let module: { default?: unknown };

  try {
    module = await import(pathToFileURL(absolutePath).href);
  } catch (error) {
    throw new Error(`Cannot load ${configPath}: ${formatError(error)}`);
  }

  const config = module.default;
  const accountId = isRecord(config) ? config.accountId : undefined;

  if (typeof accountId !== 'string' || !accountIdPattern.test(accountId)) {
    throw new Error(
      `${configPath} must set a top-level accountId (32 lowercase hexadecimal characters).`,
    );
  }

  return accountId;
}

function runWhoami(): Promise<string> {
  return new Promise((resolve, reject) => {
    // Prefer the repository's own cf, so the script also works outside npm scripts.
    const localCf = path.join(repositoryRoot, 'node_modules', '.bin', 'cf');
    const command = existsSync(localCf) ? localCf : 'cf';
    const child = spawn(command, ['auth', 'whoami'], {
      env: { ...process.env, CF_SEND_TELEMETRY: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('error', (error) => {
      reject(new Error(`Cannot run \`cf auth whoami\` (is cf installed?): ${error.message}`));
    });
    child.on('close', (code) => {
      if (code !== 0) {
        reject(
          new Error(
            `\`cf auth whoami\` exited with code ${code}. Sign in with \`npx cf auth login\` or a bound profile.\n${stderr.trim()}`,
          ),
        );
        return;
      }

      resolve(stdout);
    });
  });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function printHelp(): void {
  console.log(`Usage: node src/scripts/hosting/cloudflare-auth-check.ts [--config <path>]

Checks that the active cf credentials can access the accountId pinned in
cloudflare.config.ts. Exits with 1 when they cannot.

Options:
  --config <path>  Cloudflare CLI configuration file (default: cloudflare.config.ts)
  -h, --help       Show this help`);
}

function isMainModule(): boolean {
  return process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}
