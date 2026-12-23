/**
 * Matching rules for the tag search on `/tags/`. Pure, so that the browser
 * script in `TagFilter.astro` and the unit tests share one implementation.
 */

export interface TagSearchResult {
  /** `literal` when labels contain the query, `fuzzy` when they only resemble it. */
  kind: 'literal' | 'fuzzy' | 'none';
  /** Index of each matching label, with the character positions that
   * matched. The list is empty for a typing error that no position explains. */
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
 * Whether two words are equal, or differ by one wrong, missing, extra, or
 * swapped letter.
 */
export function isWithinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;

  let i = 0;
  while (a[i] === b[i]) i += 1;

  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}

/** Shorter words are too often one letter away from an unrelated tag. */
const MIN_TYPO_LENGTH = 4;

/** Longest stretch of a label that a fuzzy match may cover, per query letter. */
const MAX_FUZZY_SPREAD = 1.5;

/** Status text for the view without a search. */
export function describeTagCount(visible: number, total: number): string {
  return visible === total
    ? `${total} tags`
    : `Showing ${visible} of ${total} tags`;
}

/**
 * Searches labels for a query in three steps, and stops at the first step that
 * finds something, so that weaker matches never dilute better ones:
 *
 * 1. labels that contain the query,
 * 2. labels, or single words in them, that are one typing error away,
 * 3. labels that contain the characters of the query in order, close together.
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

  if (needle.length >= MIN_TYPO_LENGTH) {
    haystacks.forEach((haystack, index) => {
      const words = [haystack, ...haystack.split('-')];
      if (words.some((word) => isWithinOneEdit(word, needle))) {
        matches.set(index, fuzzyPositions(haystack, needle) ?? []);
      }
    });
    if (matches.size > 0) return { kind: 'fuzzy', matches };
  }

  haystacks.forEach((haystack, index) => {
    const positions = fuzzyPositions(haystack, needle);
    if (!positions) return;
    const spread = (positions.at(-1) ?? 0) - (positions[0] ?? 0) + 1;
    if (spread <= needle.length * MAX_FUZZY_SPREAD) {
      matches.set(index, positions);
    }
  });
  return { kind: matches.size > 0 ? 'fuzzy' : 'none', matches };
}
