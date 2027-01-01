// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { reachableUrls } from './reachable-dev-urls.ts';

const lan = 'https://192.168.1.201:4321/';
const certificateUrls = [
  'https://localhost:4321/',
  'https://127.0.0.1:4321/',
  'https://[::1]:4321/',
];

describe('reachableUrls', () => {
  it('drops certificate hostnames when the server binds to a LAN address', () => {
    expect(
      reachableUrls({ local: certificateUrls, network: [lan] }, '192.168.1.201'),
    ).toEqual({ local: [], network: [lan] });
  });

  it('keeps the loopback URL when the server binds to it', () => {
    const urls = { local: [...certificateUrls, lan], network: [] };
    expect(reachableUrls(urls, '127.0.0.1').local).toEqual(['https://127.0.0.1:4321/']);
    expect(reachableUrls(urls, '::1').local).toEqual(['https://[::1]:4321/']);
    expect(reachableUrls(urls, 'localhost').local).toEqual(['https://localhost:4321/']);
  });

  it.each([true, false, undefined, '0.0.0.0', '::'])('keeps every URL for host %s', (host) => {
    const urls = { local: certificateUrls, network: [lan] };
    expect(reachableUrls(urls, host)).toBe(urls);
  });

  it('keeps every URL when none matches the host', () => {
    const urls = { local: certificateUrls, network: [lan] };
    expect(reachableUrls(urls, 'dev.example')).toBe(urls);
  });
});
