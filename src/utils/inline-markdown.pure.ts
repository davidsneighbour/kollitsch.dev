import MarkdownIt from 'markdown-it';

const md = new MarkdownIt();

/** Renders one line of Markdown (links, emphasis, code) without a paragraph. */
export function renderInlineMarkdown(source: string): string {
  return md.renderInline(source.trim());
}

/**
 * Removes the Markdown syntax and keeps the text, for places that cannot show
 * links, such as a meta description or a card that is one link itself.
 */
export function inlineMarkdownToText(source: string): string {
  const [inline] = md.parseInline(source.trim(), {});
  return (inline?.children ?? [])
    .map((token) =>
      token.type === 'softbreak' || token.type === 'hardbreak'
        ? ' '
        : token.content,
    )
    .join('');
}
