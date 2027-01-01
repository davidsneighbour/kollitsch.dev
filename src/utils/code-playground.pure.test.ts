// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyControlChange,
  buildPreviewDocument,
  clampRange,
  DEFAULT_PREVIEW_THEME,
  decodeSettings,
  effectiveMax,
  encodeSettings,
  escapeRawText,
  groupControls,
  HOST_MESSAGE_SOURCE,
  locatePreviewLine,
  MAX_PREVIEW_HEIGHT,
  type PlaygroundControl,
  type PlaygroundRangeControl,
  PREVIEW_BASE_URL,
  PREVIEW_MESSAGE_SOURCE,
  PREVIEW_THEMES,
  parseHexColour,
  parseStateText,
  readHashParams,
  readPreviewMessage,
  resolveFileReference,
  serialiseState,
  updateHash,
  validateState,
} from './code-playground.pure.ts';

const spacing: PlaygroundRangeControl = {
  id: 'dotSpacing',
  label: 'Dot spacing',
  max: 24,
  min: 4,
  step: 1,
  type: 'range',
  unit: 'px',
};

const radius: PlaygroundRangeControl = {
  below: { factor: 0.5, id: 'dotSpacing' },
  id: 'dotRadius',
  label: 'Dot radius',
  max: 5,
  min: 0.5,
  step: 0.5,
  type: 'range',
  unit: 'px',
};

const controls: PlaygroundControl[] = [
  { id: 'text', label: 'Sample text', maxLength: 10, type: 'text' },
  spacing,
  radius,
  { id: 'ink', label: 'Ink', type: 'colour' },
  { id: 'solid', label: 'Solid text', type: 'switch' },
];

const validState = {
  dotRadius: 2,
  dotSpacing: 8,
  ink: '#202020',
  solid: false,
  text: 'HALFTONE',
};

describe('effectiveMax and clampRange', () => {
  it('keeps a dependent value strictly below the related limit', () => {
    expect(effectiveMax(radius, { dotSpacing: 8 })).toBe(3.5);
    expect(effectiveMax(radius, { dotSpacing: 4 })).toBe(1.5);
    expect(effectiveMax(radius, { dotSpacing: 24 })).toBe(5);
  });

  it('never drops below the minimum', () => {
    expect(effectiveMax(radius, { dotSpacing: 1 })).toBe(0.5);
  });

  it('uses the static maximum without a dependency', () => {
    expect(effectiveMax(spacing, {})).toBe(24);
  });

  it('snaps to the step grid and clamps to bounds', () => {
    expect(clampRange(radius, 1.3, { dotSpacing: 8 })).toBe(1.5);
    expect(clampRange(radius, 9, { dotSpacing: 8 })).toBe(3.5);
    expect(clampRange(spacing, 2, {})).toBe(4);
  });
});

describe('groupControls', () => {
  const field = (id: string, group?: string, when?: string) =>
    ({ group, id, label: id, type: 'switch', when }) as const;

  it('splits controls into runs and leaves out hidden controls', () => {
    const groups = groupControls(
      [
        field('a'),
        field('b', 'One'),
        field('c', 'One'),
        field('d', 'Two', 'a'),
      ],
      { a: false },
    );
    expect(
      groups.map(({ controls, label }) => [
        label,
        controls.map(({ id }) => id),
      ]),
    ).toEqual([
      [undefined, ['a']],
      ['One', ['b', 'c']],
    ]);
  });
});

describe('validateState and parseStateText', () => {
  it('accepts a valid state', () => {
    expect(validateState(controls, validState).ok).toBe(true);
  });

  it('rejects missing keys and wrong types', () => {
    const missing = validateState(controls, { ...validState, ink: undefined });
    expect(missing.ok).toBe(false);
    const wrongType = validateState(controls, { ...validState, solid: 'no' });
    expect(wrongType).toEqual({
      error: '"solid" must be true or false.',
      ok: false,
    });
  });

  it('rejects out-of-range values instead of clamping them', () => {
    const result = validateState(controls, { ...validState, dotRadius: 4 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('dotRadius');
  });

  it('rejects malformed colours and long text', () => {
    expect(validateState(controls, { ...validState, ink: 'red' }).ok).toBe(
      false,
    );
    expect(
      validateState(controls, { ...validState, text: 'x'.repeat(11) }).ok,
    ).toBe(false);
  });

  it('reports invalid JSON without throwing', () => {
    const result = parseStateText(controls, '{ "text": ');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/^Invalid JSON:/);
  });

  it('rejects non-object JSON', () => {
    expect(parseStateText(controls, '[]').ok).toBe(false);
  });
});

describe('applyControlChange', () => {
  it('clamps a dependent radius when spacing shrinks', () => {
    const result = applyControlChange(
      controls,
      { ...validState, dotRadius: 3.5 },
      'dotSpacing',
      4,
    );
    expect(result).toEqual({
      ok: true,
      value: { ...validState, dotRadius: 1.5, dotSpacing: 4 },
    });
  });

  it('keeps text literal and preserves key order', () => {
    const result = applyControlChange(controls, validState, 'text', '<script>');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value['text']).toBe('<script>');
      expect(Object.keys(result.value)).toEqual(Object.keys(validState));
    }
  });

  it('truncates text to the maximum length', () => {
    const result = applyControlChange(
      controls,
      validState,
      'text',
      'x'.repeat(20),
    );
    if (result.ok) expect(result.value['text']).toBe('x'.repeat(10));
  });

  it('rejects unknown controls', () => {
    expect(applyControlChange(controls, validState, 'nope', 1).ok).toBe(false);
  });

  it('serialises with two-space indentation and a final newline', () => {
    expect(serialiseState({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });
});

describe('resolveFileReference', () => {
  const files = { '/index.js': '', '/styles.css': '' };

  it('resolves relative and root-relative references', () => {
    expect(resolveFileReference('styles.css', files)).toBe('/styles.css');
    expect(resolveFileReference('./styles.css', files)).toBe('/styles.css');
    expect(resolveFileReference('/index.js', files)).toBe('/index.js');
  });

  it('ignores undeclared files and absolute URLs', () => {
    expect(resolveFileReference('other.css', files)).toBeNull();
    expect(resolveFileReference('https://example.com/a.css', files)).toBeNull();
    expect(resolveFileReference('//example.com/a.css', files)).toBeNull();
  });
});

describe('buildPreviewDocument', () => {
  const files = {
    '/index.html':
      '<!doctype html><html><head><link rel="stylesheet" href="styles.css"><script type="module" src="index.js"></script></head><body></body></html>',
    '/index.js': "import s from './state.json' with { type: 'json' };",
    '/state.json': '{"a":1}',
    '/styles.css': 'body { color: red; }',
  };

  const build = (parentOrigin: string | null = 'https://kollitsch.dev') =>
    buildPreviewDocument({
      entry: '/index.html',
      files,
      hooks: ['#sample'],
      instanceId: '2026/post#demo',
      parentOrigin,
      revision: 3,
    });

  it('inlines declared stylesheets and scripts', () => {
    const html = build();
    expect(html).toContain(
      '<style data-playground-file="/styles.css">\nbody { color: red; }\n</style>',
    );
    expect(html).toContain(
      '<script type="module" data-playground-file="/index.js">',
    );
    expect(html).not.toContain('href="styles.css"');
  });

  it.each(['</script >', '</ScRiPt foo="bar">', '</script/>'])(
    'inlines a declared script with browser-accepted end tag %s',
    (closingTag) => {
      const html = buildPreviewDocument({
        entry: '/index.html',
        files: {
          '/a.js': 'window.example = true;',
          '/index.html': '<head><script src="a.js">' + closingTag + '</head>',
        },
        hooks: [],
        instanceId: 'x#y',
        parentOrigin: null,
        revision: 0,
      });
      expect(html).toContain('data-playground-file="/a.js"');
      expect(html).toContain('window.example = true;');
      expect(html).not.toContain('src="a.js"');
    },
  );

  it('uses parsed attributes without matching comments or raw-text content', () => {
    const untouched =
      '<!-- <head><script src="a.js"></script> --!><textarea><script src="a.js"></script></textarea><template><script src="a.js"></script></template>';
    const html = buildPreviewDocument({
      entry: '/index.html',
      files: {
        '/a.js': 'window.example = true;',
        '/index.html':
          '<html><head data-note=">">' +
          '<script data-note=">" src="&#97;.js" type="mod&#117;le"></script >' +
          '<link data-note=">" rel="stylesheet" href="&#115;tyles.css">' +
          '</head><body>' +
          untouched +
          '<script>window.inline = true;</script></body></html>',
        '/styles.css': 'body { color: green; }',
      },
      hooks: [],
      instanceId: 'x#y',
      parentOrigin: null,
      revision: 0,
    });
    expect(html).toContain('<head data-note=">">\n<meta');
    expect(html).toContain(
      '<script type="module" data-playground-file="/a.js">',
    );
    expect(html).toContain('<style data-playground-file="/styles.css">');
    expect(html).toContain(untouched);
    expect(html).toContain('<script>window.inline = true;</script>');
  });

  it('escapes decoded attributes and file paths when inlining resources', () => {
    const html = buildPreviewDocument({
      entry: '/index.html',
      files: {
        '/a&quot;.js': 'window.example = true;',
        '/index.html':
          '<head><script src="a&amp;quot;.js" type="module&quot; data-injected=&quot;yes"></script></head>',
      },
      hooks: [],
      instanceId: 'x#y',
      parentOrigin: null,
      revision: 0,
    });
    expect(html).toContain('type="module&quot; data-injected=&quot;yes"');
    expect(html).toContain('data-playground-file="/a&amp;quot;.js"');
    expect(html).not.toContain('type="module" data-injected="yes"');
  });

  it('leaves undeclared and non-empty script elements intact', () => {
    const source =
      '<script src="remote.js"></script><script src="a.js">keep me</script><script src="a.js"></scripture>';
    const html = buildPreviewDocument({
      entry: '/index.html',
      files: { '/a.js': 'replacement', '/index.html': source },
      hooks: [],
      instanceId: 'x#y',
      parentOrigin: null,
      revision: 0,
    });
    expect(html).toContain(source);
    expect(html).not.toContain('data-playground-file=');
  });

  it('injects policy, base URL, bridge, and import map at the start of head', () => {
    const html = build();
    const head = html.indexOf('<head>');
    expect(html.indexOf('Content-Security-Policy')).toBeGreaterThan(head);
    expect(html).toContain(`<base href="${PREVIEW_BASE_URL}">`);
    expect(html).toContain('"origin":"https://kollitsch.dev"');
    expect(html.indexOf('type="importmap"')).toBeLessThan(
      html.indexOf('type="module"'),
    );
    expect(html).toContain(
      `"./state.json":"data:application/json;charset=utf-8,${encodeURIComponent('{"a":1}')}"`,
    );
  });

  it('disables the bridge without a parent origin', () => {
    expect(build(null)).toContain('"origin":null');
  });

  it('reports the content height', () => {
    expect(build('https://kollitsch.dev')).toContain("kind: 'height'");
  });

  it('does not report resize notices of the browser as errors', () => {
    expect(build('https://kollitsch.dev')).toContain(
      "if (/^ResizeObserver loop/.test(event.message || '')) return;",
    );
  });

  it('puts themed base styles in a layer before the example styles', () => {
    const html = build();
    const base = html.indexOf('<style data-playground-base>');
    expect(base).toBeGreaterThan(-1);
    expect(base).toBeLessThan(
      html.indexOf('data-playground-file="/styles.css"'),
    );
    expect(html).toContain('@layer playground {');
    expect(html).toContain(
      `:root {\n    color-scheme: ${DEFAULT_PREVIEW_THEME} !important;`,
    );
    expect(html).not.toContain('@font-face');
  });

  it('starts in the given theme with the given font', () => {
    const html = buildPreviewDocument({
      entry: '/index.html',
      files,
      fontUrl: 'data:font/woff2;base64,AAAA',
      hooks: [],
      instanceId: 'x#y',
      parentOrigin: null,
      revision: 0,
      theme: 'light',
    });
    expect(html).toContain(
      `:root {\n    color-scheme: light !important;\n    --playground-surface: ${PREVIEW_THEMES.light.surface};`,
    );
    expect(html).toContain('src: url("data:font/woff2;base64,AAAA")');
  });

  it('uses the colour tokens from DESIGN.md', () => {
    const design = readFileSync('DESIGN.md', 'utf8');
    const token = (name: string): string | undefined =>
      design.match(new RegExp(`^  ${name}: "([^"]+)"`, 'm'))?.[1];
    expect(PREVIEW_THEMES).toEqual({
      dark: {
        accent: token('primary'),
        border: token('border-dark'),
        surface: token('surface-dark'),
        text: token('on-surface-dark'),
      },
      light: {
        accent: token('primary-hover'),
        border: token('border'),
        surface: token('surface'),
        text: token('on-surface'),
      },
    });
  });

  it('escapes closing tags in inlined code', () => {
    const html = buildPreviewDocument({
      entry: '/index.html',
      files: {
        '/a.js': 'const s = "</script><img onerror=alert(1)>";',
        '/index.html': '<head><script src="a.js"></script></head>',
      },
      hooks: [],
      instanceId: 'x#y',
      parentOrigin: null,
      revision: 0,
    });
    expect(html).not.toContain('"</script><img');
    expect(html).toContain('<\\/script><img');
  });

  it('prepends the injected head when the entry has no head element', () => {
    const html = buildPreviewDocument({
      entry: '/index.html',
      files: { '/index.html': '<p>hi</p>' },
      hooks: [],
      instanceId: 'x#y',
      parentOrigin: null,
      revision: 0,
    });
    expect(html.startsWith('<meta http-equiv="Content-Security-Policy"')).toBe(
      true,
    );
  });

  it('escapes raw text for style elements', () => {
    expect(escapeRawText('a</style>b', 'style')).toBe('a<\\/style>b');
  });
});

describe('readPreviewMessage', () => {
  const base = {
    instance: '2026/post#demo',
    revision: 2,
    source: PREVIEW_MESSAGE_SOURCE,
  };

  it('accepts ready and error messages for the current revision', () => {
    expect(
      readPreviewMessage(
        { ...base, kind: 'ready', missing: [] },
        base.instance,
        2,
      ),
    ).toEqual({ kind: 'ready', missing: [] });
    expect(
      readPreviewMessage(
        { ...base, kind: 'error', message: 'Boom' },
        base.instance,
        2,
      ),
    ).toEqual({ kind: 'error', message: 'Boom' });
  });

  it('rejects stale revisions, other instances, and foreign sources', () => {
    const message = { ...base, kind: 'ready', missing: [] };
    expect(readPreviewMessage(message, base.instance, 3)).toBeNull();
    expect(readPreviewMessage(message, 'other#demo', 2)).toBeNull();
    expect(
      readPreviewMessage(
        { ...message, source: HOST_MESSAGE_SOURCE },
        base.instance,
        2,
      ),
    ).toBeNull();
    expect(readPreviewMessage('ready', base.instance, 2)).toBeNull();
  });

  it('accepts bounded, positive preview heights only', () => {
    const read = (height: unknown) =>
      readPreviewMessage({ ...base, height, kind: 'height' }, base.instance, 2);
    expect(read(552)).toEqual({ height: 552, kind: 'height' });
    expect(read(1e6)).toEqual({ height: MAX_PREVIEW_HEIGHT, kind: 'height' });
    for (const height of [0, -1, Number.NaN, '552', undefined]) {
      expect(read(height)).toBeNull();
    }
  });

  it('keeps the file and line of an error, and drops invalid ones', () => {
    const read = (extra: object) =>
      readPreviewMessage(
        { ...base, kind: 'error', message: 'Boom', ...extra },
        base.instance,
        2,
      );
    expect(read({ file: '/field.js', line: 4 })).toEqual({
      file: '/field.js',
      kind: 'error',
      line: 4,
      message: 'Boom',
    });
    expect(read({ file: 7, line: '4' })).toEqual({
      kind: 'error',
      message: 'Boom',
    });
  });

  it('accepts the reply of a demo that ignored changed settings', () => {
    expect(
      readPreviewMessage({ ...base, kind: 'unhandled' }, base.instance, 2),
    ).toEqual({ kind: 'unhandled' });
  });

  it('bounds error text length', () => {
    const result = readPreviewMessage(
      { ...base, kind: 'error', message: 'x'.repeat(2000) },
      base.instance,
      2,
    );
    expect(result?.kind === 'error' && result.message.length).toBe(500);
  });
});

describe('parseHexColour', () => {
  it.each([
    ['#85ced1', '#85ced1'],
    ['85CED1', '#85ced1'],
    ['#abc', '#aabbcc'],
    [' f0f ', '#ff00ff'],
  ])('reads %s as %s', (text, colour) => {
    expect(parseHexColour(text)).toBe(colour);
  });

  it.each(['', '#', '#12', '#1234', 'red', '#12345g'])(
    'rejects "%s"',
    (text) => {
      expect(parseHexColour(text)).toBeNull();
    },
  );
});

describe('locatePreviewLine', () => {
  const html = buildPreviewDocument({
    entry: '/index.html',
    files: {
      '/a.css': 'p {\n  color: red;\n}',
      '/a.js': 'const a = 1;\nthrow a;',
      '/index.html':
        '<head><link rel="stylesheet" href="a.css"></head><body><p>Text</p>\n<script src="a.js"></script>\n<p>End</p></body>',
    },
    hooks: [],
    instanceId: 'x#y',
    parentOrigin: null,
    revision: 0,
  });
  const lineOf = (text: string) =>
    html.split('\n').findIndex((line) => line.includes(text)) + 1;

  it('maps a line to the inlined file it came from', () => {
    expect(locatePreviewLine(html, lineOf('throw a;'))).toEqual({
      file: '/a.js',
      line: 2,
    });
    expect(locatePreviewLine(html, lineOf('color: red;'))).toEqual({
      file: '/a.css',
      line: 2,
    });
  });

  it('returns null outside inlined files', () => {
    expect(locatePreviewLine(html, lineOf('<p>End</p>'))).toBeNull();
    expect(locatePreviewLine(html, 1)).toBeNull();
  });
});

describe('URL settings', () => {
  it('treats a plain anchor as no settings', () => {
    expect(readHashParams('#some-heading')).toBeNull();
    expect(readHashParams('')).toBeNull();
    expect(readHashParams('#demo.text=Hi')?.get('demo.text')).toBe('Hi');
  });

  it('encodes only values that differ from the defaults', () => {
    const state = {
      ...validState,
      dotSpacing: 14,
      ink: '#ff0000',
      solid: true,
    };
    expect(encodeSettings('demo', controls, validState, state)).toEqual([
      ['demo.dotSpacing', '14'],
      ['demo.ink', 'ff0000'],
      ['demo.solid', '1'],
    ]);
    expect(encodeSettings('demo', controls, validState, validState)).toEqual(
      [],
    );
  });

  it('round-trips settings through the hash', () => {
    const state = {
      ...validState,
      dotRadius: 5,
      dotSpacing: 14,
      text: 'A & B <b>',
    };
    const hash = updateHash(
      '',
      'demo',
      encodeSettings('demo', controls, validState, state),
    );
    const params = readHashParams(hash);
    expect(params).not.toBeNull();
    expect(
      decodeSettings('demo', controls, validState, params as URLSearchParams),
    ).toEqual(state);
  });

  it('applies dependent ranges in control order and clamps values', () => {
    const params = new URLSearchParams(
      'demo.dotRadius=5&demo.dotSpacing=14&demo.text=0123456789ABC',
    );
    expect(decodeSettings('demo', controls, validState, params)).toEqual({
      ...validState,
      dotRadius: 5,
      dotSpacing: 14,
      text: '0123456789',
    });
    const tooLarge = new URLSearchParams('demo.dotSpacing=99&demo.dotRadius=9');
    expect(
      decodeSettings('demo', controls, validState, tooLarge),
    ).toMatchObject({ dotRadius: 5, dotSpacing: 24 });
  });

  it('ignores invalid values and returns null without own keys', () => {
    const params = new URLSearchParams(
      'demo.ink=red&demo.solid=maybe&demo.dotSpacing=&other.text=x',
    );
    expect(decodeSettings('demo', controls, validState, params)).toEqual(
      validState,
    );
    expect(
      decodeSettings('demo', controls, validState, new URLSearchParams('x=1')),
    ).toBeNull();
  });

  it('replaces only its own entries in the hash', () => {
    const hash = '#other.text=keep&demo.ink=000000';
    expect(updateHash(hash, 'demo', [['demo.solid', '1']])).toBe(
      '#other.text=keep&demo.solid=1',
    );
    expect(updateHash('#demo.ink=000000', 'demo', [])).toBe('');
    expect(updateHash('#heading', 'demo', [['demo.solid', '1']])).toBe(
      '#demo.solid=1',
    );
  });
});
