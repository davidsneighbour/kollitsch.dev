# SEO

## Purpose

Review descriptions, summaries, and metadata consumed by the page head.

## Input

`src/content/blog-schema.ts`, `src/scripts/linting/lint-descriptions.ts`, `src/components/layout/head/Head.astro`, `src/utils/opengraph.ts`, `src/components/seo/schema/BlogPosting.astro`, and `src/test/content/post-render.spec.ts`.

## Verify

Non-empty, accurate description; the skill editorial maximum is 160 characters, with 140-160 preferred and key detail early. An optional summary may fall back to description; do not require a distinct summary. Inspect canonical, robots, social-image, and structured-data inputs without inventing new frontmatter SEO keys.

## Method

Count the trimmed description on the selected post, and run `node src/scripts/linting/lint-descriptions.ts POST_PATH`. The script warns outside 110-160 without failing on length. The two ranges are deliberate: 110-160 is the repository warning range, and 140-160 is this skill's editorial target for new or edited descriptions (see `documentation/content/post-review.md`). Report the script warning and the editorial result separately. When rendered metadata is requested or publishing, run `POST=<post> npx playwright test --tsconfig ./tsconfig.playwright.json src/test/content/post-render.spec.ts`; it checks canonical URL, robots, social image, descriptions, and `BlogPosting` structured data against the source. If the spec fails or did not run, rendered metadata is blocked.

## Output

Description length, summary/fallback, factual fit, canonical/robots/social/schema evidence, and warning versus editorial failure.

## Pass/fail

Missing description or a description over the skill maximum fails; outside the preferred range warns. Missing optional summary passes. Unverified required rendered metadata blocks.

## Remediation

Generate only from the complete post using `../resources/metadata-generation.md`. Do not add keywords or facts. Do not change shared head components during post review.
