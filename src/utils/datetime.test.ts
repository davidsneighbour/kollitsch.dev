// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import {
  formatDateLong,
  formatDateRange,
  formatDisplayDate,
  formatISO8601Local,
  getDateline,
} from './datetime.ts';

describe('formatISO8601Local', () => {
  const originalTz = process.env['TZ'];

  afterEach(() => {
    if (originalTz === undefined) delete process.env['TZ'];
    else process.env['TZ'] = originalTz;
  });

  it.each(['UTC', 'Asia/Bangkok', 'America/New_York'])(
    'gives the same result on a computer in %s',
    (tz) => {
      process.env['TZ'] = tz;
      const date = new Date('2026-10-01T05:53:04.799+07:00');
      expect(formatISO8601Local(date)).toBe('2026-10-01T05:53:04+07:00');
      expect(formatISO8601Local(date, 'America/New_York')).toBe(
        '2026-09-30T18:53:04-04:00',
      );
    },
  );

  it('formats with a Z suffix when tz is UTC', () => {
    const date = new Date('2025-06-22T07:50:00Z');
    expect(formatISO8601Local(date, 'UTC')).toBe('2025-06-22T07:50:00Z');
  });

  it('formats with a numeric offset for a named timezone', () => {
    const date = new Date('2025-06-22T07:50:00Z');
    expect(formatISO8601Local(date, 'Asia/Bangkok')).toBe(
      '2025-06-22T14:50:00+07:00',
    );
  });

  it('falls back to the configured site timezone when tz is omitted', () => {
    const date = new Date('2025-06-22T07:50:00Z');
    // setup.json timezone is Asia/Bangkok
    expect(formatISO8601Local(date)).toBe('2025-06-22T14:50:00+07:00');
  });
});

describe('formatDateLong', () => {
  it('formats a date with weekday, ordinal day, month and year', () => {
    expect(formatDateLong(new Date('2024-12-12T00:00:00'))).toBe(
      'Thursday, 12th December 2024',
    );
  });

  it.each([
    ['2024-01-01T00:00:00', '1st'],
    ['2024-01-02T00:00:00', '2nd'],
    ['2024-01-03T00:00:00', '3rd'],
    ['2024-01-04T00:00:00', '4th'],
    ['2024-01-11T00:00:00', '11th'],
    ['2024-01-12T00:00:00', '12th'],
    ['2024-01-13T00:00:00', '13th'],
    ['2024-01-21T00:00:00', '21st'],
  ])('applies the correct ordinal suffix for %s', (iso, suffix) => {
    expect(formatDateLong(new Date(iso))).toContain(suffix);
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatDateLong(new Date('not-a-date'))).toBe('');
  });

  it('returns an empty string for a non-Date value', () => {
    expect(formatDateLong('2024-12-12' as unknown as Date)).toBe('');
  });
});

describe('formatDisplayDate', () => {
  it('formats a Date instance', () => {
    expect(formatDisplayDate(new Date('2024-12-12T00:00:00'))).toBe(
      'Thursday, 12th December 2024',
    );
  });

  it('parses and formats a valid date string', () => {
    expect(formatDisplayDate('2024-12-12T00:00:00')).toBe(
      'Thursday, 12th December 2024',
    );
  });

  it('returns an empty string for an invalid date string', () => {
    expect(formatDisplayDate('not-a-date')).toBe('');
  });

  it('returns an empty string for undefined', () => {
    expect(formatDisplayDate(undefined)).toBe('');
  });
});

describe('getDateline', () => {
  it('formats the publish date in British order with an ISO day', () => {
    const dateline = getDateline(new Date('2026-10-12T05:00:00Z'));
    expect(dateline).toEqual({
      published: '12 October 2026',
      publishedIso: '2026-10-12',
    });
  });

  it('adds the update when it falls on a later day', () => {
    const dateline = getDateline(
      new Date('2026-10-12T05:00:00Z'),
      new Date('2027-03-03T05:00:00Z'),
    );
    expect(dateline.updated).toBe('3 March 2027');
    expect(dateline.updatedIso).toBe('2027-03-03');
  });

  it('omits an update on the same day or earlier', () => {
    const date = new Date('2026-10-12T05:00:00Z');
    expect(getDateline(date, new Date('2026-10-12T09:00:00Z')).updated).toBe(
      undefined,
    );
    expect(getDateline(date, new Date('2025-01-01T00:00:00Z')).updated).toBe(
      undefined,
    );
  });

  it('ignores an invalid update date', () => {
    const date = new Date('2026-10-12T05:00:00Z');
    expect(getDateline(date, new Date('nope')).updated).toBeUndefined();
  });
});

describe('formatDateRange', () => {
  const range = (...days: string[]) =>
    formatDateRange(days.map((day) => new Date(`${day}T05:00:00Z`)));

  it('puts the older date first and shares the year', () => {
    expect(range('2026-12-23', '2026-08-01', '2026-05-26')).toBe(
      '26 May to 23 December 2026',
    );
  });

  it('shares the month', () => {
    expect(range('2024-06-08', '2024-06-03')).toBe('3 to 8 June 2024');
  });

  it('keeps both years when they differ', () => {
    expect(range('2024-01-02', '2023-12-30')).toBe(
      '30 December 2023 to 2 January 2024',
    );
  });

  it('gives one date for one day, and nothing for no dates', () => {
    expect(range('2024-06-03', '2024-06-03')).toBe('3 June 2024');
    expect(range()).toBe('');
  });
});
