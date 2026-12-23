# Tab navigation draft

The draft lives at `src/content/blog/2026/tab-navigation/index.mdx` on `content/tab-navigation`. It reuses `CodePlayground.astro` and its isolated preview, controls, code editor, and reset. The example adds no site navigation or shared component API.

Its `examples/tab-nav/` directory contains HTML, CSS, JavaScript, a playground manifest, control definitions, and default state. The selected item sits in a tab: `.nav-tab` is one item wide and moves with `transform`, `::before` draws the tab, and `::after` draws its inverted corners with two radial gradients. Visible labels and pressed states distinguish the selectable demo from real navigation. The article explains what a real navigation with links needs.

Controls expose movement duration in milliseconds, tab width and rise in pixels, surface colour, two icon colours, and four panel colours. Changing a setting rebuilds the preview from its state file, which selects Home again; selecting a button changes only that document. Reset all restores the authored files and settings. Reduced motion removes every transition while selection remains available.

The runtime scopes queries and listeners to each `[data-tab-nav]` root. Instances share initial settings but retain independent selected states. The existing playground additionally isolates each preview in its own sandboxed iframe. The low-contrast muted icon colour is intentional example data; visible dark labels carry each name. User-selected colours have no contrast guarantee.

Run `npx vitest run src/content/blog/2026/tab-navigation/examples/tab-nav/index.test.ts` for the browser-backed state, keyboard, instance, settings, and reduced motion tests. Run `npx playwright test src/test/content/code-playground/tab-navigation.spec.ts` for controls, reset, and narrow-layout integration tests. Visual verification must also inspect the tab with its feet, the labels, and the focus ring. The cover `src/assets/images/postimages/postimage-for-tab-navigation.png` is a screenshot of the example with Notifications selected; take a new one when the shape changes. The post stays `draft: true`; publication is a separate user decision.
