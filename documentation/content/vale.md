---
title: Vale HTML Report
tags: []
created: 2026-09-12T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Vale prose linting has two modes: a terminal-only check for CI/quick feedback
(`lint:vale`, `lint:vale:file`, documented in [Workspace Setup](../setup/workspace.md#vale-configuration)),
and a browsable HTML report for reviewing a large batch of findings.

## Running the report

```shell
npm run report:vale:blog
```

This runs Vale against `src/content/blog`, writes the raw results to
`reports/vale/vale-blog.json`, renders a self-contained HTML report to
`reports/vale/vale-blog.html`, serves that file locally, and opens it in the
VS Code Simple Browser.

The generator lives at `src/scripts/linting/vale-report.ts`.

Older generated reports can still exist under `scratch/vale`; that directory
is not used by the current report command.

If styles referenced in `src/config/.vale.ini` (`BasedOnStyles` /
`Packages`) are missing locally, run `npm run update:pre:vale` first to sync
them.

## Reading the report

Each issue is shown as a severity badge, a `file:line:column` location that
links straight to the file in VS Code (`vscode://file`), the rule that fired,
and the message.

* **Search** — filters by any text in the location, rule, or message.
* **Severity** — filters to errors, warnings, or suggestions.
* **Top Rules** (right sidebar) — select a rule to filter the table to just
  that rule; the active rule is outlined. Use **Clear Rule** or **Reset** to
  remove the filter.

## Shared rule package

The rules come from one release of [`vale-config`](https://github.com/davidsneighbour/vale-config). `Packages` in `src/config/.vale.ini` names the exact version. The synced files are not in Git; `npm run update:pre:vale` downloads them.

The version is pinned on purpose. VS Code syncs the package at each start (`vale.valeCLI.syncOnStartup`). With a link to the latest release, a new package version changes the commit hook without a commit in this repository.

To update the package:

1. Read the release notes of `vale-config`, and look for renamed styles or rules.
2. Change the version in `Packages`, then run `npm run update:pre:vale`.
3. Update the rule names in `src/config/.vale.ini` and in Vale comments. Vale does not report a name that no longer exists.
4. Run the check in [Baseline](#baseline), and commit the version change together with the fixes.

## Rule set and tuning

`src/config/.vale.ini` enables `Vale`, `DNBWriting`, `DNBAIPatterns`, and `DNBMillennialisms` for Markdown and MDX. `DNBWriting` contains selected rules from Microsoft, Google, `alex`, `proselint`, Readability, and `write-good`, with names such as `DNBWriting.proselint-Redundancy`. Do not add the original styles: they report findings twice and bring back rules that the package leaves out.

`Vocab` lists the word list of this repository and those of the package. The setting replaces the one in the package, so it must name all of them.

Each change to the package rules has a comment in the file. The changes are in four groups:

* **A rule that requires US conventions is off.** British style uses spaced dashes (`DNBWriting.Microsoft-Dashes`).
* **Rules that flag deliberate voice choices are warnings.** Examples are "obviously", exclamation marks, "I personally", and "first of all".
* **The comparison of British and American spelling is a warning.** `DNBWriting.proselint-Spelling` compares the whole raw file, including code, so British prose with American CSS names always fails. `DNBWriting.Spelling` still reports American spelling in prose as an error.
* **Two posts have their own section.** Each has a false positive in the frontmatter `title`, where Vale comments do not work. The `**/` prefix makes a section match both relative and absolute paths.

`TokenIgnores` also skips the `<wordmark/>` element. Without this pattern, Vale joins the words around the element.

`DNBWriting.Readability-Polysyllables` lists every word of three or more syllables, and is off by default. To use it while you bring a readability score down, add `DNBWriting.Readability-Polysyllables = YES` below `BasedOnStyles` temporarily, then run:

```shell
vale --config src/config/.vale.ini --output=line --filter='.Name=="DNBWriting.Readability-Polysyllables"' path/to/index.md
```

Remove the line again before you commit.

Vale reports an alert only once when two rules give the same message at the same position. When you turn off one rule of a duplicate pair, the count of the other rule can go up.

## Commit hook

The commit hook (`.lintstagedrc.ts`) runs Vale with `--minAlertLevel=error` on each staged `.md` and `.markdown` file. If Vale finds an error, the commit stops. Warnings and suggestions are shown in the editor and in the report, but the hook does not show them and they do not block the commit.

* The hook checks only the staged files. It does not check the full content base.
* It does not check Markdown files in the repository root, except `README.md`. Root files such as `AGENTS.md`, `DESIGN.md`, and `PRODUCT.md` are not checked.
* It does not check `CHANGELOG.md` files in any folder, the generated agent definitions under `.claude/agents/`, or `.mdx` files.
* The same file selection applies to `markdownlint-cli2` and `typos`. `src/config/lint-staged/markdown-files.ts` makes the selection; the glob in `.lintstagedrc.ts` matches all `.md` and `.markdown` files.

To check a file before you commit it, run:

```shell
npm run lint:vale:file -- --minAlertLevel=error path/to/file.md
```

## Baseline

The accepted baseline is no errors in any file that the commit hook checks. Warnings and suggestions are review aids, not a gate.

On 23 December 2026, a full run against `src/content/blog` reported 12 errors, 9,876 warnings, and 919 suggestions in 203 files. All errors are in `.mdx` files, which the hook does not check:

<!-- vale DNBWriting.Spelling = NO -->
* `2023/pantones-color-of-the-year-peach-fuzz-in-css/index.mdx` and `2025/kurzschnitte-ii-10/index.mdx` (`DNBWriting.Spelling`): American `color` in the `Color of the Year` branding and in CSS colour tool names. This is intentional.
* `2024/kurzschnitte-ii-8/index.mdx` (`DNBWriting.Spelling`): "Kurzschnitte II's" in the frontmatter.
* `2024/swiss-made-2069/index.mdx` (`DNBWriting.Microsoft-Plurals`): the alert is in the frontmatter `title`, and a title change also changes the social image.
* `2025/kurzschnitte-ii-10/index.mdx` (`DNBWriting.proselint-Illogic`): the phrase "much-needed gap".
<!-- vale DNBWriting.Spelling = YES -->

To check the baseline, run:

```shell
npm run lint:vale:file -- --minAlertLevel=error src/content/blog documentation
```

Vale comments (`<!-- vale Rule.Name = NO -->`) work in `.md` files. In `.mdx` files with the current set-up, `{/* vale ... */}` comments have no effect.

For a new error outside this list, fix the text, add a real term to `src/config/vale/config/vocabularies/kollitsch-dev/accept.txt`, or tune the rule in `src/config/.vale.ini` with a comment that gives the reason.
