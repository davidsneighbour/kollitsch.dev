---
title: Site title animations
tags: []
created: 2026-07-28T00:00:00+07:00
updated: 2026-12-11T00:00:00+07:00
---

The large site title (the brand combination mark) has three animated behaviours: a pointer-hover reveal of the header photo behind the logo, a scroll-exit fade of the whole header, and a scroll-linked hand-over of the logo to the brand in the sticky navigation (the navigation brand travels from the large logo's place and size to its own). All are decorative and all are reduced under `prefers-reduced-motion: reduce`.

The logo itself never animates per glyph and is never filled with the photo. On hover it turns primary green as a whole and then stays as a faint imprint blended into the photo (`mix-blend-mode: screen`), the only approved exception to the brand rules against primary colour on the surname, extension, and brackets, and against effects on the logo. The photo fill and the per-letter shatter were removed on 26 November 2026 with the new brand identity (issue #2256).

See [SiteTitle](../components/layout/header/title/site-title.md) for timings, props, and the reduced-motion behaviour, and [Header](../components/layout/header/header.md) for the hand-over measurement.
