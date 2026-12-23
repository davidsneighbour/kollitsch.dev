import { githubContributions, type ContributionsEnv } from './github-contributions.ts';
import { readContactValues, textValue, validateContact } from './utils/contact-form.pure.ts';
import { isSocialSpecPath, SOCIALSPEC_CORS_HEADERS } from './utils/socialspec.pure.ts';

interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env extends ContributionsEnv {
  ASSETS: AssetFetcher;
  RESEND_API_KEY: string;
  RESEND_FROM: string;
  RESEND_TO: string;
}

const contactPath = '/api/send-email';
const apexHostname = 'kollitsch.dev';
const wwwHostname = `www.${apexHostname}`;
const resendEndpoint = 'https://api.resend.com/emails';
// Shorter than the limit in the browser, so that the visitor gets this answer.
const resendTimeout = 15_000;

function redirectWwwToApex(url: URL): Response {
  url.hostname = apexHostname;

  return Response.redirect(url.toString(), 301);
}

function jsonResponse(body: Record<string, unknown>, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...init.headers,
    },
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

async function sendContactEmail(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: 'POST, OPTIONS',
      },
    });
  }

  if (request.method !== 'POST') {
    return jsonResponse(
      { error: 'Method not allowed.' },
      {
        status: 405,
        headers: {
          Allow: 'POST, OPTIONS',
        },
      },
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (textValue((payload as { honeyPot?: unknown } | null)?.honeyPot)) {
    return jsonResponse({ error: 'Bot submission rejected.' }, { status: 400 });
  }

  const contact = readContactValues(payload);
  const errors = validateContact(contact);

  if (Object.keys(errors).length > 0) {
    return jsonResponse({ error: 'Please check the marked fields.', errors }, { status: 400 });
  }

  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
  const html = [
    '<h1>New contact form submission</h1>',
    `<p><strong>Name:</strong> ${escapeHtml(fullName)}</p>`,
    `<p><strong>Email:</strong> ${escapeHtml(contact.email)}</p>`,
    '<p><strong>Message:</strong></p>',
    `<p>${escapeHtml(contact.message).replaceAll('\n', '<br>')}</p>`,
  ].join('');
  const text = [
    'New contact form submission',
    '',
    `Name: ${fullName}`,
    `Email: ${contact.email}`,
    '',
    contact.message,
  ].join('\n');

  let resendResponse: Response;

  try {
    resendResponse = await fetch(resendEndpoint, {
      method: 'POST',
      signal: AbortSignal.timeout(resendTimeout),
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.RESEND_FROM,
        to: [env.RESEND_TO],
        reply_to: contact.email,
        subject: `New message from ${fullName}`,
        html,
        text,
      }),
    });
  } catch (error) {
    // No answer from Resend: the message may or may not have been sent.
    console.error('Contact form email delivery got no answer.', error);

    return jsonResponse(
      { error: 'Unable to confirm that your message was sent.' },
      { status: 504 },
    );
  }

  if (!resendResponse.ok) {
    console.error('Contact form email delivery failed.', {
      status: resendResponse.status,
      statusText: resendResponse.statusText,
    });

    return jsonResponse(
      { error: 'Unable to send your message right now. Please try again later.' },
      { status: 502 },
    );
  }

  return jsonResponse({ message: 'Thank you for your message!' });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === wwwHostname) {
      return redirectWwwToApex(url);
    }

    if (url.pathname === '/api/github-contributions') {
      return githubContributions(request, env);
    }

    if (url.pathname === contactPath) {
      return sendContactEmail(request, env);
    }

    // Static assets do not answer OPTIONS. SocialSpec clients may send
    // `If-None-Match`, which is not CORS-safelisted and triggers a preflight.
    if (request.method === 'OPTIONS' && isSocialSpecPath(url.pathname)) {
      return new Response(null, { status: 204, headers: SOCIALSPEC_CORS_HEADERS });
    }

    return env.ASSETS.fetch(request);
  },
};
