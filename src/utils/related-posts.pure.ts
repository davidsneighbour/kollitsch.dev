// src/utils/related-posts.pure.ts

import { projectTagIds, seriesTagIds } from '../data/tag-groups.ts';

/** Longest text that is embedded for one post, in characters. */
export const MAX_INPUT_LENGTH = 900;

/** The parts of a post that say what it is about. */
export interface RelatedPostSource {
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
  /** Raw Markdown or MDX body */
  readonly body: string;
}

/** A post with its embedding, ready for ranking. */
export interface EmbeddedPost {
  readonly id: string;
  /** Posts of one series share this value */
  readonly series?: string | undefined;
  /** Unit-length vector, so that the dot product is the cosine similarity */
  readonly vector: ArrayLike<number>;
}

export interface RankOptions {
  /** Largest number of matches for one post */
  readonly limit: number;
  /** Matches below this similarity are dropped */
  readonly minScore: number;
}

/** Text of the Markdown headings, without those inside code blocks. */
export function extractHeadings(body: string): string[] {
  const headings: string[] = [];
  let fence: string | undefined;
  for (const line of body.split(/\r?\n/)) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence)) fence = undefined;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const heading = /^#{2,6}\s+(.+)$/.exec(line)?.[1];
    if (heading) headings.push(heading.trim());
  }
  return headings;
}

/**
 * Builds the text that is embedded for one post. Project tags are left out:
 * most posts have one, so they say nothing about the topic.
 */
export function buildRelatedInput(post: RelatedPostSource): string {
  const tags = post.tags.filter((tag) => !projectTagIds.includes(tag));
  return [
    post.title,
    post.description,
    tags.join(', '),
    ...extractHeadings(post.body),
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, MAX_INPUT_LENGTH);
}

/** The series that a post belongs to; projects do not count as a series. */
export function getPostSeries(tags: readonly string[]): string | undefined {
  return tags.find(
    (tag) => seriesTagIds.includes(tag) && !projectTagIds.includes(tag),
  );
}

export function dotProduct(a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (a.length !== b.length) {
    throw new Error(`Vector lengths differ: ${a.length} and ${b.length}.`);
  }
  let sum = 0;
  for (let index = 0; index < a.length; index += 1) {
    sum += (a[index] ?? 0) * (b[index] ?? 0);
  }
  return sum;
}

/**
 * Finds the best matches for each post, best first. Each list has at most one
 * post per series, because the posts of a series are nearly identical to the
 * model and would fill the list. Posts without a match are left out.
 */
export function rankRelatedPosts(
  posts: readonly EmbeddedPost[],
  { limit, minScore }: RankOptions,
): Record<string, string[]> {
  const related: Record<string, string[]> = {};
  for (const post of posts) {
    const candidates = posts
      .filter((other) => other.id !== post.id)
      .map((other) => ({
        id: other.id,
        score: dotProduct(post.vector, other.vector),
        series: other.series,
      }))
      .filter(({ score }) => score >= minScore)
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

    const usedSeries = new Set<string>();
    const matches: string[] = [];
    for (const { id, series } of candidates) {
      if (matches.length === limit) break;
      if (series) {
        if (usedSeries.has(series)) continue;
        usedSeries.add(series);
      }
      matches.push(id);
    }
    if (matches.length > 0) related[post.id] = matches;
  }
  return related;
}

/**
 * Turns stored ids into entries, in the stored order. Ids without an entry are
 * skipped, so a deleted or unpublished post never gets a link.
 */
export function resolveRelatedPosts<TEntry extends { readonly id: string }>(
  ids: readonly string[],
  entries: readonly TEntry[],
): TEntry[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
