# Documentation server

The repository includes a small local documentation server for reading
`documentation/**/*.md` as HTML in a browser or in VS Code's Simple Browser.

`npm run dev` starts both the Astro dev server and the documentation server
in parallel. Use the split scripts when only one side is needed:

```bash
npm run dev:site
npm run dev:docs
```

By default the server listens only on `192.168.1.201`, the same address as the Astro dev server (`server.host` in `astro.config.ts`), so `http://127.0.0.1:4322/` refuses the connection. The startup log lists every reachable address. Use another address with `--host` or `DOCS_HOST`, for example `--host 127.0.0.1` for localhost only or `--host 0.0.0.0` for all interfaces.

`documentation/index.md` is served as the landing page. Other Markdown files
are served from their documentation-relative paths, so
`documentation/typography.md` is available at:

```text
http://192.168.1.201:4322/typography.md
```

Routes without the `.md` extension also work:

```text
http://192.168.1.201:4322/typography
```

The server renders Markdown with the same core libraries already used by the
site tooling: `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, and
`hast-util-to-html`. It is intentionally a local reader, not a second website
build, so it does not hydrate Astro components or load the public site design
system.

The sidebar navigation mirrors the full folder structure under
`documentation/`: each directory level (for example `Components` >
`Layout` > `Header` > `Theme`) becomes a nested, collapsible group,
rendered with native `<details>`/`<summary>` elements (no JavaScript
required). Groups on the path to the page currently being viewed are
expanded automatically; everything else starts collapsed, which keeps the
sidebar short even as the number of documented components grows. Secondary and
tertiary groups are indented progressively so nested levels are visually
distinct from top-level sections. Files directly at the documentation root are
listed flat, with no group wrapper.

Override the documentation server host or port with environment variables:

```bash
DOCS_HOST=127.0.0.1 DOCS_PORT=4332 npm run dev:docs
```

The same values can be passed as flags when running the script directly:

```bash
node src/scripts/documentation-server.ts --host 127.0.0.1 --port 4332
```

## Opening both dev servers in a browser

`npm run dev:open` opens two browser tabs: the Astro dev server
(`https://192.168.1.201:4321`) and the documentation server
(`http://192.168.1.201:4322`). It only opens tabs; it does not start either
server, so run `npm run dev` first.
