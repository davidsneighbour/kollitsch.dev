---
title: ProfilePage
tags: []
created: 2026-12-23T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

Emits `schema.org` `ProfilePage` JSON-LD structured data with a `Person` for the about page.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/seo/schema/ProfilePage.astro` |
| Data | `src/data/setup.json` (site, author, and social networks), `src/data/socialspec.ts` (names, place, and avatar) |
| Tests | `src/components/seo/schema/ProfilePage.test.ts` |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `description` | `string` | site description | Summary of the page and the person |
| `jobTitle` | `string` | `Web developer` | Job title of the person |
| `path` | `string` | `/about/` | Route of the profile page |
| `title` | `string` | `About Patrick Kollitsch` | Page title |

## Usage

```astro
---
import ProfilePageSchema from '@components/seo/schema/ProfilePage.astro';
---

<ProfilePageSchema title={frontmatter.title} description={frontmatter.description} />
```

## Behaviour

This component has no client-side behaviour. `sameAs` lists the networks with `show.connect` in `src/data/setup.json`, because these are personal profiles. Groups and chat invitations do not identify a person. The data MUST NOT contain an email address or a telephone number.
