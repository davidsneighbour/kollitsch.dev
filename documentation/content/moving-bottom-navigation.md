# Moving bottom navigation draft

The draft lives at `src/content/blog/2026/moving-bottom-navigation/index.mdx` on `content/moving-bottom-navigation`. It reuses `CodePlayground.astro` and its isolated preview, controls, code editor, and reset. The example adds no site navigation or shared component API.

Its `examples/moving-nav/` directory contains HTML, CSS, JavaScript, a playground manifest, control definitions, and default state. The supplied SVG paths, CSS ellipse, overshooting easing, and colour timings are retained. Visible labels and pressed states distinguish the selectable prototype from real navigation. The article explains the route-link and tab-panel alternatives.

Controls expose movement duration in milliseconds, ellipse width and rise in pixels, zero-based active item, surface colour, two icon colours, and four panel colours. Changing a setting rebuilds the preview from its state file; selecting a button changes only that document. Reset all restores the authored files and settings. Reduced motion removes every transition while selection remains available.

The runtime scopes queries and listeners to each `[data-moving-nav]` root. Instances share initial settings but retain independent selected states. The existing playground additionally isolates each preview in its own sandboxed iframe. The original low-contrast muted icon colour is intentional example data; visible dark labels carry each name. User-selected colours have no contrast guarantee.

Run `npx vitest run src/content/blog/2026/moving-bottom-navigation/examples/moving-nav/index.test.ts` for the browser-backed state, keyboard, instance, settings, and reduced motion tests. Run `npx playwright test src/test/content/code-playground/moving-navigation.spec.ts` for controls, reset, and narrow-layout integration tests. Visual verification must also inspect the ellipse, labels, and focus ring. The post stays `draft: true`; publication is a separate user decision.
