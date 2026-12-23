# Upright emoji quotation example

The draft in `src/content/blog/2026/non-italic-emojis-in-blockquotes/index.mdx` uses the existing `CodePlayground` component. Its `emoji-quotes` example compares untreated italic quotations, disabled synthetic italics and a local font alias restricted by Unicode ranges.

The controls change the shared quotation and toggle italics. The script assigns text through `textContent`, so entered markup stays text. Unicode escapes keep the authored state file ASCII while retaining complete sequences in the preview. No fonts are downloaded, no text nodes are wrapped and no global typography rules change.

The font alias declares an upright local font as an italic face, so the browser does not slant it. It leaves font synthesis on: a text font without an italic keeps its slanted words, while the emojis stay upright. Its ranges are illustrative and cannot identify every emoji sequence. Rendering depends on the browser and the installed fonts. Chrome 159 and Firefox 162 on Ubuntu with `Noto Color Emoji` slant the untreated emojis and keep both treated versions upright.

The cover `src/assets/images/postimages/postimage-for-non-italic-emojis-in-blockquotes.png` is a Chrome rendering of the quotation without and with `font-synthesis-style: none`.

Run `npm test` for the co-located example checks and the project suite. Inspect the playground on the intended platforms before making claims about visual differences.
