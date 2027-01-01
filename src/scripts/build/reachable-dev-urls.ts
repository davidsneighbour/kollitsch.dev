/**
 * Removes dev server URLs that nothing listens on from the startup output.
 *
 * Vite adds every hostname in the HTTPS certificate to its list of local URLs
 * and does not check them against the bind address. The mkcert certificate
 * (`npm run dev:certs`) also covers `localhost`, `127.0.0.1`, and `::1`, so a
 * server that listens only on a LAN address still advertises
 * `https://localhost:4321/`, which refuses the connection.
 */
import type { Plugin, ResolvedServerUrls } from 'vite';

/** Hosts that bind to every interface, so each listed URL is reachable. */
const WILDCARD_HOSTS = new Set(['0.0.0.0', '::', '0000:0000:0000:0000:0000:0000:0000:0000']);

/**
 * Keep only the URLs on the configured host. Returns the list unchanged when
 * the server binds to all interfaces, when no specific host is configured, or
 * when no URL matches the host.
 */
export function reachableUrls(
  urls: ResolvedServerUrls,
  host: string | boolean | undefined,
): ResolvedServerUrls {
  if (typeof host !== 'string' || WILDCARD_HOSTS.has(host)) return urls;

  const hostname = host.includes(':') ? `[${host}]` : host;
  const isOnHost = (url: string): boolean => new URL(url).hostname === hostname;
  const local = urls.local.filter(isOnHost);
  const network = urls.network.filter(isOnHost);

  return local.length + network.length > 0 ? { ...urls, local, network } : urls;
}

/** Vite plugin that applies `reachableUrls()` after the dev server listens. */
export function reachableDevUrls(): Plugin {
  return {
    apply: 'serve',
    configureServer(server) {
      const listen = server.listen.bind(server);
      server.listen = async (port, isRestart) => {
        const result = await listen(port, isRestart);
        if (server.resolvedUrls) {
          server.resolvedUrls = reachableUrls(
            server.resolvedUrls,
            server.config.server.host,
          );
        }
        return result;
      };
    },
    name: 'reachable-dev-urls',
  };
}
