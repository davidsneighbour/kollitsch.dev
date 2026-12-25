export interface BalancedLines {
  readonly lines: string[];
  /** Width of the longest line. */
  readonly width: number;
}

/**
 * Break a text into the smallest number of lines that fit `maxWidth`, with
 * nearly equal line lengths, like `text-wrap: balance` in CSS. A line break in
 * the text always starts a new line. A word is never split.
 */
export function balanceLines(
  text: string,
  maxWidth: number,
  measure: (line: string) => number,
): BalancedLines {
  const wrap = (words: readonly string[], limit: number): BalancedLines => {
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const extended = line ? `${line} ${word}` : word;
      if (line && measure(extended) > limit) {
        lines.push(line);
        line = word;
      } else {
        line = extended;
      }
    }
    if (line) lines.push(line);
    return { lines, width: Math.max(0, ...lines.map(measure)) };
  };

  const balance = (paragraph: string): BalancedLines => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let best = wrap(words, maxWidth);
    let low = 0;
    let high = maxWidth;
    while (best.lines.length > 1 && high - low > 1) {
      const middle = (low + high) / 2;
      const candidate = wrap(words, middle);
      if (candidate.lines.length === best.lines.length) {
        best = candidate;
        high = middle;
      } else {
        low = middle;
      }
    }
    return best;
  };

  const paragraphs = text.split('\n').map(balance);
  return {
    lines: paragraphs.flatMap((paragraph) => paragraph.lines),
    width: Math.max(...paragraphs.map((paragraph) => paragraph.width)),
  };
}
