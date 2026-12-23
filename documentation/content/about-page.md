---
title: About page
tags: []
created: 2026-12-23T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

The page `/about/` introduces the site owner. Its order is: who he is, what he offers, how he got here, and why to come back. The visual rules are in the "About Page" section of `DESIGN.md`.

## File locations

| Part | File |
| --- | --- |
| Text | `src/pages/about.md` |
| Layout with the portrait | `src/layouts/ContentPageAbout.astro` |
| Portrait | `src/assets/images/patrick-kollitsch.png` (also in the footer) |
| Social image | `public/images/social/pages/about.jpg`, configured in `src/utils/social-image/pages.ts` |
| Structured data | `src/components/seo/schema/ProfilePage.astro` |
| Tests | `src/layouts/ContentPageAbout.test.ts` |

## Links

The page gives each reader a next step: the offer ends with a link to `/connect/`, and the last section links to three posts, `/blog/`, `/tags/`, and the RSS feed. The page ends with a second link to `/connect/` and the usual reply time, which must agree with the text on `/connect/`. Link only to published posts.

## Dates

The first day online is 6 October 1994. The post `/blog/2021/another-new-beginning/` tells the longer story and must give the same year. The social image and the page description repeat the date.
