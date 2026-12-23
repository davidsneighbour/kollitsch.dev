/**
 * Rules for the site search on `/find/`. Pure, so that the browser script in
 * `Search.astro` and the unit tests share one implementation.
 */

import { normaliseTagLabel, searchTagLabels } from './tag-search.pure.ts';

export interface SearchTag {
  aliases?: string[];
  count: number;
  label: string;
  url: string;
}

/** Matomo does not need every one or two letter query. */
const MIN_TRACKED_LENGTH = 3;

/**
 * What may be left of a query word after the part that it shares with a found
 * word. The index compares word stems, so "running" also finds "run". Any
 * other remainder means that the index shortened an unknown word.
 */
const WORD_ENDING =
  /^(?:e|y|i|(?:([a-z])\1?)?(?:e?s|e?d|ing|ings|ers?|ies|ied|ly|ions?|ations?|ments?|ness|able|al|ive|ity))$/;

/** Lowercase words of a text, without punctuation around or between them. */
export function splitWords(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function commonPrefixLength(a: string, b: string): number {
  let length = 0;
  while (length < a.length && a[length] === b[length]) length += 1;
  return length;
}

/** Whether a found word contains the query word, or shares its word stem. */
export function isRealMatch(queryWord: string, foundWord: string): boolean {
  if (foundWord.includes(queryWord)) return true;
  const shared = commonPrefixLength(queryWord, foundWord);
  return (
    shared >= 3 &&
    WORD_ENDING.test(queryWord.slice(shared)) &&
    (shared === foundWord.length || WORD_ENDING.test(foundWord.slice(shared)))
  );
}

/** The words of a query without a real match in the words of the results. */
export function findMissingWords(
  query: string,
  matched: readonly string[],
): string[] {
  const found = new Set(matched.flatMap(splitWords));
  // "node.js" is one word in a text, but two in `splitWords()`.
  for (const text of matched) {
    found.add(text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
  }
  return [...new Set(splitWords(query))].filter(
    (word) => ![...found].some((candidate) => isRealMatch(word, candidate)),
  );
}

/** Status text for a finished search. */
export function describeResults(
  query: string,
  total: number,
  missingWords: readonly string[] = [],
): string {
  // Quotes around a phrase are part of the query syntax.
  const name = `"${query.replace(/^"+|"+$/g, '')}"`;
  if (total === 0) return `No results for ${name}.`;
  const noun = total === 1 ? 'result' : 'results';
  if (missingWords.length === 0) return `${total} ${noun} for ${name}`;
  const isWholeQuery = missingWords.length === new Set(splitWords(query)).size;
  const words = missingWords.map((word) => `"${word}"`).join(', ');
  return isWholeQuery
    ? `No exact match for ${name}. ${total} similar ${noun}`
    : `No exact match for ${words}. ${total} similar ${noun}`;
}

/**
 * Tags to offer above the results: those that match the whole query, or else
 * those whose name is one of its words. Keeps the order of `tags`.
 */
export function findMatchingTags(
  tags: readonly SearchTag[],
  query: string,
  limit = 5,
): SearchTag[] {
  const { kind, matches } = searchTagLabels(
    tags.map((tag) => tag.label),
    query,
    tags.map((tag) => tag.aliases ?? []),
  );
  if (kind === 'literal') {
    return tags.filter((_, index) => matches.has(index)).slice(0, limit);
  }

  const words = new Set(splitWords(query));
  return tags
    .filter((tag) =>
      [tag.label, ...(tag.aliases ?? [])].some((name) =>
        words.has(normaliseTagLabel(name)),
      ),
    )
    .slice(0, limit);
}

/** Tags that resemble the query, for example after a typing error. */
export function findSimilarTags(
  tags: readonly SearchTag[],
  query: string,
  limit = 5,
): SearchTag[] {
  const { kind, matches } = searchTagLabels(
    tags.map((tag) => tag.label),
    query,
    tags.map((tag) => tag.aliases ?? []),
  );
  if (kind !== 'fuzzy') return [];
  return tags.filter((_, index) => matches.has(index)).slice(0, limit);
}

/** Single words to try when a query of several words finds nothing. */
export function suggestShorterQueries(query: string, limit = 4): string[] {
  const words = [...new Set(splitWords(query))].filter(
    (word) => word.length > 2,
  );
  return words.length > 1 ? words.slice(0, limit) : [];
}

/** The address of the search page with, or without, a query. */
export function withQuery(href: string, param: string, query: string): string {
  const url = new URL(href);
  if (query === '') url.searchParams.delete(param);
  else url.searchParams.set(param, query);
  return url.href;
}

/** Whether a settled search is worth one event in the search statistics. */
export function shouldTrack(query: string, lastTracked: string): boolean {
  return query.length >= MIN_TRACKED_LENGTH && query !== lastTracked;
}
