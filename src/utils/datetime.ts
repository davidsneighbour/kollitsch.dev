import setup from '@data/setup.json' with { type: 'json' };

/**
 * Formats a Date object into ISO8601 format with local or UTC timezone offset.
 *
 * If the provided timezone is `'UTC'`, the result ends with `'Z'`.
 * Otherwise, the output ends with the local offset in `±hh:mm` format.
 *
 * Format: `YYYY-MM-DDTHH:mm:ssZ` or `YYYY-MM-DDTHH:mm:ss±hh:mm`
 *
 * @param {Date} date - The Date object to format.
 * @param {string} tz - IANA timezone name (e.g. "Asia/Bangkok" or "UTC").
 *                      `'UTC'` results in `Z`-suffix; other zones `±hh:mm`.
 *
 * @returns {string} ISO 8601–compliant datetime string.
 *
 * @example
 * // setup.timezone = "Asia/Bangkok"
 * const date = new Date('2025-06-22T07:50:00Z');
 * formatISO8601Local(date, 'Asia/Bangkok');
 * // → "2025-06-22T14:50:00+07:00"
 *
 * @example
 * formatISO8601Local(date, 'UTC');
 * // → "2025-06-22T07:50:00Z"
 */
export function formatISO8601Local(date: Date, tz?: string): string {
  const timezone = tz ?? setup.timezone;

  // sv-SE locale is used to ensure the date is formatted in a consistent way
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    month: '2-digit',
    second: '2-digit',
    timeZone: timezone,
    year: 'numeric',
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const formatted = `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}`;

  if (tz === 'UTC') return `${formatted}Z`;

  // Read the local time as if it were UTC: the difference to the real time is
  // the offset. Independent of the time zone of the build computer.
  const offsetMinutes = Math.round(
    (Date.parse(`${formatted}Z`) - date.getTime()) / 60000,
  );
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const hh = String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, '0');
  const mm = String(Math.abs(offsetMinutes) % 60).padStart(2, '0');

  return `${formatted}${sign}${hh}:${mm}`;
}

/**
 * Format a Date object as "Monday, 12th December 2024".
 * Hardcoded to English (en-GB) locale; no i18n support.
 *
 * @example
 * formatDateLong(new Date('2024-12-12'))
 * // → "Thursday, 12th December 2024"
 *
 * @param date - A valid Date object
 * @returns The formatted date string
 */
export function formatDateLong(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return '';
  }

  const day = date.getDate();

  // Determine ordinal suffix
  const suffix =
    day % 10 === 1 && day !== 11
      ? 'st'
      : day % 10 === 2 && day !== 12
        ? 'nd'
        : day % 10 === 3 && day !== 13
          ? 'rd'
          : 'th';

  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const month = date.toLocaleDateString('en-GB', { month: 'long' });
  const year = date.getFullYear();

  return `${weekday}, ${day}${suffix} ${month} ${year}`;
}

/**
 * Converts an input (Date or string) to formatted long-date string.
 * Returns empty string on invalid input.
 *
 * @param raw - A Date or ISO/string value
 * @returns Formatted date string
 */
export function formatDisplayDate(raw: Date | string | undefined): string {
  if (raw instanceof Date) return formatDateLong(raw);
  if (typeof raw === 'string') {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? '' : formatDateLong(parsed);
  }
  return '';
}

/** Display parts for a post dateline: publish date plus an optional update. */
export interface Dateline {
  published: string;
  publishedIso: string;
  updated?: string;
  updatedIso?: string;
}

const formatDateShort = (date: Date): string =>
  date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: setup.timezone,
    year: 'numeric',
  });

const toDayKey = (date: Date): string => formatISO8601Local(date).slice(0, 10);

/**
 * Build the dateline shown above a post title, such as
 * "12 October 2026 · updated 3 March 2027". The update is only included
 * when it falls on a later day than the publish date.
 *
 * @example
 * getDateline(new Date('2026-10-12'), new Date('2027-03-03'))
 * // → { published: '12 October 2026', updated: '3 March 2027', ... }
 *
 * @param date - Publish date
 * @param lastModified - Optional last modification date
 * @returns Formatted dateline parts, with ISO dates for `<time datetime>`
 */
export function getDateline(date: Date, lastModified?: Date): Dateline {
  const dateline: Dateline = {
    published: formatDateShort(date),
    publishedIso: toDayKey(date),
  };

  if (
    lastModified instanceof Date &&
    !Number.isNaN(lastModified.getTime()) &&
    toDayKey(lastModified) > dateline.publishedIso
  ) {
    dateline.updated = formatDateShort(lastModified);
    dateline.updatedIso = toDayKey(lastModified);
  }

  return dateline;
}

/**
 * Describe the period of a list of dates in British order, without repeating
 * the parts that both ends share.
 *
 * @example
 * formatDateRange([new Date('2026-12-23'), new Date('2026-05-26')])
 * // → '26 May to 23 December 2026'
 *
 * @param dates - Dates in any order
 * @returns The period, one date when all are on the same day, or ''
 */
export function formatDateRange(dates: Date[]): string {
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const first = sorted.at(0);
  const last = sorted.at(-1);
  if (!first || !last) return '';

  const end = formatDateShort(last);
  const [day, month, year] = formatDateShort(first).split(' ');
  const [, endMonth, endYear] = end.split(' ');

  if (toDayKey(first) === toDayKey(last)) return end;
  if (year !== endYear) return `${day} ${month} ${year} to ${end}`;
  if (month !== endMonth) return `${day} ${month} to ${end}`;
  return `${day} to ${end}`;
}
