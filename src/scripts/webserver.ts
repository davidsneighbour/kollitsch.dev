// @ts-nocheck - chokidar/ignore are transitive deps without declared types here
import { execSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { watch } from 'chokidar';
import ignore from 'ignore';

const ROOT = path.resolve(import.meta.dirname, '..', '..');

// The dev server always binds to this port. Anything already on it is killed
// before startup and after each managed restart to prevent port cascades.
const DEV_PORT = 4321;

// The documentation server, managed alongside the Astro dev server so a
// single RESTART sentinel can bounce both.
const DOCS_PORT = 4322;

// The Astro CLI entry point. The supervisor runs it with the current Node.js
// binary instead of through `npx`: `npx` puts `npm exec` and `sh` between the
// supervisor and Astro, and a SIGTERM to `npx` leaves the Astro process
// running as an orphan that keeps the port.
const ASTRO_BIN = path.join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');

// chokidar 4 and later do not expand globs, so the watch rules below are
// plain paths, prefixes, and extensions that restartReason() checks.

// Root files that Astro, Vite, or the build read once at start-up.
const ROOT_CONFIG_FILES = new Set([
  'astro.config.ts',
  'ec.config.mjs',
  'tsconfig.json',
  'biome.jsonc',
  'package.json',
  '.env',
]);
const ROOT_CONFIG_PREFIXES = ['.env.', 'tailwind.config.', 'postcss.config.'];

// Directories below src/ whose files are read outside Vite's module graph.
const RESTART_DIRS = ['src/data/', 'src/config/', 'src/scripts/build/'];

// Files below src/ that astro.config.ts imports. Vite does not reload them.
const CONFIG_IMPORTED_FILES = new Set([
  'src/utils/markdown-typography.ts',
  'src/utils/rehype-archive-links.ts',
  'src/utils/rehype-heading-anchors.ts',
]);

// A new file with one of these extensions below src/ restarts the server,
// because Vite sometimes misses additions. Changes to existing files do not:
// Vite reloads them itself.
const NEW_SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.astro', '.css', '.js', '.mjs']);

// Astro picks up new content entries itself.
const CONTENT_DIRS = ['src/content/blog/', 'src/content/tags/'];

// Path segments and prefixes that never trigger a restart.
const IGNORED_SEGMENTS = new Set(['node_modules', '.astro', 'dist', '.wireit', 'coverage', 'reports', '.git']);
const IGNORED_PREFIXES = ['public/images/social/', 'src/content/_generated/'];

// Temporary files that editors and agents write next to the real file while
// they save it, for example `file.ts.tmp.123.abc`, `file.ts~`, `.file.ts.swp`.
const EDITOR_TEMP_FILE = /(\.tmp(\.[\w-]+)*|~|\.sw[a-p]|\.bak)$|^\.#|^4913$/;

export type WatchEvent = 'add' | 'change' | 'unlink';

function toPosix(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

export function isAlwaysIgnored(relPath: string): boolean {
  const rel = toPosix(relPath);
  if (IGNORED_PREFIXES.some((prefix) => rel.startsWith(prefix))) return true;
  const segments = rel.split('/');
  if (segments.some((segment) => IGNORED_SEGMENTS.has(segment))) return true;
  return EDITOR_TEMP_FILE.test(segments[segments.length - 1] ?? '');
}

function isRootConfigFile(name: string): boolean {
  return ROOT_CONFIG_FILES.has(name) || ROOT_CONFIG_PREFIXES.some((prefix) => name.startsWith(prefix));
}

/**
 * Returns why a file event needs a dev server restart, or null when Astro and
 * Vite handle the event themselves. `relPath` is relative to the project root.
 */
export function restartReason(event: WatchEvent, relPath: string): string | null {
  const rel = toPosix(relPath);
  if (isAlwaysIgnored(rel)) return null;

  if (!rel.includes('/')) {
    return isRootConfigFile(rel) ? `${event} ${rel}` : null;
  }

  if (RESTART_DIRS.some((dir) => rel.startsWith(dir)) || CONFIG_IMPORTED_FILES.has(rel)) {
    return `${event} ${rel}`;
  }

  if (
    event === 'add' &&
    rel.startsWith('src/') &&
    NEW_SOURCE_EXTENSIONS.has(path.extname(rel)) &&
    !CONTENT_DIRS.some((dir) => rel.startsWith(dir))
  ) {
    return `new file: ${rel}`;
  }

  return null;
}

/**
 * The command that starts the supervised Astro dev server. `--ignore-lock`
 * keeps the server out of Astro's lock file (`.astro/dev.json`), so
 * `astro dev stop`, `astro dev --force`, and a second `astro dev` from another
 * terminal or an agent cannot stop it. It also stops Astro from moving itself
 * to the background when it detects an agent environment.
 */
export function astroDevCommand(port: number): { command: string; args: string[] } {
  return {
    command: process.execPath,
    args: [ASTRO_BIN, 'dev', '--port', String(port), '--ignore-lock'],
  };
}

// ─── Crash-loop circuit breaker ──────────────────────────────────────────────

// If the server crashes this many times within the window, stop and alert.
const CRASH_LOOP_MAX = 5;
const CRASH_LOOP_WINDOW_MS = 15_000;
const recentCrashTimes: number[] = [];

function recordCrash(): void {
  const now = Date.now();
  recentCrashTimes.push(now);
  // Evict timestamps outside the window
  while (recentCrashTimes.length > 0 && recentCrashTimes[0] < now - CRASH_LOOP_WINDOW_MS) {
    recentCrashTimes.shift();
  }
}

function isInCrashLoop(): boolean {
  return recentCrashTimes.length >= CRASH_LOOP_MAX;
}

// ─── Terminal tab title ───────────────────────────────────────────────────────

// OSC 0 sets the terminal window/tab title; VS Code's integrated terminal
// picks this up and renames the tab. There's no equivalent escape sequence
// for the tab icon or color — those are only settable by the extension that
// creates the terminal (window.createTerminal({ iconPath, color })), not by
// a process running inside it.
function setTerminalTitle(title: string): void {
  process.stdout.write(`\x1b]0;${title}\x07`);
}

// ─── Desktop notifications ────────────────────────────────────────────────────

function notify(title: string, body: string): void {
  try {
    execSync(`notify-send -u critical -t 0 ${JSON.stringify(title)} ${JSON.stringify(body)}`, {
      stdio: 'ignore',
    });
  } catch {
    // notify-send unavailable; the console message is the fallback
  }
}

// ─── Port utilities ──────────────────────────────────────────────────────────

function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, '0.0.0.0');
  });
}

function killPortOccupant(port: number): void {
  // Try lsof first (available on Linux and macOS), fall back to fuser (Linux).
  try {
    const raw = execSync(`lsof -ti tcp:${port}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const pids = raw.split('\n').map(Number).filter(Boolean);
    for (const pid of pids) {
      try { process.kill(pid, 'SIGKILL'); } catch { /* already gone */ }
    }
  } catch {
    try {
      execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' });
    } catch { /* nothing on that port */ }
  }
}

async function waitForPortFree(port: number, timeoutMs = 8000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortFree(port)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  // Log and proceed rather than throwing — Astro will report its own error.
  console.warn(`\x1b[33m[webserver]\x1b[0m Port ${port} still occupied after ${timeoutMs}ms, starting anyway...`);
}

async function claimPort(port: number): Promise<void> {
  if (await isPortFree(port)) return;
  console.log(`\x1b[36m[webserver]\x1b[0m Port ${port} occupied — killing occupant...`);
  killPortOccupant(port);
  await waitForPortFree(port);
}

// ─── Gitignore ───────────────────────────────────────────────────────────────

function loadGitignore(): ReturnType<typeof ignore> {
  const ig = ignore();
  const gitignorePath = path.join(ROOT, '.gitignore');
  if (existsSync(gitignorePath)) {
    ig.add(readFileSync(gitignorePath, 'utf-8'));
  }
  return ig;
}

function isIgnored(filePath: string, ig: ReturnType<typeof ignore>): boolean {
  const rel = path.relative(ROOT, filePath);
  if (rel.startsWith('..')) return false;
  try {
    return ig.ignores(rel);
  } catch {
    return false;
  }
}

// ─── Server lifecycle ────────────────────────────────────────────────────────

interface ManagedServer {
  label: string;
  port: number;
  process: ReturnType<typeof spawn> | null;
  isRestarting: boolean;
  spawn: () => ReturnType<typeof spawn>;
}

// Known fatal stderr patterns that should not trigger a restart.
const FATAL_PATTERNS: Array<{ pattern: RegExp; hint: string }> = [
  {
    pattern: /ENOSPC.*file watcher|System limit for number of file watchers/i,
    hint: 'Increase the inotify limit:\n  echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf\n  sudo sysctl -p',
  },
];

const astroServer: ManagedServer = {
  label: 'Astro dev server',
  port: DEV_PORT,
  process: null,
  isRestarting: false,
  spawn: () => {
    const { command, args } = astroDevCommand(DEV_PORT);
    return spawn(command, args, {
      cwd: ROOT,
      stdio: ['inherit', 'inherit', 'pipe'],
      shell: false,
      env: { ...process.env },
    });
  },
};

const docsServer: ManagedServer = {
  label: 'Documentation server',
  port: DOCS_PORT,
  process: null,
  isRestarting: false,
  spawn: () =>
    spawn('node', [path.join(ROOT, 'src/scripts/documentation-server.ts')], {
      cwd: ROOT,
      stdio: ['inherit', 'inherit', 'pipe'],
      shell: false,
      env: { ...process.env, DOCS_PORT: String(DOCS_PORT) },
    }),
};

const managedServers: ManagedServer[] = [astroServer, docsServer];

function startManagedServer(server: ManagedServer): void {
  if (server.process) return;

  let fatalReason: string | null = null;

  console.log(`\x1b[36m[webserver]\x1b[0m Starting ${server.label}...`);

  // Capture stderr so we can detect fatal errors; pipe it through so output
  // still appears in the terminal.
  const child = server.spawn();
  server.process = child;

  child.stderr?.on('data', (chunk: Buffer) => {
    process.stderr.write(chunk);
    const text = chunk.toString();
    for (const { pattern, hint } of FATAL_PATTERNS) {
      if (pattern.test(text) && !fatalReason) {
        fatalReason = hint;
      }
    }
  });

  child.on('error', (err) => {
    console.error(`\x1b[31m[webserver]\x1b[0m ${server.label} process error:`, err.message);
  });

  child.on('exit', (code, signal) => {
    server.process = null;
    if (server.isRestarting) return;
    if (signal === 'SIGTERM' || signal === 'SIGINT') return;

    if (fatalReason) {
      const msg = `\x1b[31m[webserver]\x1b[0m Fatal error — not restarting.\n${fatalReason}`;
      console.error(msg);
      notify(`[webserver] Fatal error — ${server.label} stopped`, fatalReason);
      process.exit(1);
    }

    recordCrash();

    if (isInCrashLoop()) {
      const msg = `Crashed ${CRASH_LOOP_MAX} times in ${CRASH_LOOP_WINDOW_MS / 1000}s. Giving up. Restart manually with: npm run dev:watch`;
      console.error(`\x1b[31m[webserver]\x1b[0m Crash loop detected — ${msg}`);
      notify(`[webserver] Crash loop — ${server.label} stopped`, msg);
      process.exit(1);
    }

    console.log(`\x1b[33m[webserver]\x1b[0m ${server.label} exited (code ${code}, signal ${signal}), restarting...`);
    claimPort(server.port).then(() => startManagedServer(server));
  });
}

let restartTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRestart(reason: string, servers: ManagedServer[] = [astroServer]): void {
  if (restartTimer) clearTimeout(restartTimer);
  restartTimer = setTimeout(() => doRestart(reason, servers), 500);
}

function restartManagedServer(server: ManagedServer): void {
  server.isRestarting = true;

  const doStart = () => {
    claimPort(server.port).then(() => {
      server.isRestarting = false;
      startManagedServer(server);
    });
  };

  const child = server.process;
  if (child) {
    child.once('exit', doStart);
    child.kill('SIGTERM');
    // Force-kill after 5s if it doesn't exit cleanly. Check this child, not
    // server.process: by then that can be the new server, already started.
    setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }, 5000);
  } else {
    doStart();
  }
}

function doRestart(reason: string, servers: ManagedServer[] = [astroServer]): void {
  console.log(`\x1b[36m[webserver]\x1b[0m Restarting (${servers.map((s) => s.label).join(', ')}): ${reason}`);
  for (const server of servers) {
    restartManagedServer(server);
  }
}

// ─── RESTART file poller ─────────────────────────────────────────────────────

const RESTART_FILE = path.join(ROOT, 'RESTART');
const RESTART_POLL_INTERVAL_MS = 2000;

function startRestartFilePoller(): void {
  setInterval(() => {
    if (existsSync(RESTART_FILE)) {
      try {
        rmSync(RESTART_FILE);
      } catch {
        // ignore — another process may have removed it first
      }
      scheduleRestart('RESTART file detected', managedServers);
    }
  }, RESTART_POLL_INTERVAL_MS);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const ig = loadGitignore();

  setTerminalTitle('Server');
  // Claiming the ports stops whatever holds them, including a dev server an
  // agent started: the server started with `npm run dev` always wins.
  await claimPort(DEV_PORT);
  await claimPort(DOCS_PORT);
  startManagedServer(astroServer);
  startManagedServer(docsServer);
  startRestartFilePoller();

  const toRelative = (filePath: string): string =>
    path.isAbsolute(filePath) ? path.relative(ROOT, filePath) : filePath;

  const watchOptions = {
    cwd: ROOT,
    persistent: true,
    ignoreInitial: true,
    ignored: (filePath: string) => isAlwaysIgnored(toRelative(filePath)),
    ignorePermissionErrors: true,
    awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 50 },
  };

  // Root configuration files (only the root folder itself, not below it).
  const rootWatcher = watch('.', { ...watchOptions, depth: 0 });
  // Everything below src/; restartReason() decides what needs a restart.
  const srcWatcher = watch('src', { ...watchOptions, depth: 10 });

  const onEvent = (event: WatchEvent) => (filePath: string) => {
    const rel = toRelative(filePath);
    // Root files such as `.env` are gitignored but still need a restart.
    if (rel.includes(path.sep) && isIgnored(path.join(ROOT, rel), ig)) return;
    const reason = restartReason(event, rel);
    if (reason) scheduleRestart(reason);
  };

  for (const watcher of [rootWatcher, srcWatcher]) {
    watcher.on('add', onEvent('add')).on('change', onEvent('change')).on('unlink', onEvent('unlink'));
  }

  const shutdown = (signal: string) => {
    console.log(`\x1b[36m[webserver]\x1b[0m ${signal} received, shutting down...`);
    rootWatcher.close();
    srcWatcher.close();

    const runningProcesses = managedServers
      .map((server) => {
        server.isRestarting = true;
        return server.process;
      })
      .filter((child): child is NonNullable<typeof child> => child !== null);

    if (runningProcesses.length === 0) {
      process.exit(0);
      return;
    }

    let remaining = runningProcesses.length;
    const onExit = () => {
      remaining -= 1;
      if (remaining <= 0) process.exit(0);
    };
    for (const child of runningProcesses) {
      child.once('exit', onExit);
      child.kill('SIGTERM');
    }
    // Do not exit while a child still runs: it would stay behind as an orphan.
    setTimeout(() => {
      for (const child of runningProcesses) {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      }
      process.exit(0);
    }, 5000);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  console.log('\x1b[36m[webserver]\x1b[0m Watching for config/data/script changes outside normal Vite scope...');
}

// Start only when run as a script, so tests can import the helpers.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
