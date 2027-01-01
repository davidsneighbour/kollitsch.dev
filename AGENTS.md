# AGENTS.md — Core Rules

This file is the single onboarding document for every AI assistant working in this repository (Claude, Codex, Copilot, or any other agent). Read it before doing anything else. Do not add tool-specific entry files such as `CLAUDE.md`: Claude Code and Codex read this file directly, and a project `CLAUDE.md` would stop Claude Code from using it.

## Protected project rules

`AGENTS.md`, `DESIGN.md`, and all files under `.agents/instructions/` define binding rules for this project.

- Treat every applicable rule in these files as mandatory. Do not silently override, ignore, reinterpret, or weaken a rule because a user request conflicts with it.
- Each conflicting rule requires separate, explicit user confirmation before it may be violated. A confirmation covers only that rule and that change; it does not create a general exception. Do not combine several rule conflicts into one approval request.
- When the user confirms a change that contradicts a rule, update the relevant documentation or instruction in the same change so the written rules match the approved behaviour.

## Project overview

Personal website at [KOLLITSCH.dev*](https://kollitsch.dev): a digital garden, blog, and web development reference. Astro 7 (static output), Tailwind CSS 4, TypeScript, and React for a few UI components. Deployed locally to Cloudflare Workers Static Assets with the Cloudflare CLI (`cf`).

RFC 2119 keywords (such as MUST, SHOULD, and MAY) in this repository's documentation carry their standard meanings.

## Instructions, references, and skills

All project-specific agent assets live under `.agents/`.

- `.agents/instructions/`: behavioural rules, each scoped by an `applyTo` glob in its frontmatter. List the scopes with `grep -H '^applyTo:' .agents/instructions/*.md`, then read and apply every file whose `applyTo` matches the files you work on. Applicable instructions are mandatory.
- `.agents/references/`: task knowledge without `applyTo`. Scoped instructions point to the references for their files. Read these when the task needs them:
  - `architecture.md`: orientation, directory layout, content collections, styling system, files for common tasks.
  - `build-and-deploy.md`: build pipeline, OG images, environment variables, Cloudflare hosting, deployment, workflows.
  - `dev-server.md`: before you start, use, or stop the Astro dev server or any other local HTTP server.
  - `issue-and-commit-workflow.md`: before creating or updating an issue, and before committing.
  - `keyboard-shortcuts-tinykeys.md`: adding or changing a keyboard shortcut.
- `.agents/skills/`: tracked `kdev-*` skills (`kdev-kurzschnitte` for Kurzschnitte link-collection posts, `kdev-postreview` for reviewing one blog post, `kdev-maintenance` for a read-only check of branches, Dependabot, and GitHub Actions); skills installed with `npm run skills:add` are gitignored. `.claude/skills` and `.codex/skills` are symlinks to it; edit skills only under `.agents/skills/`. A project skill takes precedence over a global skill with the same name.
- Tool-local configuration such as `.claude/settings*.json` is gitignored machine configuration, not shared project policy.

If several instructions apply, the most specific scope wins, but no instruction may weaken or contradict this file.

The user's global agent instructions (for example `~/.claude/CLAUDE.md`) cover general communication and working style; this file does not repeat them. If a rule here conflicts with a global rule, ask the user. The global rule wins unless the project rule is specific to this project.

## Know conventions before editing

- Before creating or changing files, read the applicable scoped instructions and identify the relevant checks in `.lintstagedrc.ts` and the package scripts. Read their maintained rule sources before editing: for example `.ls-lint.yml` for new filenames, `biome.jsonc` for formatting, and `src/config/.markdownlint.jsonc` for Markdown. Read only configurations relevant to the intended files. Checks are compliance gates, not a substitute for learning the conventions.
- If a check reveals an established convention missing from the instructions, verify the rule and its scope against the maintained configuration, then add concise, actionable guidance to the appropriate scoped instruction in the same change, before finishing the task. Include the configuration path. Merge with an existing rule where possible; create a narrowly scoped instruction only when no suitable owner exists.
- If the convention was already documented, correct the missed reading or compliance step instead of adding duplicate instructions. Do not describe an established rule as an unexpected new requirement.
- Do not turn transient tool failures, environment limits, generated-file noise, or upstream bugs into repository conventions. Do not weaken, disable, or bypass checks to avoid documenting or following a real rule. Keep universal coordination here and per-file details in `.agents/instructions/`.

## Global constraints

- Use strict British English and metric units.
- Do not use emojis or typographic (curly) quotes in repository files.
- Use backticks for paths, commands, file names, package names, and identifiers.
- Previously established preferences are binding defaults. Do not re-question established conventions.
- Never expose internal reasoning, chain-of-thought, or meta-commentary.

## When to refuse

Refuse, briefly and neutrally, if a request violates established rules or locked decisions, requires speculation presented as fact, or demands hidden reasoning.

## Design system

`DESIGN.md` is the single source of truth for visual design. Read it first for any decision about colour, typography, spacing, radius, elevation, animation, or component styling. Do not use design values from memory. The rules for changing design values are in `.agents/instructions/design-system.instructions.md`.

## Task tracking

GitHub Issues are the source of truth for actionable work. `PROJECT.md`, `TODO.md`, and `RESUME.md` are gitignored and local-only.

- Before larger work (issue-sized tasks, the first project task in a conversation), use the `resume-interrupted-work` skill when available. At minimum, if `RESUME.md` exists, read it, resolve or explicitly abandon that work, and delete `RESUME.md` before unrelated work.
- `PROJECT.md` is generated by the `project-task-triage` skill. Read it if useful; do not edit it unless the user says so.
- `TODO.md` is an append-only inbox: add entries, never remove or rewrite existing ones unless the user says so. When you find deferred or out-of-scope work and cannot open an issue, add it here, prefixed `[P0]` (blocking) to `[P3]` (nice to have) or `[IDEA]`; unlabelled items count as `P3`.

## Commits and documentation

This repository is a single-developer project.

- Work on each content draft in its own `content/<draft-slug>` branch. Keep the draft, its examples, tests, and supporting documentation together on that branch. Preserve unfinished drafts in their own checkouts before starting another draft. Do not merge or publish a draft unless requested.
- For work outside content drafts, commit directly to `main`. Do not create branches or pull requests unless asked, and never create merge commits; rebase or squash. Do not comment on working on `main`.
- Every committed AI-assisted change references a GitHub issue (`Closes #123` when it fully resolves it, `Refs #123` otherwise). A resolved issue MUST be closed: at least through `Closes #123` in the resolving commit message, otherwise with `gh issue close` and a comment that gives the commit or reason. When work starts from a plan with no issue, create the issue at the start, not at commit time. Read `.agents/references/issue-and-commit-workflow.md` before creating issues or committing.
- When a task is finished and validated (`npm test`, `npx astro check`, and lint-staged pass), commit and push to `main` without waiting to be asked, except for content drafts. Commit validated content drafts on their own `content/*` branch; do not merge or publish them unless requested. Do not push partial or unvalidated work. Commit validated config and content edits too, even small ones; uncommitted changes are not durable.
- Every feature has documentation in `documentation/`. Keep it describing the current state, not a history of changes.
- Give issues, pull requests, and commits as full GitHub URLs in chat.

## Security alerts

Fix Dependabot alerts and `npm audit` findings with package updates or `overrides` (see the `package-json` instruction). Every finding that cannot be fixed gets an open GitHub issue labelled `prio:high`.

## Scratch directory

`scratch/` is a gitignored directory for notes, prompts, plans, and one-off scripts that are useful later or elsewhere but must not be committed.

- Create a scratch file only when its content is useful outside the current task; one piece of work per file.
- Never modify a file in `scratch/` unless the instruction names its full path.
- If a referenced filename exists only under `scratch/`, ask: "Did you mean `scratch/<filename>`? Or should I look elsewhere?" and wait for the answer.

## Commands

```bash
npm run dev               # Astro dev server (https://192.168.1.201:4321) and documentation server (http://192.168.1.201:4322), auto-restarting
npm run check             # Type checks without building
npm test                  # Vitest unit tests (no API keys needed)
npm run test:e2e          # All Playwright e2e tests (about 5 minutes)
npm run test:e2e:release  # Playwright e2e tests that a release needs
npm run biome:check       # Lint and format check (biome:lint fixes)
npm run lint:markdown     # markdownlint on blog posts
npm run lint:styles       # stylelint on src/styles
npm run create:blog       # Scaffold a new blog post
node src/scripts/<file>.ts  # Run a TypeScript script (native type stripping)
```

Build and deploy commands are in `.agents/references/build-and-deploy.md`. Do not run `npm run build` in sandboxed environments without API tokens; use `npm run check`.

## Validation

- `npm test` MUST pass after every change. Fix the source, not the test.
- Add a co-located unit test whenever you change observable behaviour.
- The word `visible` means visible to the human eye. Before reporting a visual change as working, confirm it in a real screenshot or live view, not only through DOM presence, computed opacity, or script-read pixels.
- When a check fails unexpectedly, read `documentation/development/known-false-positives.md` before re-diagnosing. Treat a failure as a real regression unless it is documented there; add a new entry only with hard evidence (computed values, screenshots, rasterised pixels) and a tracking issue, and never disable a check without that evidence.

## Dev server

Before a task that needs the Astro dev server, check whether a server already listens on port `4321`. Every server you did not start belongs to the user, even one that appears while you work: use it, restart it only with `touch RESTART` when the work requires a restart, and MUST NOT stop it. The user may start, stop, or restart it at any time. If none runs, start one and MUST stop it by its PID when the work is done. If your server stops during the work, find out why before you start it again. A separate server for the task uses a port from `4400` to `4499` and MUST be stopped afterwards. Follow the procedure and port rules in `.agents/references/dev-server.md` every time.
