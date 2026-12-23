// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './worker';

const env = {
  ASSETS: {
    fetch: async () => new Response('asset response'),
  },
  RESEND_API_KEY: 'test-key',
  RESEND_FROM: 'from@example.com',
  RESEND_TO: 'to@example.com',
};

describe('worker hostname handling', () => {
  it('redirects www requests to the apex hostname and preserves the path and query', async () => {
    const response = await worker.fetch(new Request('https://www.kollitsch.dev/blog/?page=2'), env);

    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('https://kollitsch.dev/blog/?page=2');
  });

  it('serves apex requests from static assets', async () => {
    const response = await worker.fetch(new Request('https://kollitsch.dev/blog/'), env);

    await expect(response.text()).resolves.toBe('asset response');
  });
});

describe('worker SocialSpec CORS preflight', () => {
  it('answers OPTIONS for SocialSpec files with CORS headers', async () => {
    const response = await worker.fetch(
      new Request('https://kollitsch.dev/.well-known/following.opml', { method: 'OPTIONS' }),
      env,
    );

    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('access-control-allow-headers')).toContain('If-None-Match');
  });

  it('serves GET for SocialSpec files from static assets', async () => {
    const response = await worker.fetch(
      new Request('https://kollitsch.dev/.well-known/contact.vcf'),
      env,
    );

    await expect(response.text()).resolves.toBe('asset response');
  });
});

describe('worker contact endpoint', () => {
  const send = (payload: unknown) =>
    worker.fetch(
      new Request('https://kollitsch.dev/api/send-email', {
        body: JSON.stringify(payload),
        method: 'POST',
      }),
      env,
    );
  const contact = { email: 'ada@example.com', firstName: 'Ada', message: 'Hello.' };

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns all field errors in one response and sends nothing', async () => {
    const resend = vi.fn();
    vi.stubGlobal('fetch', resend);

    const response = await send({});
    const body = (await response.json()) as { errors: Record<string, string> };

    expect(response.status).toBe(400);
    expect(Object.keys(body.errors).sort()).toEqual(['email', 'firstName', 'message']);
    expect(resend).not.toHaveBeenCalled();
  });

  it('rejects a filled honeypot without sending', async () => {
    const resend = vi.fn();
    vi.stubGlobal('fetch', resend);

    expect((await send({ ...contact, honeyPot: 'x' })).status).toBe(400);
    expect(resend).not.toHaveBeenCalled();
  });

  it('reports a delivery failure without field errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await send(contact);

    expect(response.status).toBe(502);
    expect(await response.json()).not.toHaveProperty('errors');
  });

  it('reports an unconfirmed delivery when Resend does not answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('Timed out', 'TimeoutError');
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect((await send(contact)).status).toBe(504);
  });

  it('sends a valid message with the visitor as the reply address', async () => {
    const resend = vi.fn(async (_url: string, _init: RequestInit) => new Response('{}'));
    vi.stubGlobal('fetch', resend);

    expect((await send(contact)).status).toBe(200);
    expect(JSON.parse(String(resend.mock.calls[0]?.[1].body))).toMatchObject({
      reply_to: 'ada@example.com',
      subject: 'New message from Ada',
    });
  });
});
