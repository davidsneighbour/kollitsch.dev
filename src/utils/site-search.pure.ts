/**
 * Rules for the site search on `/find/` and in the header. Pure, so that both
 * searches and the unit tests share one implementation.
 */

import {
  isWithinOneEdit,
  normaliseTagLabel,
  searchTagLabels,
} from './tag-search.pure.ts';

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

/** Words that only begin like the query are a guess, so show few of them. */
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

/** Words of a question that say nothing about its topic. */
const FILLER_WORDS = new Set(
  `a about after all also am an and any are as at be before but by can could did
  do does doing for from get give had has have he help her him his how i if in
  into is it its just like make me my need no not of on one or our out please
  she should so some than that the their them then there these they this those
  to too up us use using want was way we were what when where which who why will
  with without would you your`.split(/\s+/),
);

/** More words than this do not make a question clearer. */
const MAX_WORDS = 8;

/** The words of a query that describe its topic. */
export function pickTopicWords(query: string): string[] {
  const words = [...new Set(splitWords(query))];
  const topic = words.filter((word) => !FILLER_WORDS.has(word));
  return (topic.length > 0 ? topic : words).slice(0, MAX_WORDS);
}

/** Shorter words are too often one letter away from an unrelated word. */
const MIN_TYPO_LENGTH = 5;

/** The words of titles and tags that can correct a query, most used first. */
export function listKnownWords(texts: readonly string[]): string[] {
  const counts = new Map<string, number>();
  for (const text of texts) {
    // Titles can contain HTML.
    for (const word of splitWords(text.replace(/<[^>]*>/g, ' '))) {
      if (word.length < MIN_TYPO_LENGTH - 1 || /^\d+$/.test(word)) continue;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .map(([word]) => word);
}

/** The first known word that is one typing error away. */
export function correctWord(
  word: string,
  knownWords: readonly string[],
): string | undefined {
  if (word.length < MIN_TYPO_LENGTH) return undefined;
  return knownWords.find(
    (known) => known !== word && isWithinOneEdit(word, known),
  );
}

/** Whether at least half of the query word is the beginning of the found word. */
export function isSimilarWord(queryWord: string, foundWord: string): boolean {
  return (
    commonPrefixLength(queryWord, foundWord) >=
    Math.max(5, Math.ceil(queryWord.length / 2))
  );
}

/** One or two pages are often a coincidence, so these groups count less. */
const FEW_PAGES = [0, 0.7, 0.85];

/**
 * The words to search when no page has all of them: those that occur together,
 * and of these the group that says most. A rare word says more than a common
 * one, and the last words of a question more than the first, because they
 * usually name the topic ("rename git branch"). `pages` holds the pages of
 * each word, in the order of the query.
 */
export function pickBestWords(
  pages: ReadonlyMap<string, ReadonlySet<string>>,
): string[] {
  const words = [...pages].slice(0, MAX_WORDS).map(([word, ids], position) => ({
    ids,
    value: Math.log(1 + 1000 / ids.size) * (1 + position / (2 * pages.size)),
    word,
  }));
  let best: string[] = [];
  let bestScore = 0;
  for (let group = 1; group < 2 ** words.length; group += 1) {
    const chosen = words.filter((_, index) => group & (1 << index));
    const together = [...(chosen[0]?.ids ?? [])].filter((page) =>
      chosen.every(({ ids }) => ids.has(page)),
    ).length;
    const value = chosen.reduce((sum, item) => sum + item.value, 0);
    const score = value * (FEW_PAGES[together] ?? 1);
    if (score > bestScore) {
      best = chosen.map(({ word }) => word);
      bestScore = score;
    }
  }
  return best;
}

/** What a search found, and how it had to change the query. */
export interface SearchSummary {
  /** Pairs of a typed word and the known word that replaced it */
  corrections: readonly (readonly [string, string])[];
  /** Topic words that occur in the index, but not together with the others */
  dropped: readonly string[];
  /** Whether the results only begin like the query */
  isSimilar: boolean;
  /** Words without a match in the index */
  missing: readonly string[];
  /** The query that the results belong to */
  query: string;
  total: number;
}

const MAX_NAME_LENGTH = 60;

function quote(text: string): string {
  // Quotes around a phrase are part of the query syntax.
  const name = text.replace(/^"+|"+$/g, '');
  return name.length > MAX_NAME_LENGTH
    ? `"${name.slice(0, MAX_NAME_LENGTH).trimEnd()}…"`
    : `"${name}"`;
}

/** Status text for a finished search. */
export function describeSearch(typed: string, summary: SearchSummary): string {
  const { corrections, dropped, isSimilar, missing, query, total } = summary;
  if (total === 0) return `No results for ${quote(typed)}.`;
  const noun = total === 1 ? 'result' : 'results';
  if (isSimilar) {
    return `No exact match for ${quote(typed)}. ${total} similar ${noun}`;
  }

  const notes: string[] = [];
  if (missing.length > 0) {
    notes.push(`No match for ${missing.map(quote).join(', ')}.`);
  }
  if (dropped.length > 0) notes.push('No post has all words.');
  if (corrections.length > 0) {
    return [...notes, `Did you mean ${quote(query)}? ${total} ${noun}`].join(
      ' ',
    );
  }
  if (notes.length === 0 && typed.startsWith('"') && query !== typed) {
    notes.push('No exact match for the phrase.');
  }
  return [...notes, `${total} ${noun} for ${quote(query)}`].join(' ');
}
