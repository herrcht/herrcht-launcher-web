import type {
  MetaserverDirectory,
  MetaserverServerEntry,
  ServerProbeState,
} from '../types/server';

const DEFAULT_METASERVER_URL =
  import.meta.env.VITE_METASERVER_URL ||
  'https://meta.fgd-sys.site/servers.json';

const REQUEST_TIMEOUT_MS = 8000;

/**
 * Returns true for hosts allowed to use plain HTTP: loopback, RFC 1918
 * private IPv4 ranges, and IPv6 unique-local addresses (fc00::/7).
 */
function isLoopbackOrPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase();

  if (host === 'localhost' || host === '::1' || host === '[::1]') {
    return true;
  }

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const parts = ipv4.slice(1).map(Number);
    if (parts.some((part) => part > 255)) return false;

    const [first, second] = parts;
    return (
      first === 127 || // 127.0.0.0/8 loopback
      first === 10 || // 10.0.0.0/8 private
      (first === 172 && second >= 16 && second <= 31) || // 172.16.0.0/12 private
      (first === 192 && second === 168) // 192.168.0.0/16 private
    );
  }

  // IPv6 literals keep their brackets in URL.hostname; fc00::/7 covers fc.. and fd..
  if (host.startsWith('[fc') || host.startsWith('[fd')) {
    return true;
  }

  return false;
}

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) throw new Error('Enter a server URL.');

  let parsed: URL;
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)) {
    parsed = new URL(trimmed);
  } else {
    // Parsing the candidate as HTTPS identifies host:port input such as
    // localhost:8080 without mistaking the hostname for a URL scheme.
    const candidate = new URL(`https://${trimmed}`);
    const scheme = isLoopbackOrPrivateHost(candidate.hostname) ? 'http' : 'https';
    parsed = new URL(`${scheme}://${trimmed}`);
  }

  if (parsed.username || parsed.password) {
    throw new Error('Server URLs must not contain credentials.');
  }

  const allowsHttp =
    parsed.protocol === 'http:' && isLoopbackOrPrivateHost(parsed.hostname);

  if (parsed.protocol !== 'https:' && !allowsHttp) {
    throw new Error('Only HTTPS URLs are allowed for public servers.');
  }

  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

export function resolveLocalizedDescription(
  server: MetaserverServerEntry,
  preferredLang: string
): string {
  const map = server.descriptions;
  if (map) {
    const exact = map[preferredLang];
    if (exact) return exact;

    const short = preferredLang.split('-')[0].toLowerCase();
    const matchedKey = Object.keys(map).find(
      (k) => k.toLowerCase() === short || k.toLowerCase().startsWith(`${short}-`)
    );
    if (matchedKey && map[matchedKey]) return map[matchedKey];

    if (map['en-US']) return map['en-US'];
    if (map['en']) return map['en'];
  }
  return server.description ?? '';
}

async function fetchWithTimeout(url: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ServerStatusDetails {
  welcome: string;
  motd: string;
  rules: string;
  homepage: string | null;
  termsOfService: string | null;
  codeOfConduct: string | null;
}

export async function fetchServerStatus(
  baseUrl: string,
  language: string
): Promise<ServerStatusDetails> {
  const normalized = normalizeServerUrl(baseUrl);
  const statusUrl = new URL(`${normalized}/api/status`);
  statusUrl.searchParams.set('language', language);
  const response = await fetchWithTimeout(statusUrl.toString());
  if (!response.ok) throw new Error(`Server returned HTTP ${response.status}`);

  const payload: unknown = await response.json();
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid server status response.');
  }
  const data = payload as Record<string, unknown>;
  const links = data.links && typeof data.links === 'object'
    ? data.links as Record<string, unknown>
    : data;
  const stringValue = (value: unknown) => typeof value === 'string' ? value : '';
  const linkValue = (value: unknown): string | null => {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
    } catch {
      return null;
    }
  };

  return {
    welcome: stringValue(data.welcome),
    motd: stringValue(data.motd),
    rules: stringValue(data.rules),
    homepage: linkValue(links.homepage),
    termsOfService: linkValue(links.termsOfService),
    codeOfConduct: linkValue(links.codeOfConduct),
  };
}

export async function fetchServerDirectory(
  directoryUrl = DEFAULT_METASERVER_URL
): Promise<MetaserverDirectory> {
  const response = await fetchWithTimeout(directoryUrl);
  if (!response.ok) {
    throw new Error(`Metaserver returned HTTP ${response.status}`);
  }

  const data = (await response.json()) as Partial<MetaserverDirectory>;
  if (!data || !Array.isArray(data.servers)) {
    throw new Error('Invalid servers.json format: missing servers array.');
  }

  const servers: MetaserverServerEntry[] = data.servers
    .filter((entry): entry is MetaserverServerEntry =>
      Boolean(entry && typeof entry.id === 'string' && typeof entry.baseUrl === 'string')
    )
    .map((entry) => ({
      ...entry,
      languages: Array.isArray(entry.languages) ? entry.languages : [],
      tags: Array.isArray(entry.tags) ? entry.tags : [],
      official: Boolean(entry.official),
    }));

  return {
    schemaVersion: typeof data.schemaVersion === 'number' ? data.schemaVersion : 2,
    lastUpdated: data.lastUpdated,
    servers,
  };
}

export async function probeServer(baseUrl: string): Promise<ServerProbeState> {
  let normalized: string;
  try {
    normalized = normalizeServerUrl(baseUrl);
  } catch (err) {
    return {
      status: 'error',
      error: err instanceof Error ? err.message : 'Invalid server URL',
    };
  }

  const pingUrl = `${normalized}/api/ping?clientTimestamp=${Date.now()}`;
  const versionUrl = `${normalized}/api/version`;

  let pingMs: number | null = null;
  let version: string | null = null;
  let pingOk = false;

  try {
    const start = performance.now();
    const pingRes = await fetchWithTimeout(pingUrl);
    if (pingRes.ok) {
      pingMs = Math.round(performance.now() - start);
      pingOk = true;
    }
  } catch {
    // Continue to /api/version, then report offline/timeout.
  }

  try {
    const verRes = await fetchWithTimeout(versionUrl);
    if (verRes.ok) {
      const json = (await verRes.json()) as { version?: string };
      version = typeof json.version === 'string' ? json.version : null;
    }
  } catch {
    // Ignore an isolated version failure if the ping succeeded.
  }

  if (!pingOk && !version) {
    return {
      status: 'offline',
      pingMs: null,
      version: null,
      error: 'Unreachable or timed out (8s)',
    };
  }

  return {
    status: 'online',
    pingMs,
    version,
    error: null,
  };
}