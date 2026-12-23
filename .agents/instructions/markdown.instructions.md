---
applyTo: "**/*.{md,mdx}"
---

# Markdown conventions

- Read the applicable Markdown checks in `.lintstagedrc.ts` and their rule sources before writing: `src/config/.markdownlint.jsonc`, `src/config/.vale.ini`, and `src/config/typos.toml`. Rules enabled by default still apply when they are not listed individually in the configuration.
- The commit hook lints staged Markdown files in folders and `README.md` in the repository root. It skips other root files (such as `AGENTS.md` and `DESIGN.md`), `CHANGELOG.md` files, and `.claude/agents/` (`src/config/lint-staged/markdown-files.ts`).
- A linted staged `.md` or `.markdown` file MUST have no Vale errors (`vale --config src/config/.vale.ini --minAlertLevel=error`); the commit hook stops the commit otherwise. Fix the text, add a real term to `src/config/vale/config/vocabularies/kollitsch-dev/accept.txt`, or tune the rule in `src/config/.vale.ini` with a comment. See `documentation/content/vale.md`.
- Vale rule names start with `DNBWriting.`, `DNBAIPatterns.`, or `DNBMillennialisms.` (`src/config/.vale.ini`). Rules from other packages have the form `DNBWriting.proselint-Spelling`. A Vale comment or override with an older name, such as `DNB.Spelling` or `proselint.Spelling`, has no effect and gives no warning.
- American spelling in prose is an error (`DNBWriting.Spelling`). Put CSS properties and other code with American spelling in backticks.
- Use one blank line between prose blocks, headings, and lists. Do not leave consecutive blank lines outside code blocks (`MD012` in the Markdown lint configuration). The prose line-length rule is disabled (`MD013`); preserve logical paragraphs rather than adding fixed-width wrapping.
- When a Markdown check exposes another undocumented repository convention, follow `AGENTS.md`'s convention-capture rule and record it in the narrowest applicable instruction, without copying the whole checker configuration.
