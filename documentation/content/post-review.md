---
title: Post review skill
tags: []
created: 2026-10-11T00:00:00+07:00
updated: 2026-12-12T00:00:00+07:00
---

The repository-local `kdev-postreview` skill supports review, editing, and publication preparation for one post or an explicit batch. Its [entry point](../../.agents/skills/kdev-postreview/SKILL.md) handles selection, instruction discovery, edits, validation, and reporting. Individual verification definitions live under `checks/`; detailed editing procedures remain under `resources/`.

## Selection

```text
$kdev-postreview review example checks=links,orthography
$kdev-postreview edit example checks=tags,seo
$kdev-postreview review example scopes=frontmatter,language
$kdev-postreview publish example
```

These are agent instructions, not shell commands. [The registry](../../.agents/skills/kdev-postreview/checks/index.md) defines stable IDs, scopes, and presets. Explicit checks replace the default review preset. Publishing adds all publish checks. Mandatory repository checks and cover migration after an edit cannot be disabled through selection.

Review leaves content unchanged. Edit permits requested corrections. Publish distinguishes preparation, draft changes, commit/push, and deployment; deployment needs user authority. Link fixes retain the existing item-level interactive decision workflow. Checks use `PASS`, `FAIL`, `BLOCKED`, or `SKIPPED`, keeping warning severity and coverage separate from status. Missing tools or render evidence cannot establish readiness.

## Extending

Copy [the template](../../.agents/skills/kdev-postreview/resources/check-template.md) to `checks/{id}.md`. Define purpose, input, verify, method, output, pass/fail, and remediation under [the contract](../../.agents/skills/kdev-postreview/resources/check-contract.md). Register the ID and relevant scopes, reuse existing validators, and keep substantial mutation procedures in `resources/`. No second lint framework is required.

## Validation tools

* `node src/scripts/linting/lint-frontmatter.ts [--soft] [FILE|DIR ...]` checks frontmatter against `blogSchema` and lists every issue of a post at once. Without a target, it checks all blog posts. With targets, it checks only those `.md` or `.mdx` files, or the files below those directories. It exits 1 for invalid frontmatter and 2 for a target that does not exist or is not Markdown. `--soft` always exits 0, so it is not a passing gate. It does not run the collection-level `sourcecode.*.icon` check; `npx astro check` and the build do.
* `node src/scripts/linting/lint-descriptions.ts [FILE|DIR ...]` checks the `description` frontmatter. Without a target, it checks all of `src/content`, including tag files. It uses the same target rules and exit code 2 as the frontmatter script.
* `POST=<post> npx playwright test --tsconfig ./tsconfig.playwright.json src/test/content/post-render.spec.ts` checks the rendered page of one post on the Playwright dev server. `POST` takes a post id (`2026/my-post`), a route (`/blog/2026/my-post/`), or a source path. Without `POST`, it checks the first post on `/blog/`, so the normal e2e suite runs it too. It compares the page with the source file:
  * the route returns 200;
  * every in-page anchor has a target;
  * local links return less than 400, and their anchors exist on the target page;
  * local images and videos load;
  * the page has one canonical URL, and it and `og:url` equal the production URL of the post;
  * robots is `index, follow`, or `noindex, nofollow, noarchive` for a draft;
  * the meta, Open Graph, and Twitter descriptions are the same, and the Markdown alternate route exists;
  * all `twitter:*` tags use the `name` attribute, `twitter:card` is `summary_large_image`, and `twitter:title` equals `og:title`;
  * `og:image` and `twitter:image` use the generated post image, not the default, and the image loads;
  * the page has one valid `BlogPosting` block with the rendered title, the source description, and a publication date.

## Description length

The repository has two description ranges, and both are deliberate:

* `lint-descriptions.ts` warns when a description is outside 110-160 characters. It fails only for a missing or empty description.
* The `kdev-postreview` skill uses 140-160 characters as its editorial target for new or edited descriptions, with 160 as the maximum.

The schema requires a non-empty description and does not check its length. Missing or empty summaries fall back to descriptions; a separate summary is optional.

## Current verification limits

* The rendered checks use the dev server. They show the working tree, not the live site or a production build.
* Vale file checks provide prose findings; repository-wide and hook checks use `--no-exit`. Inspect findings instead of assuming exit zero means clean prose. Typos is the hook spelling tool; `cspell` remains a separate existing script.
* Lychee accepts 429, uses caching and exclusions, resolves root-relative URLs against production, and does not see links that only exist in the rendered page. Use it for external links and the rendered checks for local routes, anchors, and media.
* Commit hooks fetch media thumbnails and generate/stage social images. Inspect these artefacts before committing. Type checking alone does not prove page rendering or live publication.

Use the executable schema and consumers when the general frontmatter index is outdated; do not copy that index into the skill. The skill removes speculative command examples and an incomplete duplicate field registry. Add new rendered or metadata checks to the existing tools instead of adding overlapping validators.
