# Markdown

## Purpose

Verify Markdown structure, accessibility-related markup, and configured source conventions.

## Input

`src/config/.markdownlint.jsonc`, installed custom rules, `documentation/content/command-transcripts.md`, and post source.

## Verify

Heading hierarchy/sentence case, code fence language, list structure, allowed HTML, informative links, and image `alt` text under configured rules. In new posts and drafts, each command with output follows "Commands and their output" in `.agents/instructions/content-blog.instructions.md`: a command fence directly followed by a `text` fence.

## Method

Run `npx --no-install markdownlint-cli2 --config src/config/.markdownlint.jsonc "POST_PATH"`. Use the local executable and explicit path; do not append a post path to `lint:markdown`, which already scans the archive. Read every code fence for command and output pairs, because markdownlint does not detect them: look for prose or comments between the two fences, output without its command, and unrelated `text` fences that directly follow a command. Check MDX import/component structure manually and render when needed.

## Output

Rule IDs/locations, source versus rendered coverage, and exact invocation.

## Pass/fail

Configured lint or binding markup violations fail. A separated command and output pair fails in a new post or draft; in a published post, report it as information only. Missing dependencies or required render evidence block.

## Remediation

Apply focused corrections only; join a separated pair by moving the prose, and keep its information; avoid whole-repository automatic fixes and arbitrary changes to prose line wrapping. Do not disable rules to fit an unapproved component.
