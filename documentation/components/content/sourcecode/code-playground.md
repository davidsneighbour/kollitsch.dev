---
title: CodePlayground
tags: []
created: 2026-11-06T10:00:00+07:00
updated: 2027-01-01T21:30:00+07:00
---

Embeds an editable HTML, CSS, and JavaScript example in a blog post, with a live sandboxed preview, typed controls, and a static source fallback.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/sourcecode/CodePlayground.astro` |
| Data | `src/content/blog/<year>/<post>/examples/<example>/` (see "Authoring an example") |
| Tests | [`CodePlayground.test.ts`](../../../../src/components/content/sourcecode/CodePlayground.test.ts), [`code-playground.pure.test.ts`](../../../../src/utils/code-playground.pure.test.ts), [`code-playground.schema.test.ts`](../../../../src/utils/code-playground.schema.test.ts), e2e and axe: [`code-playground.spec.ts`](../../../../src/test/content/code-playground/code-playground.spec.ts) |

Related files:

| File | Responsibility |
| --- | --- |
| [`CodePlaygroundIsland.tsx`](code-playground-island.md) | React shell: file state, preview, controls, view modes, divider, reset |
| [`PlaygroundControls.tsx`](playground-controls.md) | Schema-driven controls |
| [`PlaygroundEditor.tsx`](playground-editor.md) | Sandpack editor, loaded only on request |
| `src/utils/code-playground.pure.ts` | Browser-safe validation, control changes, and preview document builder |
| `src/utils/code-playground.schema.ts` | Build-time validation of `playground.json` and `controls.json` |
| `src/utils/code-playground.ts` | Build-time loader (`import.meta.glob`, raw file contents) |
| `src/packages/site/code-playground.jsonc` | `@codesandbox/sandpack-react` dependency fragment |
| `ec.config.mjs` | Expressive Code options; required by the `<Code>` component used for the static source |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `leaf` | `string` | required | Post directory below `src/content/blog/`, for example `2027/draft-halftone-typography-with-css` |
| `example` | `string` | required | Directory name below the post's `examples/` folder |
| `headingLevel` | `2 \| 3 \| 4` | `3` | Heading level of the playground title |
| `desktopSource` | `boolean` | `false` | Always show the static source, to the left of the preview from `lg` and below it on smaller screens, and select the example's active file |
| `class` | `string` | none | Extra classes on the outer `<section>` |

## Usage

Posts that use the component must be MDX:

```astro
---
import CodePlayground from '@components/content/sourcecode/CodePlayground.astro';
---

<CodePlayground leaf="2027/draft-halftone-typography-with-css" example="halftone" />
```

```astro
<CodePlayground
  leaf="2027/draft-halftone-typography-with-css"
  example="halftone"
  headingLevel={2}
  class="my-12"
/>
```

## Authoring an example

An example is a directory next to the post. A post can hold several examples:

```text
src/content/blog/2026/my-post/
  index.mdx
  examples/
    halftone/
      playground.json
      controls.json
      playground-state.json
      index.html
      styles.css
      index.js
```

The blog collection only loads `.md` and `.mdx` files, so example files never become posts. Only `.html`, `.css`, `.js`, and `.json` files are loaded; dotfiles are ignored.

`playground.json` (manifest, version 1):

| Key | Description |
| --- | --- |
| `version` | Always `1` |
| `id` | Must equal the example directory name |
| `title`, `description` | Shown above the playground |
| `runtime` | Always `vanilla` |
| `entry` | The `.html` file rendered in the preview |
| `activeFile` | File shown first in the editor; must be visible |
| `state` | The `.json` state file the controls write to |
| `controls` | The controls file, usually `controls.json` |
| `hooks` | CSS selectors the preview reports as missing after loading, for example `["#sample"]` |
| `previewHeight` | Optional `{ "narrow", "wide" }` in px: the height of the content below and from `md` (768px). It reserves the space until the real height is known |
| `files` | Ordered list of `{ "path", "readOnly"?, "hidden"? }`; paths are lowercase, relative, and without `..` |

`controls.json` holds `{ "version": 1, "controls": [...] }`. Each control has an `id` (the key in the state file), a `label`, an optional `help` text, and an optional `when` (the id of a switch control; the control is shown only while that switch is on). Controls with the same optional `group` text appear together under that text as a legend. Keep the controls of a group next to each other, and put controls without a group first or last. Types:

| Type | Extra keys | Value in the state file |
| --- | --- | --- |
| `text` | `maxLength` | String |
| `range` | `min`, `max`, `step`, `unit`, optional `below: { id, factor }` | Number; with `below`, it stays strictly below `state[id] * factor` |
| `colour` | none | Six-digit hex colour, for example `#202020` |
| `switch` | none | Boolean, rendered as a switch |
| `toggle` | none | Boolean, rendered as a pressed/unpressed button |

Defaults come from the authored state file; controls do not declare their own defaults. The build fails with a message naming the example when the manifest or controls are invalid, a declared file is missing or larger than 64 KiB, paths are duplicated, the entry is not HTML, the active file is hidden, a `when` or `below` reference is wrong, or the state file does not match the controls.

The example JavaScript reads the state with a JSON module import and applies it, for example as CSS custom properties and with `textContent`:

```js
import state from './playground-state.json' with { type: 'json' };

function show(settings) {
  // Apply every setting here.
}

show(state);

// Inside the playground, changed settings arrive here. Elsewhere this never runs.
addEventListener('playgroundsettings', (event) => {
  event.preventDefault();
  show(event.detail);
});
```

Call `preventDefault()` only when the listener applies the complete state. Without the listener the example still works, but every change restarts it.

Hide the state file (`"hidden": true`) unless the post explains it, and name its values in a comment of the script, so that readers who copy the code know what to put there.

### What the component supplies, and what the example supplies

The component supplies the page around the demo, as styles in the cascade layer `playground` before the example's own CSS. Any rule of the example wins over them:

- The surface, text, and accent colours of the site theme, and a live change when the reader switches the theme.
- Exo 2, 1rem, 1.5 line height. Form elements inherit the font.
- No body margin, and a 1rem gutter.

The example styles only its subject:

- Do not set a background, text colour, font, or padding on `:root` or `body`.
- Use `light-dark(#1f5fc4, #72a8ff)` for colours that need a light and a dark value. Add `:root { color-scheme: light dark; }` then, so that the code also works outside the playground. Inside it, the site theme decides.
- Use `var(--playground-surface)`, `var(--playground-text)`, `var(--playground-border)`, or `var(--playground-accent)` for page colours, with a fallback value for copied code.
- Do not use `prefers-color-scheme`: in the preview it follows the operating system, not the site's theme switch.
- Colours that are the topic of the example stay fixed. Put them on an element, not on the page, and set a fixed text colour there too.
- Do not use viewport heights (`vh`). The preview takes its height from the content.

The controls only change the state file, so the example files together reproduce what the preview shows.

## Behaviour

Server rendering:

- `CodePlayground.astro` loads and validates the example at build time and renders a `<section>` with a linked title (the section id is the canonical link anchor), the description, and the island.
- The island's static HTML contains the preview (`srcdoc`), the controls (disabled until hydration), and a collapsed "Source files" section. Without JavaScript the preview still shows the CSS result. When an example has multiple visible files, a native radio group presents them as file tabs above a single Expressive Code panel. The first file is selected initially. Readers can select a file name or use the arrow keys to switch files, including without JavaScript. A single file keeps its own labelled code block.
- Every Expressive Code block on the site has `tabindex="0"` and `role="region"` in the static HTML, set by the `Focusable code blocks` plugin in `ec.config.mjs`. Wide code can therefore be scrolled by keyboard from the first paint and without JavaScript. The Expressive Code script removes both attributes from blocks that do not scroll.
- When a post sets `desktopSource`, the source tabs sit on the left and the preview on the right from `lg`. The filename tabs stay above the scrolling code. Below `lg`, the preview fills the available width and the source follows it in a pane 24rem high. The editor remains available through "Edit code".

In the browser:

- The island hydrates with `client:visible`. The Sandpack editor is downloaded only when the reader selects "Edit code"; pages without a playground ship no playground JavaScript.
- The preview is an `<iframe sandbox="allow-scripts" srcdoc>`, so reader code runs in an opaque origin without access to the article, its storage, or its cookies, and cannot open pop-ups, navigate the page, submit forms, or download files. An injected content security policy blocks all network requests; a `<base href="https://playground.invalid/">` keeps relative URLs from reaching the site. Stylesheets and scripts referenced by the entry HTML are inlined; JSON and JavaScript files are available to module imports through an import map of `data:` URLs.
- The bridge reports the content height after loading and on every size change, and the host sets the preview to that height (at most 1600 px; taller content scrolls). Before hydration and without JavaScript, the preview uses `previewHeight` from the manifest, or 576 px. In split mode the editor pane is as high as the preview, but at least 28rem. Examples should reserve space for text that appears later, so that the controls below do not move.
- Theme: the static HTML uses the default theme of the site (dark). In the light theme, CSS hides the static preview until the first themed preview has loaded, so the reader sees an empty pane in the right colour and no dark flash. Later the host sends a `theme` message for every `theme-changed` event, so the demo keeps its state. The colour values are in `PREVIEW_THEMES` (`code-playground.pure.ts`); a unit test compares them with `DESIGN.md`.
- Font: the preview cannot load files, so the host reads the Latin Exo 2 file after hydration and embeds it as a `data:` URL. The first preview does not wait for it: a font that arrives later is sent with a `font` message. Without the font the preview uses the system font.
- No request goes to CodeSandbox or any other third party. Sandpack provides only the editor, tabs, and file state; its hosted bundler is never started.
- Changed settings go to the running demo as a `playgroundsettings` event on its `window`, at most once per frame (or after 100 ms when the preview is outside the window, where browsers pause frames), with the complete state in `event.detail`. A demo that applies them calls `event.preventDefault()`, so it keeps its own state, such as a selected tab. When no listener does that, the preview is rebuilt with the new state file, after this change and every later one. "Reset all" always restarts the demo.
- Code edits rebuild the preview after a 200 ms pause. A small bridge reports runtime errors and missing hooks to the host with `postMessage`. It leaves out the `ResizeObserver loop` notice, which browsers send as an error although nothing failed; the host accepts only messages from its own iframe window, from the opaque origin, for its instance id and current preview revision. Errors name the file and the line when the browser gives them, for example `index.js, line 3: ...`.
- An invalid state file stays in the editor as typed. The controls are disabled, an error explains the problem, and the preview uses the last valid state until the file is fixed or reset.
- Modified files are listed in the toolbar. "Reset all" asks for confirmation and restores every file and control value together. The editor has "Copy" and "Reset" actions for the active file; "Reset" asks for confirmation. "Close editor" keeps the edits.
- Code edits are kept in `sessionStorage` under `kdev-playground:<instance id>` and return after a reload in the same tab. They are dropped when the authored source has changed since, or when the edited preview never finished loading, so that code which locks the page does not start again.
- Below `md`, a preview that takes at most 60% of the window height sticks below the site header while the controls scroll, except while the editor is open. A sticky element needs ancestors without `overflow: hidden`, which is why `Post.astro` uses `overflow-clip`.
- Settings links: control values that differ from the authored state are written to the URL hash as URL search parameters named `<example>.<control>`, for example `#halftone.dotSpacing=14&stripes.angle=30` (colours without `#`, booleans as `1`/`0`). The hash is updated with `history.replaceState` 400 ms after the last change, holds every playground on the page, and is removed when all settings are back at their defaults. Code edits are not recorded. On load, each playground applies its own entries after hydration: unknown keys and invalid values are ignored, ranges are clamped, and dependent bounds hold. A small page script scrolls to the first playground named in the hash, which also hydrates it. Links in the post can use the same format, for example `[3 and 5](#chladni.n=3&chladni.m=5)`: a click scrolls smoothly to the playground (instantly with reduced motion) and applies the settings when the scroll has stopped, so that the reader sees the change. When the title, the toolbar, and the preview do not fit in the window together, the page scrolls to the preview instead of the title. The scroll uses the Lenis instance of `Site.astro` when there is one, because Lenis cancels a native scroll while the page still coasts after a wheel movement. Settings that the link does not name return to their defaults. `MD051` in `src/config/.markdownlint.jsonc` ignores fragments in this format. "Copy link" builds the link from the current settings, without waiting for the address bar, or copies the playground's anchor when nothing is changed. When code was edited, the status line says that the link does not include the edits. The hash never reaches the server or analytics.
- Layout modes: split, code only, and preview only. Hidden panes use the `hidden` attribute and leave the focus order and the accessibility tree. In split mode at `md` and up, a `separator` resizes the panes by pointer or keyboard (arrow keys in 5 % steps, Shift for 10 %, Home and End for the 25 % and 75 % limits, Enter or two quick pointer presses to reset). Below `md` the panes stack.
- Files are a `tablist` (one `tab` button per file, arrow keys, Home, and End). The editable CodeMirror element is the panel's single tab stop and is described by the hint below the editor: `Tab` indents, `Esc` followed by `Tab` leaves the editor. See [`PlaygroundEditor`](playground-editor.md) for how Sandpack's focus wrapper is adjusted.
- A polite status region announces editor loading, resets, copy results, state file errors, preview errors, and missing hooks. It does not announce ordinary rebuilds.
- While the preview is outside the viewport, the host sets `data-playground-hidden` on the preview's root element, so examples can pause animations.

Limits of version 1: only the `vanilla` runtime exists; nested relative imports from imported JavaScript modules do not resolve (the entry script's imports do); code edits last for the browser session and are not shared, only control settings are. Reader code can still use a lot of CPU; reloading the page recovers. Arbitrary edits can produce inaccessible output, which the playground does not check.

## Testing

- Unit tests cover validation, control changes, URL settings, the preview document builder, and the server-rendered island.
- `src/test/content/code-playground/code-playground.spec.ts` runs against the dev server, because the test post is a draft. It scans both playgrounds with axe (WCAG 2.1 A and AA) in dark and light mode, closed and with the editor open, and tests independent state of two playgrounds, settings links (restore, clamping, invalid values, reset), state file edits, the editor focus model, and the separator.
- `src/test/content/code-playground/playground-editing.spec.ts` tests live settings, the rebuild for demos without a listener, "Copy link", kept edits, confirmations, error locations, and the sticky preview on a phone.
- Screen readers were not tested by a person. The accessibility tree (names, roles, states, and live region text) was reviewed in Chrome instead; a manual NVDA and VoiceOver pass is still open.

## Measured sizes

Measured on 6 November 2026 from a local production build (`npx astro build` with the test post temporarily set to `draft: false`), served by `astro preview` and loaded in Chrome. Brotli sizes are computed with Node's `zlib` at quality 11; Cloudflare's own compression may differ slightly.

| When | Files | Raw | Brotli |
| --- | --- | --- | --- |
| Page load, playground not yet visible | none | 0 KB | 0 KB |
| Playground scrolls into view | island, button recipe, React, React DOM client, JSX runtime | 280 KB | 77 KB |
| "Edit code" | `PlaygroundEditor` chunk (Sandpack editor UI, CodeMirror, HTML/CSS/JS languages) | 623 KB | 175 KB |

- Sandpack's runtime clients (`index-*`, `node`, `runtime` chunks) are built as separate lazy chunks and were never requested.
- No request left the site's origin, before or after opening the editor.
- Layout shift without recent input was 0 for the whole session, including opening the editor.
- Each playground adds its files to the page HTML twice: as island props (about 7 KB each for the two examples) and as the static source fallback.
- Posts without a playground load none of these files. The homepage carries a playground only when the newest post contains one, because it always shows the latest post in full.

## Extending

New control types need a case in `PlaygroundControl` and `validateControlValue` (`code-playground.pure.ts`), in the zod `controlSchema` (`code-playground.schema.ts`), and in `PlaygroundControls.tsx`, with tests for each. A new runtime needs a new `runtime` literal and its own preview builder; do not route it through Sandpack's hosted bundler without a separate privacy and isolation review.
