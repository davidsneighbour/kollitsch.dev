import type { Element, Root, RootContent } from 'hast';

const OUTPUT_LANGUAGES = new Set(['text', 'plaintext']);

function fenceLanguage(node: RootContent | undefined): string | undefined {
  if (node?.type !== 'element' || node.tagName !== 'pre') return;
  const code = node.children[0];
  if (code?.type !== 'element' || code.tagName !== 'code') return;
  const classes = code.properties.className;
  if (!Array.isArray(classes)) return;
  const language = classes.find(
    (value) => typeof value === 'string' && value.startsWith('language-'),
  );
  return typeof language === 'string'
    ? language.slice('language-'.length)
    : undefined;
}

function transcript(command: Element, output: Element): Element {
  return {
    children: [
      {
        children: [{ type: 'text', value: 'Command' }],
        properties: { className: ['code-transcript-command'] },
        tagName: 'div',
        type: 'element',
      },
      command,
      {
        children: [
          {
            children: [{ type: 'text', value: 'Output' }],
            properties: {},
            tagName: 'summary',
            type: 'element',
          },
          output,
        ],
        properties: { open: true },
        tagName: 'details',
        type: 'element',
      },
    ],
    properties: { className: ['expressive-code', 'code-transcript'] },
    tagName: 'div',
    type: 'element',
  };
}

function groupFences(parent: Root | Element): void {
  const children = parent.children;
  for (let index = 0; index < children.length; index++) {
    const command = children[index];
    if (command?.type !== 'element') continue;
    if (command.tagName !== 'pre') {
      groupFences(command);
      continue;
    }

    const language = fenceLanguage(command);
    if (!language || OUTPUT_LANGUAGES.has(language)) continue;

    let outputIndex = index + 1;
    let output = children[outputIndex];
    while (output?.type === 'text' && output.value.trim() === '') {
      output = children[++outputIndex];
    }
    if (
      output?.type === 'element' &&
      OUTPUT_LANGUAGES.has(fenceLanguage(output) ?? '')
    ) {
      children.splice(
        index,
        outputIndex - index + 1,
        transcript(command, output),
      );
    }
  }
}

/** Groups sibling fences before Expressive Code renders each block. */
export function rehypeCodeTranscripts() {
  return (tree: Root): void => {
    groupFences(tree);
  };
}
