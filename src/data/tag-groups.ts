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
  'laboratory',
  'patrick-versus',
  'programming-music',
];

/** The owner's projects and challenges: they say little about one post. */
export const projectTagIds: readonly string[] = [
  '100-days-to-offload',
  'davidsneighbour',
  'kdev',
];

/** Tags for one version. A card shows the tag that they belong to. */
const parentTagIds: Readonly<Record<string, string>> = {
  'ubuntu-2204': 'ubuntu',
  'ubuntu-2404': 'ubuntu',
  'ubuntu-2510': 'ubuntu',
};

/** Names that differ from the tag id in more than a capital first letter. */
const cardNames: Readonly<Record<string, string>> = {
  ai: 'AI',
  'alpine-js': 'Alpine.js',
  apt: 'APT',
  cli: 'CLI',
  css: 'CSS',
  'for-the-ocd-inflicted': 'For the OCD inflicted',
  github: 'GitHub',
  gitignore: '.gitignore',
  gitlab: 'GitLab',
  gohugo: 'Hugo',
  golang: 'Go',
  'how-to': 'How-to',
  html: 'HTML',
  javascript: 'JavaScript',
  node: 'Node.js',
  npm: 'npm',
  'self-improvement': 'Self-improvement',
  'star-trek': 'Star Trek',
  svg: 'SVG',
  'today-i-learned': 'Today I learned',
  'trent-reznor': 'Trent Reznor',
  typescript: 'TypeScript',
  vscode: 'VS Code',
  'wes-anderson': 'Wes Anderson',
  wordpress: 'WordPress',
};

/** A topic with fewer posts does not help to compare cards. */
const MIN_TOPIC_POSTS = 3;

/**
 * Picks the one tag that a post card shows: the series of the post, otherwise
 * its topic with the most posts. A rare topic comes after the format, because
 * a label that appears once does not help to compare cards.
 *
 * @param ids - the tag ids of one post
 * @param counts - number of posts per tag id
 */
export function pickCardTag(
  ids: readonly string[],
  counts: ReadonlyMap<string, number>,
): string | undefined {
  const series = ids.find(
    (id) => seriesTagIds.includes(id) && !projectTagIds.includes(id),
  );
  if (series) return series;

  const count = (id: string) => counts.get(id) ?? 0;
  const byCount = ids
    .map((id) => parentTagIds[id] ?? id)
    .sort((a, b) => count(b) - count(a));
  const topic = byCount.find((id) => getTagGroup(id) === 'topic');
  if (topic && count(topic) >= MIN_TOPIC_POSTS) return topic;
  return byCount.find((id) => getTagGroup(id) === 'format') ?? topic;
}

/** The name of a tag on a card, for example `VS Code` for `vscode`. */
export function getCardName(id: string): string {
  const words = id.replaceAll('-', ' ');
  return cardNames[id] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

export function getTagGroup(id: string): TagGroup {
  if (formatTagIds.includes(id)) return 'format';
  if (seriesTagIds.includes(id)) return 'series';
  return 'topic';
}
