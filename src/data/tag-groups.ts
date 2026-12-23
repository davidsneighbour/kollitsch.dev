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
  'link',
  'links',
  'me-now',
  'notes',
  'quickie',
  'quicky',
  'today-i-learned',
  'video',
];

/** Tags that collect the posts of one series or one of the owner's projects. */
export const seriesTagIds: readonly string[] = [
  '100-days-to-offload',
  'davidsneighbour',
  'for-the-ocd-inflicted',
  'kdev',
  'kollitsch-dev',
  'kurzschnitte',
  'lab-notes',
  'laboratory',
  'patrick-versus',
  'programming-music',
];

export function getTagGroup(id: string): TagGroup {
  if (formatTagIds.includes(id)) return 'format';
  if (seriesTagIds.includes(id)) return 'series';
  return 'topic';
}
