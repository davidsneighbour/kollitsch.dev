/**
 * Matching rules for the tag search on `/tags/`. Pure, so that the browser
 * script in `TagFilter.astro` and the unit tests share one implementation.
 */

export interface TagSearchResult {
  /** `literal` when labels contain the query, `fuzzy` when they only resemble it. */
  kind: 'literal' | 'fuzzy' | 'none';
  /** Index of each matching label, with the character positions that matched. */
  matches: Map<number, number[]>;
}

/**
 * Lowercases a label and replaces every separator with a dash. The replacement
 * is one-to-one, so positions in the result are valid in the original label.
 */
export function normaliseTagLabel(label: string): string {
  return label.toLowerCase().replace(/[\s_]/g, '-');
}

/**
 * Brings typed text into the form of a normalised label: no leading hash
 * marks, and one dash for each run of spaces, underscores, or dashes.
 */
export function normaliseTagQuery(query: string): string {
  return query
    .toLowerCase()
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Finds the characters of `needle` in order within `haystack`. Works from the
 * right, so that the positions cluster around the last, most complete run
 * ("how" in "john-lithgow" marks the "h" of "lithgow", not that of "john").
 */
export function fuzzyPositions(
  haystack: string,
  needle: string,
): number[] | null {
  const positions: number[] = new Array(needle.length);
  let i = needle.length - 1;
  for (let j = haystack.length - 1; j >= 0 && i >= 0; j -= 1) {
    if (haystack[j] === needle[i]) {
      positions[i] = j;
      i -= 1;
    }
  }
  return i < 0 ? positions : null;
}

/**
 * Searches labels for a query. Fuzzy matches are a fallback: they are returned
 * only when no label contains the query, so they never dilute real matches.
 */
export function searchTagLabels(
  labels: readonly string[],
  query: string,
): TagSearchResult {
  const needle = normaliseTagQuery(query);
  const matches = new Map<number, number[]>();
  if (needle === '') return { kind: 'none', matches };

  const haystacks = labels.map(normaliseTagLabel);

  haystacks.forEach((haystack, index) => {
    const start = haystack.indexOf(needle);
    if (start === -1) return;
    matches.set(
      index,
      Array.from({ length: needle.length }, (_, offset) => start + offset),
    );
  });
  if (matches.size > 0) return { kind: 'literal', matches };

  haystacks.forEach((haystack, index) => {
    const positions = fuzzyPositions(haystack, needle);
    if (positions) matches.set(index, positions);
  });
  return { kind: matches.size > 0 ? 'fuzzy' : 'none', matches };
}
