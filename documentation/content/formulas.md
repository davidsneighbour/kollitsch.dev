---
title: Formulas
tags: []
created: 2027-01-01T00:00:00+07:00
updated: 2027-01-01T00:00:00+07:00
---

Posts can show mathematical formulas. Write them in LaTeX between `$$` delimiters, in `.md` and `.mdx` files.

## Authoring

Put the delimiters on their own lines for a formula that stands alone:

```markdown
$$
\cos(nx)\,\cos(my) - \cos(mx)\,\cos(ny)
$$
```

MathML sets adjacent function terms close together. Add a thin space (`\,`) between them, as in the example.

Put them inside a sentence for an inline formula:

```markdown
The amplitude is zero where $$n = m$$.
```

A single `$` is plain text, so prices and shell variables need no escape. Code spans and code blocks do not change.

The [KaTeX function list](https://katex.org/docs/supported) shows the supported LaTeX commands.

## Rendering

`src/utils/markdown-math.ts` configures `remark-math` and `rehype-katex` for the Markdown processor in `astro.config.ts`. KaTeX writes native MathML at build time. Pages load no KaTeX stylesheet, web font, or client script.

The browser draws the formula with a mathematics font of the system, so the glyphs differ between systems. The LaTeX source stays in the page as a MathML annotation.

The styles for formulas on their own line are in `.typography-reading` in `src/styles/theme.css`.

## Errors

A LaTeX error does not stop the build. The page shows the source of the formula in red, with the error message as its tooltip. Look at the rendered post after each change to a formula.
