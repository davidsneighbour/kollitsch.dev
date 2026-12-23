// Contact form rules, shared by the browser form
// (src/layouts/ContentPageConnect.astro) and the Worker endpoint
// (src/worker.ts), so both always report the same errors.

export type ContactField = 'firstName' | 'lastName' | 'email' | 'message';
export type ContactValues = Record<ContactField, string>;
export type ContactErrors = Partial<Record<ContactField, string>>;

const contactFields: readonly ContactField[] = [
  'firstName',
  'lastName',
  'email',
  'message',
];
// Dots only between other characters: no double, leading, or trailing dots.
const emailPattern = /^[^\s@.]+(?:\.[^\s@.]+)*@[^\s@.]+(?:\.[^\s@.]+)+$/;

function property(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null
    ? (source as Record<string, unknown>)[key]
    : undefined;
}

/** Trim a text value; everything that is not a string becomes empty. */
export function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Read the known contact fields from untrusted input. */
export function readContactValues(source: unknown): ContactValues {
  return {
    email: textValue(property(source, 'email')),
    firstName: textValue(property(source, 'firstName')),
    lastName: textValue(property(source, 'lastName')),
    message: textValue(property(source, 'message')),
  };
}

/** Return every problem at once, by field. An empty object means valid. */
export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};

  if (!values.firstName) errors.firstName = 'Please enter your first name.';

  if (!values.email) {
    errors.email = 'Please enter your email address, so that I can reply.';
  } else if (!emailPattern.test(values.email)) {
    errors.email =
      'Please enter a full email address, for example name@example.com.';
  }

  if (!values.message) errors.message = 'Please write a message.';

  return errors;
}

/**
 * Read field errors from an endpoint response. Only errors that the endpoint
 * assigns to a known field count; a delivery failure never marks a field.
 */
export function readContactErrors(body: unknown): ContactErrors {
  const source = property(body, 'errors');
  const errors: ContactErrors = {};

  for (const field of contactFields) {
    const message = textValue(property(source, field));
    if (message) errors[field] = message;
  }

  return errors;
}
