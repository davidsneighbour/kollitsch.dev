// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  readContactErrors,
  readContactValues,
  validateContact,
} from './contact-form.pure';

const valid = {
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: '',
  message: 'Hello.',
};

describe('readContactValues', () => {
  it('trims text and ignores values that are not strings', () => {
    expect(
      readContactValues({ email: 7, firstName: ' Ada ', message: 'Hello.' }),
    ).toEqual({
      email: '',
      firstName: 'Ada',
      lastName: '',
      message: 'Hello.',
    });
  });

  it('accepts input that is not an object', () => {
    expect(readContactValues(null).email).toBe('');
  });
});

describe('validateContact', () => {
  it('accepts a message without a last name', () => {
    expect(validateContact(valid)).toEqual({});
  });

  it('reports all missing fields together', () => {
    expect(Object.keys(validateContact(readContactValues({}))).sort()).toEqual([
      'email',
      'firstName',
      'message',
    ]);
  });

  it('reports an incomplete email address', () => {
    expect(validateContact({ ...valid, email: 'ada@example' }).email).toContain(
      'full email',
    );
  });
});

describe('readContactErrors', () => {
  it('returns errors for known fields only', () => {
    expect(
      readContactErrors({ errors: { email: 'Wrong.', other: 'Ignored.' } }),
    ).toEqual({
      email: 'Wrong.',
    });
  });

  it('does not assign a delivery failure to a field', () => {
    expect(
      readContactErrors({ error: 'Unable to send your message right now.' }),
    ).toEqual({});
  });
});
