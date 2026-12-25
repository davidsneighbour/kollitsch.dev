// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  fillTemplate,
  getTemplateVersion,
  readTemplate,
  type TemplateName,
} from './template.ts';

const texts = {
  author: 'Author',
  byline: 'First line\nSecond line',
  date: 'Date',
  'site-title': 'Site',
  title: 'Title',
};

const svg = (content: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${content}</svg>`;

const boxed = (height: number, attributes = ''): string =>
  svg(
    `<text id="title" x="40" y="90" ${attributes} style="font-family:'Changa One';font-size:60px">{title}</text>
     <g id="title-below"><text y="120" style="font-family:'Exo 2 Light'">by {author}</text></g>
     <g id="guides"><rect id="title-box" width="600" height="${height}"/></g>`,
  );

const longTitle = 'A long title that does not fit on one line of the image';

const fontSize = (output: string): number =>
  Number(/font-size:([\d.]+)px/.exec(output)?.[1]);

describe('fillTemplate', () => {
  it('replaces placeholders and escapes the values', () => {
    const output = fillTemplate(
      svg(`<text style="font-family:'Changa One'">by {author}</text>`),
      { ...texts, author: 'A & <B>' },
    );
    expect(output).toContain('by A &amp; &lt;B&gt;');
  });

  it('removes a text when all of its values are empty', () => {
    const output = fillTemplate(
      svg(`<text style="font-family:'Changa One'">{date}</text>`),
      { ...texts, date: '' },
    );
    expect(output).not.toContain('<text');
  });

  it('breaks a long text into lines and moves the elements below it', () => {
    const output = fillTemplate(boxed(400), { ...texts, title: longTitle });
    const lines = output.match(/<tspan/g)?.length ?? 0;
    expect(lines).toBeGreaterThan(1);
    expect(output).toContain(`translate(0 ${(lines - 1) * 60})`);
    expect(fontSize(output)).toBe(60);
  });

  it('decreases the font size when the text is too long for the box', () => {
    const output = fillTemplate(boxed(70), { ...texts, title: longTitle });
    expect(fontSize(output)).toBeLessThan(60);
  });

  it('includes the scale of a text that was resized in the editor', () => {
    const plain = fillTemplate(boxed(400), { ...texts, title: longTitle });
    const scaled = fillTemplate(boxed(400, 'transform="scale(2)"'), {
      ...texts,
      title: longTitle,
    });
    expect(scaled.match(/<tspan/g)!.length).toBeGreaterThan(
      plain.match(/<tspan/g)!.length,
    );
  });

  it('takes position and style from the line elements of Inkscape', () => {
    const output = fillTemplate(
      svg(
        `<text id="title" style="font-size:10px"><tspan x="7" y="8" style="font-family:'Changa One';font-size:60px">{title}</tspan></text>
         <rect id="title-box" width="600" height="400"/>`,
      ),
      texts,
    );
    expect(output).toMatch(/<text[^>]* x="7" y="8"/);
    expect(fontSize(output)).toBe(60);
  });

  it('removes the guides', () => {
    expect(fillTemplate(boxed(400), texts)).not.toContain('title-box');
  });

  it('sets, removes, and embeds images', () => {
    const source = svg(
      '<image id="cover" href="missing.jpg"/><image id="portrait" href="missing.png"/><image href="../../assets/images/defaults/social-media.svg"/>',
    );
    const output = fillTemplate(source, texts, {
      cover: 'data:image/png;base64,AA',
      portrait: '',
    });
    expect(output).toContain('href="data:image/png;base64,AA"');
    expect(output).not.toContain('portrait');
    expect(output).toContain('href="data:image/svg+xml;base64,');
  });

  it('reports an unknown placeholder and an unknown font', () => {
    expect(() =>
      fillTemplate(
        svg(`<text style="font-family:'Changa One'">{nope}</text>`),
        texts,
      ),
    ).toThrow('{nope}');
    expect(() =>
      fillTemplate(svg('<text style="font-family:Nope">x</text>'), texts),
    ).toThrow('"Nope"');
  });
});

describe('templates', () => {
  const names: TemplateName[] = [
    'default',
    'portrait',
    'post',
    'post-instagram',
  ];

  it.each(names)('%s.svg can be filled', (name) => {
    const output = fillTemplate(readTemplate(name), texts, {
      cover: '',
      portrait: '',
    });
    expect(output).toContain('Title');
    expect(output).not.toMatch(/\{[\w-]+\}/);
  });

  it('gives every template its own version', () => {
    expect(new Set(names.map(getTemplateVersion)).size).toBe(names.length);
  });
});
