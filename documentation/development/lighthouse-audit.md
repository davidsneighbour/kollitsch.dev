---
title: Daily Lighthouse audit
tags: []
created: 2026-12-12T00:00:00+07:00
updated: 2026-12-12T00:00:00+07:00
---

The workflow `.github/workflows/lighthouse.yml` audits the live site every day with Lighthouse. It runs [`src/scripts/linting/lighthouse-ci.ts`](../../src/scripts/linting/lighthouse-ci.ts), which audits the mobile and the desktop profile from `src/config/lighthouse/`, uploads the JSON reports as a workflow artifact, and appends the scores to `src/data/lighthouse/history.json` on the `ci/lighthouse` branch. A scheduled run is skipped when `HEAD` is the commit of the last audit. A manual run always audits.

## Options

```bash
node src/scripts/linting/lighthouse-ci.ts [--url=<url>] [--chrome-attempts=<n>] [--chrome-timeout=<seconds>]
```

| Option | Default | Description |
| :--- | :--- | :--- |
| `--url` | `LH_URL`, then `https://kollitsch.dev/` | The page to audit. |
| `--chrome-attempts` | `3` | How often the script tries to start headless Chrome for each profile. |
| `--chrome-timeout` | `60` | Seconds to wait for Chrome's debug port on each attempt. |

The script appends to the local `src/data/lighthouse/history.json` too. Restore that file after a local test run.

## Chrome start

Headless Chrome on a GitHub runner sometimes does not open its debug port, and `chrome-launcher` then fails with `waiting for dynamic debugging port in chrome-err.log`. The helper [`src/scripts/linting/chrome-launch.ts`](../../src/scripts/linting/chrome-launch.ts) handles this:

- It waits up to `--chrome-timeout` seconds instead of the `chrome-launcher` default of 25 seconds.
- Each attempt uses its own temporary profile folder. After a failed attempt, the helper prints the end of `chrome-err.log` from that folder to the workflow log, kills the Chrome processes that `chrome-launcher` started, removes the folder, and tries again.
- When all attempts fail, the script exits with an error.

The helper reads `chrome-err.log` itself because the `chrome-launcher` option `logLevel: 'error'` prints nothing: `lighthouse-logger` enables `-LH:*, LH:*:error`, and `debug` applies the excluded pattern first.

The local scripts `lighthouse-run.ts` and `lighthouse-audit.ts` do not use the helper. They run while someone watches them, so a failed start can be repeated by hand.
