import type {
  MetaserverDirectory,
  MetaserverServerEntry,
  ServerProbeState,
} from '../types/server';

const DEFAULT_METASERVER_URL =
  import.meta.env.VITE_METASERVER_URL ||
  'https://meta.fgd-sys.site/servers.json';

const REQUEST_TIMEOUT_MS = 8000;

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  const parsed = new URL(trimmed);

  const isLocal =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1';

  if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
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
    // Continua para checar /api/version ou reportar offline/timeout
  }

  try {
    const verRes = await fetchWithTimeout(versionUrl);
    if (verRes.ok) {
      const json = (await verRes.json()) as { version?: string };
      version = typeof json.version === 'string' ? json.version : null;
    }
  } catch {
    // Ignora falha isolada de versão se o ping respondeu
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