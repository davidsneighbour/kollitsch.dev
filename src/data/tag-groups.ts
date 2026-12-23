/**
 * Groups for the tag overview at `/tags/`.
 *
 * Only formats and series are listed. Every other tag is a topic, so a new tag
 * needs no entry here unless it describes a kind of post, a series, or one of
 * the site owner's own projects.
 */
export type TagGroup = 'topic' | 'format' | 'series';

/** Tags that say what kind of post it is, not what it is about. */
export const formatTagIds: readonly string[] = [
  'bookmarks',
  'how-to',
  'links',
  'me-now',
  'notes',
  'quickie',
  'today-i-learned',
  'video',
];

/** Tags that collect the posts of one series or one of the owner's projects. */
export const seriesTagIds: readonly string[] = [
  '100-days-to-offload',
  'davidsneighbour',
  'for-the-ocd-inflicted',
  'kdev',
  'kurzschnitte',
  'lab-notes',
  'laboratory',
  'patrick-versus',
  'programming-music',
];

/** The owner's projects and challenges: they say little about one post. */
const projectTagIds: readonly string[] = [
  '100-days-to-offload',
  'davidsneighbour',
  'kdev',
];

/**
 * Picks the one tag that a post card shows: the series of the post, otherwise
 * its topic with the most posts, otherwise its format.
 *
 * @param tags - the tags of one post
 * @param counts - number of posts per tag id
 */
export function pickCardTag<T extends { id: string }>(
  tags: readonly T[],
  counts: ReadonlyMap<string, number>,
): T | undefined {
  const series = tags.find(
    ({ id }) => seriesTagIds.includes(id) && !projectTagIds.includes(id),
  );
  if (series) return series;

  const byCount = [...tags].sort(
    (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0),
  );
  return (
    byCount.find(({ id }) => getTagGroup(id) === 'topic') ??
    byCount.find(({ id }) => getTagGroup(id) === 'format')
  );
}

export function getTagGroup(id: string): TagGroup {
  if (formatTagIds.includes(id)) return 'format';
  if (seriesTagIds.includes(id)) return 'series';
  return 'topic';
}
