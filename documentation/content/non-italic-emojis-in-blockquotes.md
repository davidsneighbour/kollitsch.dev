# Upright emoji quotation example

The draft in `src/content/blog/2026/non-italic-emojis-in-blockquotes/index.mdx` uses the existing `CodePlayground` component. Its `emoji-quotes` example compares untreated italic quotations, disabled synthetic italics and a local font alias restricted by Unicode ranges.

The controls change the shared quotation and toggle italics. The script assigns text through `textContent`, so entered markup stays text. Unicode escapes keep the authored state file ASCII while retaining complete sequences in the preview. No fonts are downloaded, no text nodes are wrapped and no global typography rules change.

The font alias advertises an upright local font as an italic face. Its broad ranges are illustrative and cannot identify every emoji sequence. Rendering depends on the browser and installed fonts; an untreated quote may already have upright emojis. The article mentions a `rehype` transform without implementing it.

Run `npm test` for the co-located example checks and the project suite. Inspect the playground on the intended platforms before making claims about visual differences.
