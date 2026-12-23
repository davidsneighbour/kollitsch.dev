/**
 * The site search, shared by `/find/` and the header. Runs in the browser on
 * the Pagefind index. Returns data only; the components render it.
 */

import {
  correctWord,
  createPassage,
  describeSearch,
  findMissingWords,
  hasSymbol,
  isSimilarWord,
  MAX_WEAK_RESULTS,
  markMatches,
  matchesWholeQuery,
  pickBestWords,
  pickTopicWords,
  type SearchSummary,
  splitWords,
  type TextPart,
} from './site-search.pure.ts';

export interface ResultData {
  content: string;
  locations: number[];
  meta: Record<string, string>;
  url: string;
}

export interface SearchResult {
  data: () => Promise<ResultData>;
  id: string;
}

/** The parts of Pagefind and the site that a search needs. */
export interface SearchIndex {
  /** Throws when the index cannot be reached */
  check: () => Promise<void>;
  /** Words to correct typing errors with, the most used first */
  loadWords: () => Promise<string[]>;
  search: (query: string) => Promise<SearchResult[]>;
}

export interface SearchAnswer extends SearchSummary {
  results: SearchResult[];
  status: string;
}

/** A result as text parts, equal in both searches. */
export interface ResultView {
  meta: string;
  text: TextPart[];
  title: TextPart[];
  url: string;
}

/** Results that are enough to see whether a word really matches. */
const SAMPLE = 10;

const MARK_CLASS =
  'rounded-sm bg-primary-200 text-primary-900 dark:bg-primary-800 dark:text-primary-50';

/** All matched words. The locations are their positions in the content. */
function listMatches({ content, locations, meta }: ResultData): string[] {
  const words = content.split(/\s+/);
  return [
    ...locations.map((position) => words[position] ?? ''),
    meta['title'] ?? '',
    meta['description'] ?? '',
  ];
}

const loadSample = (results: readonly SearchResult[]) =>
  Promise.all(results.slice(0, SAMPLE).map((result) => result.data()));

/** The words that have no real match in the results of the query. */
async function findMissing(
  index: SearchIndex,
  query: string,
  results: readonly SearchResult[],
): Promise<string[]> {
  const matches = (await loadSample(results)).flatMap(listMatches);
  const ids = new Set(results.map(({ id }) => id));
  const missing: string[] = [];
  for (const word of findMissingWords(query, matches)) {
    // The sample can be too small. Quotes switch the search for similar words
    // off, so this looks through all results.
    const exact = (await index.search(`"${word}"`)).filter(({ id }) =>
      ids.has(id),
    );
    const isFound = hasSymbol(word)
      ? (await loadSample(exact)).some(({ content }) =>
          splitWords(content).includes(word),
        )
      : exact.length > 0;
    if (!isFound) missing.push(word);
  }
  return missing;
}

/** The pages with a word, or nothing when the index only has similar words. */
async function findPages(
  index: SearchIndex,
  word: string,
): Promise<Set<string> | undefined> {
  const results = await index.search(word);
  if (results.length === 0) return undefined;
  if ((await findMissing(index, word, results)).length > 0) return undefined;
  return new Set(results.map(({ id }) => id));
}

/** Results with a word that begins like the query, for example another form. */
async function findSimilar(
  word: string,
  results: readonly SearchResult[],
): Promise<SearchResult[]> {
  const sample = await loadSample(results);
  return results
    .slice(0, SAMPLE)
    .filter((_, position) => {
      const data = sample[position];
      return (
        data !== undefined &&
        listMatches(data)
          .flatMap(splitWords)
          .some((found) => isSimilarWord(word, found))
      );
    })
    .slice(0, MAX_WEAK_RESULTS);
}

/**
 * Searches for all words of the query. When no page has them all, it corrects
 * typing errors, and uses the words that occur together.
 */
export async function runSearch(
  index: SearchIndex,
  typed: string,
): Promise<SearchAnswer> {
  const answer = (
    results: SearchResult[],
    changes: Partial<SearchSummary> = {},
  ): SearchAnswer => {
    const summary: SearchSummary = {
      corrections: [],
      dropped: [],
      isSimilar: false,
      missing: [],
      query: typed,
      total: results.length,
      ...changes,
    };
    return { ...summary, results, status: describeSearch(typed, summary) };
  };

  const all = await index.search(typed);
  if (all.length > 0 && (await findMissing(index, typed, all)).length === 0) {
    return answer(all);
  }
  // Pagefind also returns nothing when it cannot download a part of the index.
  await index.check();

  const topic = pickTopicWords(typed);
  const pages = new Map<string, Set<string>>();
  const corrections: [string, string][] = [];
  const missing: string[] = [];
  for (const word of topic) {
    const own = await findPages(index, word);
    if (own) {
      pages.set(word, own);
      continue;
    }
    // Without the word list, the search still works for correct words.
    const known = correctWord(word, await index.loadWords().catch(() => []));
    const corrected = known && (await findPages(index, known));
    if (known && corrected) {
      corrections.push([word, known]);
      pages.set(known, corrected);
    } else {
      missing.push(word);
    }
  }

  if (pages.size === 0) {
    const [word, ...others] = topic;
    const similar =
      word && others.length === 0
        ? await findSimilar(word, await index.search(word))
        : [];
    return answer(similar, { isSimilar: similar.length > 0, missing });
  }

  const best = pickBestWords(pages);
  const query = best.join(' ');
  return answer(await index.search(query), {
    corrections: corrections.filter(([, known]) => best.includes(known)),
    dropped: [...pages.keys()].filter((word) => !best.includes(word)),
    missing,
    query,
  });
}

/** Chooses the texts of a result, and marks what matches. */
export function createResultView(data: ResultData, query: string): ResultView {
  const title = data.meta['title'] ?? data.url;
  const description = data.meta['description'] ?? '';
  // The title shows why the result is here, so the text can say what it is
  // about. Otherwise the text must show the match.
  const passage =
    description !== '' && matchesWholeQuery(title, query)
      ? []
      : createPassage(data.content, data.locations, title);
  return {
    // Most results are posts, and their date shows that.
    meta: data.meta['published'] ?? data.meta['type'] ?? '',
    text: passage.length > 0 ? passage : markMatches(description, query),
    title: markMatches(title, query),
    url: data.url,
  };
}

/** Adds text parts to an element. Never uses HTML from the index. */
export function appendParts(
  target: HTMLElement,
  parts: readonly TextPart[],
): void {
  for (const { isMatch, text } of parts) {
    if (!isMatch) {
      target.append(text);
      continue;
    }
    const mark = document.createElement('mark');
    mark.className = MARK_CLASS;
    mark.textContent = text;
    target.append(mark);
  }
}

interface PagefindModule {
  init: () => Promise<void>;
  search: (query: string) => Promise<{ results: SearchResult[] }>;
}

let sharedIndex: SearchIndex | undefined;

/** Repeats a download only after it failed. */
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= load().catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

async function fetchOk(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/** The index of this site. Downloads nothing before the first search. */
export function getSearchIndex(base: string): SearchIndex {
  if (sharedIndex) return sharedIndex;
  const load = once(async () => {
    const module: PagefindModule = await import(
      /* @vite-ignore */ `${base}/pagefind/pagefind.js`
    );
    await module.init();
    return module;
  });
  sharedIndex = {
    check: async () => {
      await fetchOk(`${base}/pagefind/pagefind-entry.json`, {
        cache: 'no-store',
      });
    },
    loadWords: once(async () =>
      (await fetchOk(`${base}/find/words.json`)).json(),
    ),
    search: async (query) => (await (await load()).search(query)).results,
  };
  return sharedIndex;
}
