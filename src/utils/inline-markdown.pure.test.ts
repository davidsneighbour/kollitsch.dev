// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  inlineMarkdownToText,
  renderInlineMarkdown,
} from './inline-markdown.pure.ts';

const source = 'See the [blog post](/blog/a/) and `code`.\nIt is *new*.\n';

describe('renderInlineMarkdown', () => {
  it('renders links and emphasis without a paragraph', () => {
    expect(renderInlineMarkdown(source)).toBe(
      'See the <a href="/blog/a/">blog post</a> and <code>code</code>.\nIt is <em>new</em>.',
    );
  });

  it('escapes HTML', () => {
    expect(renderInlineMarkdown('<b>x</b>')).toBe('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('inlineMarkdownToText', () => {
  it('keeps only the text, on one line', () => {
    expect(inlineMarkdownToText(source)).toBe(
      'See the blog post and code. It is new.',
    );
  });

  it('leaves plain text unchanged', () => {
    const text = 'Posts about KOLLITSCH.dev* and "internal" decisions.';
    expect(inlineMarkdownToText(text)).toBe(text);
  });
});
