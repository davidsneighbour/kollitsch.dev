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

/** Words up to this length are often the start of an unrelated word. */
const SHORT_WORD = 4;

/** Pagefind always returns something similar. More than this is noise. */
export const MAX_WEAK_RESULTS = 5;

/** Length of a passage in words. The page cuts it after two lines. */
const PASSAGE_LENGTH = 40;
/** Words before the match, so that the match is on the first two lines. */
const PASSAGE_LEAD = 6;

/** A piece of text, marked when it matches the query. */
export interface TextPart {
  isMatch: boolean;
  text: string;
}

/**
 * Lowercase words of a text, without punctuation around or between them.
 * "C#" and "C++" keep their ending, because it is part of the name.
 */
export function splitWords(text: string): string[] {
  return (
    text
      .toLowerCase()
      .match(/[\p{L}\p{N}]+(?:(?:#|\+\+)(?![\p{L}\p{N}]))?/gu) ?? []
  );
}

function commonPrefixLength(a: string, b: string): number {
  let length = 0;
  while (length < a.length && a[length] === b[length]) length += 1;
  return length;
}

/** Whether a found word contains the query word, or shares its word stem. */
export function isRealMatch(queryWord: string, foundWord: string): boolean {
  if (foundWord.includes(queryWord)) return true;
  // "cors" is not "core", and "sass" is not "sas".
  if (queryWord.length <= SHORT_WORD) return queryWord === `${foundWord}s`;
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

/** Whether the index cannot tell this word from its first letter, as in "C#". */
export function hasSymbol(word: string): boolean {
  return /[#+]$/.test(word);
}

/** Whether a word of the text is the word of the query, not only a part of it. */
function matchesText(text: string, queryWords: readonly string[]): boolean {
  const joined = text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const words = [...splitWords(text), joined];
  return queryWords.some((query) =>
    words.some((word) =>
      // One or two letters are inside almost every word.
      query.length < 3 ? word === query : isRealMatch(query, word),
    ),
  );
}

/** Splits a text at its spaces, and marks the words that match the query. */
export function markMatches(text: string, query: string): TextPart[] {
  const queryWords = splitWords(query);
  return joinParts(
    text
      .split(/(\s+)/)
      .filter(Boolean)
      .flatMap((word) =>
        matchesText(word, queryWords)
          ? markWord(word)
          : [{ isMatch: false, text: word }],
      ),
  );
}

/** Marks a word, but not the punctuation around it. */
function markWord(word: string): TextPart[] {
  const [, before = '', name = '', after = ''] =
    word.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}#+]*)$/su) ?? [];
  return [
    { isMatch: false, text: before },
    { isMatch: true, text: name },
    { isMatch: false, text: after },
  ].filter(({ text }) => text !== '');
}

function joinParts(parts: readonly TextPart[]): TextPart[] {
  const joined: TextPart[] = [];
  for (const part of parts) {
    const last = joined.at(-1);
    if (last && last.isMatch === part.isMatch) last.text += part.text;
    else joined.push({ ...part });
  }
  return joined;
}

/** Whether a text, such as a title, answers every word of the query. */
export function matchesWholeQuery(text: string, query: string): boolean {
  const queryWords = splitWords(query);
  return (
    queryWords.length > 0 &&
    queryWords.every((word) => matchesText(text, [word]))
  );
}

/**
 * The part of the content with the most matches, with "…" where it is cut.
 * `locations` are the positions of the matches in the words of the content.
 * Returns nothing when only the title matches.
 */
export function createPassage(
  content: string,
  locations: readonly number[],
  title = '',
): TextPart[] {
  const words = content.split(/\s+/).filter(Boolean);
  const titleWords = title.split(/\s+/).filter(Boolean);
  // The content starts with the title, which is above the passage already.
  const hasTitle = splitWords(words.slice(0, titleWords.length).join(' '))
    .join(' ')
    .startsWith(splitWords(title).join(' '));
  const first = hasTitle ? titleWords.length : 0;
  const matches = [...new Set(locations)]
    .filter((position) => position >= first && position < words.length)
    .sort((a, b) => a - b);

  let best: number | undefined;
  let bestScore = 0;
  for (const start of matches) {
    // Different words count more than the same word again.
    const near = matches.filter((at) => at >= start && at < start + 15);
    const different = new Set(
      near.flatMap((at) => splitWords(words[at] ?? '')),
    );
    const score = different.size * 10 + near.length;
    if (score > bestScore) {
      best = start;
      bestScore = score;
    }
  }
  if (best === undefined) return [];

  // Start at the sentence when its beginning is near.
  const earliest = Math.max(first, best - PASSAGE_LEAD);
  let from = earliest;
  for (let at = best; at > earliest; at -= 1) {
    if (/[.!?:]$/.test(words[at - 1] ?? '')) {
      from = at;
      break;
    }
  }
  const isSentenceStart =
    from === first || /[.!?:]$/.test(words[from - 1] ?? '');
  const to = Math.min(words.length, from + PASSAGE_LENGTH);

  const parts: TextPart[] = [];
  if (!isSentenceStart) parts.push({ isMatch: false, text: '… ' });
  for (let at = from; at < to; at += 1) {
    const word = words[at] ?? '';
    if (at > from) parts.push({ isMatch: false, text: ' ' });
    if (matches.includes(at)) parts.push(...markWord(word));
    else parts.push({ isMatch: false, text: word });
  }
  if (to < words.length) parts.push({ isMatch: false, text: ' …' });
  return joinParts(parts);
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
