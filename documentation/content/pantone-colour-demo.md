---
title: Pantone colour demonstration
tags: []
created: 2026-12-07T12:00:00+07:00
updated: 2026-12-07T12:00:00+07:00
---

The article at `src/content/blog/2026/pantone-is-not-a-hex-code/index.mdx` uses the existing [CodePlayground](../components/content/sourcecode/code-playground.md) with an article-specific example in `examples/aqua-splash/`. Its route is `/blog/2026/pantone-is-not-a-hex-code/`.

## Colour provenance

Pantone's announcement identifies Aqua Splash as its 2027 selection and is dated 1 December 2026. The article links directly to the announcement, the cotton colour finder, and the technical references. Sources were checked on 7 December 2026.

`#85CED1` is the third-party sRGB approximation published by Colorxs. Pantone's public colour finder hides its numeric colour fields. No physical sample or licensed Pantone measurement data was checked. The article preserves this distinction and does not claim that Aqua Splash lies outside sRGB. RGB values are decoded from HEX; HSL values are calculated from those RGB channels and rounded to two decimal places.

## Example behaviour

Three fixed swatches show HEX, RGB, and rounded HSL notation. A fourth shows an illustrative RGB lighting simulation. Brightness scales the encoded RGB channels by a percentage. Warmth adds to red and subtracts from blue before scaling; negative warmth reverses the shift. Each channel is rounded and clipped to 0-255.

The example does not model spectra, cotton, or colour temperature in kelvin. The warning appears in the article, the playground description, and the preview itself. Captions sit outside the coloured swatches, so the adjustable colour is never used as a text background. The example has no animation.

The swatches have fixed colours in both themes. The page around them follows the site theme. Article prose inherits the reading typography. No shared component, schema, dependency, or site colour token is changed. The existing playground provides editable source, keyboard controls, settings links, reset, and the static source fallback.

## Checks

The co-located `examples/aqua-splash/index.test.ts` validates the example with the shared playground schema and checks neutral output, warm and cool settings, and clipping. Run it with `npx vitest run src/content/blog/2026/pantone-is-not-a-hex-code/examples/aqua-splash/index.test.ts`. The full suite and `npx astro check` cover integration with the existing site.
