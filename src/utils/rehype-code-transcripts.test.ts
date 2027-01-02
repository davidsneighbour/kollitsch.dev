// @vitest-environment node
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { describe, expect, it } from 'vitest';
import { rehypeCodeTranscripts } from './rehype-code-transcripts.ts';

function fence(language: string, code = 'example'): string {
  return `<pre><code class="language-${language}">${code}</code></pre>`;
}

function render(html: string): string {
  const tree = fromHtml(html, { fragment: true });
  rehypeCodeTranscripts()(tree);
  return toHtml(tree);
}

describe('rehypeCodeTranscripts', () => {
  it.each(['text', 'plaintext'])(
    'groups a command and %s output in an open disclosure',
    (language) => {
      const command = fence('bash', 'printf test');
      const output = fence(language, '  test\n');
      expect(render(`${command}\n\n${output}`)).toBe(
        '<div class="expressive-code code-transcript">' +
          '<div class="code-transcript-command">Command</div>' +
          command +
          '<details open><summary>Output</summary>' +
          output +
          '</details></div>',
      );
    },
  );

  it('groups each pair independently in a nested list item', () => {
    const first = fence('python') + fence('text');
    const second = fence('bash') + fence('plaintext');
    const html = render(`<ul><li>${first}\n${second}</li></ul>`);
    expect(html).toMatch(
      /^<ul><li><div class="expressive-code code-transcript">/,
    );
    expect(html.match(/<details open>/g)).toHaveLength(2);
  });

  it('preserves blocks separated by prose or a container boundary', () => {
    const html = `${fence('bash')}<p>That returned:</p>${fence('text')}<blockquote>${fence('bash')}</blockquote>${fence('plaintext')}`;
    expect(render(html)).toBe(html);
  });

  it('leaves plain, unlabelled, and successive highlighted blocks independent', () => {
    const html =
      fence('text') +
      fence('plaintext') +
      '<pre><code>unlabelled</code></pre>' +
      fence('text') +
      fence('bash') +
      fence('python');
    expect(render(html)).toBe(html);
  });
});
