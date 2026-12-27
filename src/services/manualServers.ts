import type { ManualServerEntry } from '../types/server';
import { normalizeServerUrl } from './discovery';

const STORAGE_KEY = 'herrcht-manual-servers';

interface StoredManualServer {
  id?: unknown;
  name?: unknown;
  url?: unknown;
  createdAt?: unknown;
}

function isStoredManualServer(value: unknown): value is StoredManualServer {
  return Boolean(value) && typeof value === 'object';
}

function createId(): string {
  return `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function deriveName(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * Normalizes and validates a user-provided URL, enforcing the same policy
 * as `normalizeServerUrl()` (HTTPS required for public hosts).
 */
export function normalizeManualServerUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Enter a server URL.');
  }
  return normalizeServerUrl(trimmed);
}

/**
 * Reads saved manual servers from localStorage. Entries that fail parsing or
 * no longer satisfy the URL policy are skipped silently.
 */
export function loadManualServers(): ManualServerEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const entries: ManualServerEntry[] = [];
    for (const item of parsed) {
      if (!isStoredManualServer(item)) continue;
      if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
      if (typeof item.url !== 'string') continue;

      try {
        entries.push({
          id: item.id,
          name: item.name,
          url: normalizeServerUrl(item.url),
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
        });
      } catch {
        // Skip entries that no longer satisfy the URL policy.
      }
    }

    return entries;
  } catch {
    return [];
  }
}

/** Persists manual servers to localStorage; never throws on storage errors. */
export function saveManualServers(entries: ManualServerEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage may be unavailable (private mode or quota); the UI keeps working in memory.
  }
}

/**
 * Appends a new manual server, rejecting invalid URLs and duplicates of
 * already-saved entries. Returns the updated list.
 */
export function addManualServer(
  rawUrl: string,
  existing: ManualServerEntry[]
): ManualServerEntry[] {
  const url = normalizeManualServerUrl(rawUrl);

  if (existing.some((entry) => entry.url === url)) {
    throw new Error('This server is already saved in your list.');
  }

  const entry: ManualServerEntry = {
    id: createId(),
    name: deriveName(url),
    url,
    createdAt: new Date().toISOString(),
  };

  return [...existing, entry];
}

/**
 * Replaces the URL of a saved entry (re-deriving its name), rejecting invalid
 * URLs and duplicates with any other saved entry. Returns the updated list.
 */
export function updateManualServerUrl(
  entries: ManualServerEntry[],
  id: string,
  rawUrl: string
): ManualServerEntry[] {
  const url = normalizeManualServerUrl(rawUrl);

  const duplicate = entries.find((entry) => entry.id !== id && entry.url === url);
  if (duplicate) {
    throw new Error('Another saved server already uses this URL.');
  }

  return entries.map((entry) =>
    entry.id === id ? { ...entry, url, name: deriveName(url) } : entry
  );
}

/** Removes a saved entry by id. Returns the updated list. */
export function removeManualServer(
  entries: ManualServerEntry[],
  id: string
): ManualServerEntry[] {
  return entries.filter((entry) => entry.id !== id);
}
