/**
 * Matching rules for the tag search on `/tags/`. Pure, so that the browser
 * script in `TagFilter.astro` and the unit tests share one implementation.
 */

export interface TagSearchResult {
  /** `literal` when a word in a label, or an alias, starts with the query,
   * `fuzzy` when labels only resemble it. */
  kind: 'literal' | 'fuzzy' | 'none';
  /** Index of each matching label, with the character positions that
   * matched. The list is empty when the label does not contain the query, for
   * example after a match with an alias. */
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

/**
 * Position of `needle` at the start of a word in `haystack`, or -1. A word
 * starts after any character that is not a letter or digit.
 */
export function wordStartIndex(haystack: string, needle: string): number {
  let index = haystack.indexOf(needle);
  while (index > 0 && /[\p{L}\p{N}]/u.test(haystack[index - 1] ?? '')) {
    index = haystack.indexOf(needle, index + 1);
  }
  return index;
}

/** One or two letters occur in too many tags to be a useful guess. */
const MIN_GUESS_LENGTH = 3;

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
 * 1. labels with a word that starts with the query, and aliases that start
 *    with it,
 * 2. labels that contain the query inside a word, and labels, aliases, or
 *    single words in them that are one typing error away,
 * 3. labels that contain the characters of the query in order, close together.
 *
 * `aliases` holds the other names of each label, at the same index.
 */
export function searchTagLabels(
  labels: readonly string[],
  query: string,
  aliases: readonly (readonly string[])[] = [],
): TagSearchResult {
  const needle = normaliseTagQuery(query);
  const matches = new Map<number, number[]>();
  if (needle === '') return { kind: 'none', matches };

  const haystacks = labels.map(normaliseTagLabel);
  const otherNames = labels.map((_, index) =>
    (aliases[index] ?? []).map(normaliseTagLabel),
  );
  const run = (start: number) =>
    start === -1
      ? []
      : Array.from({ length: needle.length }, (_, offset) => start + offset);

  haystacks.forEach((haystack, index) => {
    const start = wordStartIndex(haystack, needle);
    const isAlias = otherNames[index]?.some((name) => name.startsWith(needle));
    if (start !== -1 || isAlias) matches.set(index, run(start));
  });
  if (matches.size > 0) return { kind: 'literal', matches };
  if (needle.length < MIN_GUESS_LENGTH) return { kind: 'none', matches };

  haystacks.forEach((haystack, index) => {
    const start = haystack.indexOf(needle);
    if (start !== -1) {
      matches.set(index, run(start));
      return;
    }
    if (needle.length < MIN_TYPO_LENGTH) return;
    const names = [haystack, ...(otherNames[index] ?? [])];
    const words = names.flatMap((name) => [name, ...name.split('-')]);
    if (words.some((word) => isWithinOneEdit(word, needle))) {
      matches.set(index, fuzzyPositions(haystack, needle) ?? []);
    }
  });
  if (matches.size > 0) return { kind: 'fuzzy', matches };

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
