# Dev server

Read this before you start, use, restart, or stop the Astro dev server or any other local HTTP server. `AGENTS.md` makes this procedure mandatory.

## Ports and address

- Port `4321` is the Astro dev server. Port `4322` is the documentation server.
- The dev server binds to `192.168.1.201` (`server.host` in `astro.config.ts`), not to `localhost`. Send requests to `https://192.168.1.201:4321/`.
- Other preview servers, Playwright `webServer` processes, and temporary HTTP servers use a port from `4400` to `4499`.

## Who owns a server

- **The user's server:** every server you did not start yourself. This includes a server that appears while you work. The user may start, stop, or restart `npm run dev` at any time.
- **Your server:** a server you started in this task. Note its PID when it listens.

Never stop, kill, or replace the user's server. Do not run `npx astro dev stop` or `npx astro dev --force`: they act on whatever server holds Astro's lock file (`.astro/dev.json`), which can belong to another session. Stop your own server by its PID.

## Find out what is running

Check the port, not `npx astro dev status`. The server from `npm run dev` runs with `--ignore-lock`, so `astro dev status` does not see it.

```bash
ss -ltnp 'sport = :4321'
```

A `LISTEN` line means a server runs, and `pid=` gives its process id. Only the header line means none does. The exit code is `0` in both cases. Remember the result, because the end of the task depends on it.

## Lifecycle

### A server already runs on 4321

1. Use it for the work. Do not start a second Astro dev server on the default port.
2. Restart it only when the work needs a restart, for example after a change to `astro.config.ts`, `package.json`, or `.env`, or when the server shows stale state. The supervisor (`npm run dev`, see `documentation/development/dev-server.md`) already restarts after most of these changes, so check first whether it did.
   - Server from `npm run dev` (a `node src/scripts/webserver.ts` process runs): run `touch RESTART`. The supervisor restarts the Astro and documentation servers within a few seconds. Wait until port `4321` listens again. For stale Vite state, run `npm run clean:dev-cache` first.
   - Any other server: do not restart it. Tell the user that it needs a restart.
3. Leave it running when the work is done.

### No server runs on 4321

1. Start one with `npx astro dev --background`. In an agent environment, Astro moves `npx astro dev` to the background on its own and writes its output to `.astro/dev.log`.
2. Note the PID from `ss -ltnp 'sport = :4321'`.
3. Do the work.
4. When the work is done, stop it with `kill <pid>`, but only if the same PID still listens on `4321`.

### A separate server for the task

When the work needs its own server (for example `astro preview` of a build, or a temporary HTTP server), start it on a free port from `4400` to `4499`, do the work, and stop it by its process id (find it with `ss -ltnp | grep :<port>`, then `kill <pid>`). Playwright starts and stops its own `webServer` on port `4400`.

## When the server changes during the work

When a request fails or the server seems gone, check the port again before you act. Do not start or stop anything blindly.

- **Your server is gone, and another PID listens on `4321`:** the user started `npm run dev`. The supervisor claims the port and stops what holds it. Use the new server. It is the user's server now, so leave it running at the end.
- **Your server is gone, and nothing listens on `4321`:** find out why first. Check whether the user is starting the supervisor (`pgrep -af 'webserver.ts'`), and read the end of `.astro/dev.log` for an error.
  - An error that your change caused (for example a syntax or configuration error): fix it, then start the server again.
  - No error: assume that the user stopped it. Start it once more if the work still needs it, and say so in the summary. If it stops again, do not start it a third time; ask the user.
- **The user's server is gone:** the user may be restarting it. Wait about 15 seconds and check again. If it is still gone and the work needs a server, start your own as in "No server runs on 4321". If the user's server comes back, it replaces yours.
- **An Astro server listens on `4323` or higher, or several Astro processes run:** these are probably orphans from earlier restarts. Do not stop processes you did not start. Give their PIDs and ports in the summary.

## Reporting

In the final summary, say which case applied in one short line: the existing server was used (and restarted, if it was), or a server was started and stopped. Also report a server that disappeared or appeared during the work, and any orphaned Astro processes.
