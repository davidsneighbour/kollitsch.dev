---
title: CodePlaygroundIsland
tags: []
created: 2026-11-06T10:00:00+07:00
updated: 2027-01-01T22:45:00+07:00
---

React island behind [`CodePlayground`](code-playground.md) that owns an example's files and control state and renders the sandboxed preview, the controls, the layout modes, and the reset flow.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/sourcecode/CodePlaygroundIsland.tsx` |
| Data | `PlaygroundDescriptor` from `src/utils/code-playground.ts` |
| Tests | [`CodePlayground.test.ts`](../../../../src/components/content/sourcecode/CodePlayground.test.ts) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `descriptor` | `PlaygroundDescriptor` | required | Validated example: files, controls, entry, state file, hooks, and ids |
| `desktopSource` | `boolean` | `false` | Show the static source pane while the editor is closed: left of the preview from `lg`, below it on smaller screens |
| `children` | `ReactNode` | none | Static source fallback from Astro; removed while the editor is open |

## Usage

Use it only through `CodePlayground.astro`, which validates the descriptor:

```astro
---
import CodePlaygroundIsland from './CodePlaygroundIsland.tsx';
---

<CodePlaygroundIsland client:visible descriptor={descriptor}>
  <p>Static source</p>
</CodePlaygroundIsland>
```

## Behaviour

The shared preview builder uses `parse5` in both server rendering and the browser to identify declared stylesheet links, empty external script elements, and the real head opening tag. Source locations limit replacements to those elements; unrelated authored HTML, comments, raw text, and template content are preserved. Browser-accepted malformed script closing tags are recognised. Parsed attribute values are escaped before insertion. This is resource inlining, not HTML sanitisation: reader scripts run intentionally inside the opaque-origin iframe sandbox under its content security policy.

- A reducer holds the current files, the last valid state and its text, the state file error, and `externalRevision`, which increases on control changes, resets, and restored edits only. `restarts` increases on "Reset all", so that the demo starts again.
- Server rendering and the first client render produce the same preview document without a bridge origin. After hydration the preview is rebuilt once with the host origin so runtime messages can arrive; later rebuilds wait for a 200 ms pause.
- "Edit code" loads `PlaygroundEditor.tsx` with a dynamic `import()`, shows a retry when loading fails, and moves focus to the source region when it is ready.
- When only settings changed and the preview is ready, they are posted as a `settings` message. An `unhandled` reply means that the demo ignored them, and the preview is rebuilt.
- `locatePreviewLine()` maps a line of the preview document to the inlined file it came from; errors in imported modules carry their file name already.
- Messages from the preview are validated with `readPreviewMessage()` (instance id and revision) after checking `event.source` and the `null` origin.
- An `IntersectionObserver` tells the preview when it leaves or enters the viewport.
- After "Discard edits", focus moves to the first enabled toolbar button, because "Reset all" is disabled once nothing is changed.
- After hydration, and on every `popstate` event (a settings link on the same page; Astro's client router fires no `hashchange` for it), it applies its own entries from the URL hash (`decodeSettings()`). It writes non-default settings back with `history.replaceState` 400 ms after each change (`encodeSettings()`, `updateHash()`). Other playgrounds' entries in the hash are kept.
- Theme, font, and visibility reach the preview as messages (`postToPreview()`); they never rebuild it. A rebuild uses the theme and font known at that moment.
- When the link cannot be copied, the status line in the toolbar says so for six seconds.
- "Copy link" builds the URL from the last valid settings, or uses the playground's anchor when no setting differs from the defaults.
- "Close editor" returns focus to "Edit code". Escape cancels the "Reset all" question and returns focus to its button.
- The settings of each history entry are kept in memory, with the key from the Navigation API, when the reader leaves the entry. Back and Forward restore them and keep code edits. In browsers without that API, Back changes only the address. A link to a heading changes no settings.
- `revealControl()` scrolls a focused control out from under the sticky preview after the browser's own scroll has ended.
- While the preview or the state file has an error, the toolbar status is a button that moves focus to the message.
- `data-code-edited` on the root switches the label of the static source to "Original source files, without your edits". With `desktopSource`, a line above the panes says so.
- Layout buttons ("Split", "Code", "Preview") are `aria-pressed` buttons in a `fieldset` labelled "Layout".
