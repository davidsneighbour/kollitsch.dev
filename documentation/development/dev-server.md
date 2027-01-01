# Dev server supervisor

`npm run dev` runs `src/scripts/webserver.ts`. This supervisor starts and watches two servers:

- the Astro dev server on port `4321` (`https://192.168.1.201:4321/`),
- the [documentation server](documentation-server.md) on port `4322`.

It restarts a server when it crashes, and restarts the Astro dev server when a file changes that Astro and Vite do not reload themselves.

## Start-up

The supervisor claims ports `4321` and `4322` before it starts the servers: it stops any process that holds them, including a dev server that an agent started. A server started with `npm run dev` always gets the default ports.

It does not stop servers on other ports.

## How the Astro server runs

The supervisor runs `node node_modules/astro/bin/astro.mjs dev --port 4321 --ignore-lock` directly, not through `npx`:

- A signal from the supervisor reaches the Astro process. Through `npx`, the chain `npm exec`, `sh`, and `node` left Astro running as an orphan after a restart, so the next instance moved to port `4323`.
- `--ignore-lock` keeps the server out of Astro's lock file (`.astro/dev.json`). `astro dev stop`, `astro dev --force`, and `astro dev status` do not see it, so an agent or another terminal cannot stop it with these commands. Check the port instead: `ss -ltnp 'sport = :4321'`.
- `--ignore-lock` also keeps Astro in the foreground when it runs inside an agent environment. Without it, Astro moves itself to the background there, and the supervisor sees an exit.

## What causes a restart

| Event | Restart |
| :-- | :-- |
| Change to an existing file below `src/` | No. Vite reloads it. |
| New `.ts`, `.tsx`, `.astro`, `.css`, `.js`, or `.mjs` file below `src/` | Yes. Vite sometimes misses additions. |
| New content entry in `src/content/blog/` or `src/content/tags/` | No. Astro picks it up. |
| Any change in `src/data/`, `src/config/`, or `src/scripts/build/` | Yes. |
| Change to a file that `astro.config.ts` imports from `src/utils/` (`markdown-math.ts`, `markdown-typography.ts`, `rehype-archive-links.ts`, `rehype-heading-anchors.ts`) | Yes. |
| Change to `astro.config.ts`, `ec.config.mjs`, `tsconfig.json`, `biome.jsonc`, `package.json`, `.env`, `.env.*`, `tailwind.config.*`, or `postcss.config.*` | Yes. |
| `touch RESTART` in the project root | Yes, both servers. |

The supervisor ignores temporary files that editors and agents write while they save a file (for example `file.ts.tmp.123.abc`, `file.ts~`, or `.file.ts.swp`). Without this filter, every save by an agent counted as a new file and restarted the server. It also ignores `node_modules/`, `.astro/`, `dist/`, `src/content/_generated/`, `public/images/social/`, and gitignored paths below `src/`.

The rules are in `restartReason()` in `src/scripts/webserver.ts` and covered by `src/scripts/webserver.test.ts`. `chokidar` 4 and later do not expand globs, so the rules use plain paths, prefixes, and extensions.

## Restarts and shutdown

- A restart sends `SIGTERM` to the old process and starts the new one after the old one exits. If the old process still runs after 5 seconds, it gets `SIGKILL`.
- `Ctrl+C` (or `SIGTERM` to the supervisor) stops both servers. A server that still runs after 5 seconds gets `SIGKILL` before the supervisor exits, so no orphan stays behind.
- After 5 crashes in 15 seconds, the supervisor stops and sends a desktop notification. Start it again with `npm run dev`.

## Agents and the dev server

Agents follow `.agents/references/dev-server.md`. In short: an agent uses a server it did not start, never stops it, and restarts it only with `touch RESTART`. You can start, stop, or restart `npm run dev` at any time while an agent works.
