---
title: Contact page
tags: []
created: 2026-12-23T00:00:00+07:00
updated: 2026-12-23T00:00:00+07:00
---

The page `/connect/` shows the contact form first and the social profiles second. The visual rules are in the "Contact Page" section of `DESIGN.md`.

## File locations

| Part | File |
| --- | --- |
| Page and profile heading | `src/pages/connect.md` |
| Layout, form, and browser script | `src/layouts/ContentPageConnect.astro` |
| Validation rules and messages | `src/utils/contact-form.pure.ts` |
| Endpoint `/api/send-email` | `src/worker.ts` |
| Tests | `src/utils/contact-form.pure.test.ts`, `src/worker.test.ts`, `src/test/contact-form.spec.ts` |

## Validation and responses

The browser and the Worker use the same validation module. Change rules and messages there, not in the layout or the Worker.

| Result | Status | Body | Display |
| --- | --- | --- | --- |
| Sent | `200` | `message` | A confirmation replaces the form and gets focus |
| Invalid fields | `400` | `error`, `errors` by field | Each error below its field; focus on the first one |
| Delivery failure | `502` | `error` | One message above the button with a link to WhatsApp; the text is kept |
| No answer from Resend within 15 seconds | `504` | `error` | The connection message, because delivery is unknown |
| No connection, or no answer within 20 seconds | none | none | One message above the button; the text is kept |

Without JavaScript, the form is hidden and a link to WhatsApp shows instead.

Only an entry in `errors` marks a field. The confirmation and the introduction both say that a reply usually comes within a few days; change both together.

## Draft

The browser script keeps the text of an unsent form in `sessionStorage` under the key `kdev-contact-draft`. The text survives navigation in the same tab. Sending the message or closing the tab deletes it. After sending, name and address stay in the form until the page is left, so that a visitor can correct a wrong address. The privacy policy describes this key; change both together.

## Test the states in development

The development server never sends an email. Add these query parameters to `/connect/`:

* `scenario`: `success` (default), `email-missing`, `invalid-email`, `message-missing`, `server-500`, `network`, or `stalled`. It sets the simulated response.
* `preview=1`: shows the scenario when the page loads.
* `toolbar=1`: adds a button for each scenario.
