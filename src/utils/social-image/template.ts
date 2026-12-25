/**
 * SVG templates for social images.
 *
 * The templates are drawings in src/templates/social-images/, made to be
 * edited in Inkscape or in a text editor. This module puts the values of a
 * page into a template. The conventions for ids and placeholders are in
 * documentation/development/social-image-templates.md.
 *
 * Node-safe: no Vite or Astro runtime dependency.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Resvg, type ResvgRenderOptions } from '@resvg/resvg-js';
import { JSDOM } from 'jsdom';
import { balanceLines } from './balance-lines.ts';

/** Bump when a change in the rendering code changes the generated images. */
const RENDERER_VERSION = 3;

const TEMPLATE_DIR = path.join(process.cwd(), 'src/templates/social-images');
const FONT_DIR = path.join(TEMPLATE_DIR, 'fonts');

export type TemplateName = 'default' | 'portrait' | 'post' | 'post-instagram';

/** Values for `{placeholder}` texts. An empty value removes the text element. */
export type TemplateTexts = Readonly<Record<string, string>>;

/** Data URLs by the id of an `<image>`. An empty value removes the image. */
export type TemplateImages = Readonly<Record<string, string>>;

const { window } = new JSDOM();

/** Only the font files next to the templates, so that output is reproducible. */
export const fontOptions: NonNullable<ResvgRenderOptions['font']> = {
  fontDirs: [FONT_DIR],
  loadSystemFonts: false,
};

function fontFiles(): string[] {
  return fs
    .readdirSync(FONT_DIR)
    .filter((file) => /\.(ttf|otf)$/i.test(file))
    .sort()
    .map((file) => path.join(FONT_DIR, file));
}

/** Font family names (name ids 1 and 16) from the OpenType `name` table. */
function readFontFamilies(font: Buffer): string[] {
  const families: string[] = [];
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const record = 12 + i * 16;
    if (font.toString('latin1', record, record + 4) !== 'name') continue;
    const table = font.readUInt32BE(record + 8);
    const strings = table + font.readUInt16BE(table + 4);
    for (let n = 0; n < font.readUInt16BE(table + 2); n++) {
      const entry = table + 6 + n * 12;
      const nameId = font.readUInt16BE(entry + 6);
      if (font.readUInt16BE(entry) !== 3 || (nameId !== 1 && nameId !== 16)) {
        continue;
      }
      const start = strings + font.readUInt16BE(entry + 10);
      const bytes = font.subarray(start, start + font.readUInt16BE(entry + 8));
      families.push(Buffer.from(bytes).swap16().toString('utf16le'));
    }
  }
  return families;
}

let knownFamilies: Set<string> | undefined;

/** Resvg replaces an unknown font without a warning, so check it here. */
function assertFontFamily(fontFamily: string | undefined): void {
  knownFamilies ??= new Set(
    fontFiles().flatMap((file) => readFontFamilies(fs.readFileSync(file))),
  );
  const family = fontFamily
    ?.split(',')[0]
    ?.trim()
    .replace(/^["']|["']$/g, '');
  if (family && knownFamilies.has(family)) return;
  throw new Error(
    `Social image template uses the font "${family ?? '(none)'}". Available in ${FONT_DIR}: ${[...knownFamilies].join(', ')}`,
  );
}

const templateCache = new Map<TemplateName, string>();

export function readTemplate(name: TemplateName): string {
  let source = templateCache.get(name);
  if (source === undefined) {
    source = fs.readFileSync(path.join(TEMPLATE_DIR, `${name}.svg`), 'utf8');
    templateCache.set(name, source);
  }
  return source;
}

const versionCache = new Map<TemplateName, string>();

/** Hash of everything besides the page values that affects the image. */
export function getTemplateVersion(name: TemplateName): string {
  let version = versionCache.get(name);
  if (version === undefined) {
    const hash = crypto.createHash('sha256');
    hash.update(`${RENDERER_VERSION}\n${readTemplate(name)}`);
    for (const file of fontFiles()) hash.update(fs.readFileSync(file));
    version = hash.digest('hex');
    versionCache.set(name, version);
  }
  return version;
}

// ---------- Styles and geometry ----------

const INHERITED_PROPERTIES = [
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'letter-spacing',
  'line-height',
] as const;

function readStyle(element: Element): Map<string, string> {
  const style = new Map<string, string>();
  for (const property of INHERITED_PROPERTIES) {
    const value = element.getAttribute(property);
    if (value) style.set(property, value);
  }
  for (const declaration of (element.getAttribute('style') ?? '').split(';')) {
    const colon = declaration.indexOf(':');
    if (colon === -1) continue;
    style.set(
      declaration.slice(0, colon).trim(),
      declaration.slice(colon + 1).trim(),
    );
  }
  return style;
}

function inheritedValue(
  element: Element | null,
  property: string,
): string | undefined {
  if (!element) return undefined;
  return (
    readStyle(element).get(property) ??
    inheritedValue(element.parentElement, property)
  );
}

function serialiseStyle(style: ReadonlyMap<string, string>): string {
  return [...style].map(([key, value]) => `${key}:${value}`).join(';');
}

interface Scale {
  x: number;
  y: number;
}

/** Scale of an element from its own and all outer `transform` attributes. */
function readScale(element: Element | null): Scale {
  if (!element) return { x: 1, y: 1 };
  const scale = readScale(element.parentElement);
  const transform = element.getAttribute('transform') ?? '';
  for (const [, name, args = ''] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const values = args
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const [a = 1, b, c, d = 1] = values;
    if (name === 'scale') {
      scale.x *= a;
      scale.y *= b ?? a;
    } else if (name === 'matrix' && b === 0 && c === 0) {
      scale.x *= a;
      scale.y *= d;
    } else if (name !== 'translate') {
      throw new Error(
        `Text "${element.id}" in a text box cannot use the transform "${transform}".`,
      );
    }
  }
  return scale;
}

function numberAttribute(element: Element, name: string): number {
  const value = Number.parseFloat(element.getAttribute(name) ?? '');
  if (Number.isFinite(value)) return value;
  throw new Error(
    `<${element.tagName} id="${element.id}"> has no valid ${name}.`,
  );
}

function readLineHeight(value: string | undefined): number {
  const number = Number.parseFloat(value ?? '');
  if (!Number.isFinite(number)) return 1;
  return value?.endsWith('%') ? number / 100 : number;
}

// ---------- Text ----------

function replacePlaceholders(text: string, values: TemplateTexts): string {
  return text.replace(/\{([\w-]+)\}/g, (_match, name: string) => {
    const value = values[name];
    if (value !== undefined) return value;
    throw new Error(
      `Unknown placeholder {${name}} in a social image template. Available: ${Object.keys(values).join(', ')}`,
    );
  });
}

function hasOnlyEmptyValues(text: string, values: TemplateTexts): boolean {
  const names = [...text.matchAll(/\{([\w-]+)\}/g)].map((match) => match[1]!);
  return names.length > 0 && names.every((name) => values[name]?.trim() === '');
}

function measureText(content: string, style: string): number {
  const document = new window.DOMParser().parseFromString(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><text/></svg>',
    'image/svg+xml',
  );
  const text = document.documentElement.firstElementChild!;
  text.setAttribute('style', style);
  text.textContent = content;
  const svg = new window.XMLSerializer().serializeToString(document);
  return new Resvg(svg, { font: fontOptions }).getBBox()?.width ?? 0;
}

/**
 * Break a text into balanced lines inside its box. The first baseline stays
 * where it is in the template. The font size decreases when the text is too
 * long for the box.
 */
function flowText(text: Element, box: Element, content: string): void {
  // Inkscape puts each line into a <tspan>, which holds the real position.
  let source = text;
  const style = readStyle(text);
  while (
    source.firstElementChild?.tagName === 'tspan' &&
    source.firstElementChild.textContent?.trim() === text.textContent?.trim()
  ) {
    source = source.firstElementChild;
    for (const [key, value] of readStyle(source)) style.set(key, value);
  }
  for (const property of INHERITED_PROPERTIES) {
    const value =
      style.get(property) ?? inheritedValue(text.parentElement, property);
    if (value) style.set(property, value);
  }
  for (const property of ['inline-size', 'shape-inside', 'white-space']) {
    style.delete(property);
  }
  assertFontFamily(style.get('font-family'));

  const x = source.getAttribute('x') ?? text.getAttribute('x') ?? '0';
  const y = source.getAttribute('y') ?? text.getAttribute('y') ?? '0';
  const fontSize = Number.parseFloat(style.get('font-size') ?? '');
  if (!Number.isFinite(fontSize)) {
    throw new Error(`Text "${text.id}" has no valid font-size.`);
  }
  const lineHeight = readLineHeight(style.get('line-height'));
  const textScale = readScale(text);
  const boxScale = readScale(box);
  const maxWidth = (numberAttribute(box, 'width') * boxScale.x) / textScale.x;
  const maxHeight = (numberAttribute(box, 'height') * boxScale.y) / textScale.y;

  const measureStyle = serialiseStyle(style);
  const widths = new Map<string, number>();
  const measure = (value: string): number => {
    let width = widths.get(value);
    if (width === undefined) {
      width = measureText(value, measureStyle);
      widths.set(value, width);
    }
    return width;
  };

  let size = fontSize;
  let lines: string[];
  for (;;) {
    const ratio = size / fontSize;
    const result = balanceLines(content, maxWidth / ratio, measure);
    lines = result.lines;
    const fits =
      result.width * ratio <= maxWidth &&
      lines.length * size * lineHeight <= maxHeight;
    if (fits || size <= fontSize / 4) break;
    size *= 0.96;
  }

  style.set('font-size', `${size}px`);
  text.setAttribute('style', serialiseStyle(style));
  text.setAttribute('x', x);
  text.setAttribute('y', y);
  text.replaceChildren(
    ...lines.map((line, index) => {
      const tspan = text.ownerDocument.createElementNS(
        'http://www.w3.org/2000/svg',
        'tspan',
      );
      tspan.setAttribute('x', x);
      tspan.setAttribute('dy', index === 0 ? '0' : `${size * lineHeight}`);
      tspan.textContent = line;
      return tspan;
    }),
  );

  // Move the elements below the text down by the height of the extra lines.
  const below = text.ownerDocument.getElementById(`${text.id}-below`);
  if (below) {
    const offset =
      ((lines.length - 1) * size * lineHeight * textScale.y) /
      readScale(below.parentElement).y;
    const transform = below.getAttribute('transform') ?? '';
    below.setAttribute(
      'transform',
      `translate(0 ${offset}) ${transform}`.trim(),
    );
  }
}

function replaceInTextNodes(node: Node, values: TemplateTexts): void {
  for (const child of node.childNodes) {
    if (child.nodeType === child.TEXT_NODE) {
      child.textContent = replacePlaceholders(child.textContent ?? '', values);
    } else {
      replaceInTextNodes(child, values);
    }
  }
}

// ---------- Images ----------

function setHref(image: Element, href: string): void {
  image.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
  image.setAttribute('href', href);
}

/** Resvg does not load linked files, so embed them. */
function embedLinkedImage(image: Element): void {
  const href =
    image.getAttribute('href') ??
    image.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ??
    '';
  if (href.startsWith('data:')) return;
  // Inkscape writes a relative path or a file: URL.
  const file = fileURLToPath(new URL(href, pathToFileURL(`${TEMPLATE_DIR}/`)));
  const extension = path.extname(file).slice(1).toLowerCase();
  const type = { jpg: 'jpeg', svg: 'svg+xml' }[extension] ?? extension;
  const data = fs.readFileSync(file).toString('base64');
  setHref(image, `data:image/${type};base64,${data}`);
}

/** Put texts and images into the SVG source of a template. */
export function fillTemplate(
  source: string,
  texts: TemplateTexts,
  images: TemplateImages = {},
): string {
  const document = new window.DOMParser().parseFromString(
    source,
    'image/svg+xml',
  );

  for (const text of document.querySelectorAll('text')) {
    const content = text.textContent ?? '';
    if (hasOnlyEmptyValues(content, texts)) {
      text.remove();
      continue;
    }
    const box = text.id && document.getElementById(`${text.id}-box`);
    if (box) {
      flowText(text, box, replacePlaceholders(content.trim(), texts));
    } else {
      for (const element of [text, ...text.querySelectorAll('tspan')]) {
        assertFontFamily(inheritedValue(element, 'font-family'));
      }
      replaceInTextNodes(text, texts);
    }
  }

  document.getElementById('guides')?.remove();

  for (const image of document.querySelectorAll('image')) {
    const src = images[image.id];
    if (src === '') image.remove();
    else if (src === undefined) embedLinkedImage(image);
    else setHref(image, src);
  }

  return new window.XMLSerializer().serializeToString(document);
}
