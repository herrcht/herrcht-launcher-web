import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  fetchServerDirectory,
  normalizeServerUrl,
  probeServer,
  resolveLocalizedDescription,
} from '../services/discovery';
import {
  addManualServer,
  loadManualServers,
  normalizeManualServerUrl,
  removeManualServer,
  saveManualServers,
  updateManualServerUrl,
} from '../services/manualServers';
import type {
  ManualServerEntry,
  MetaserverServerEntry,
  ServerProbeState,
} from '../types/server';

export function LaunchPage() {
  const [servers, setServers] = useState<MetaserverServerEntry[]>([]);
  const [probes, setProbes] = useState<Record<string, ServerProbeState>>({});
  const [loading, setLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [selectedTag, setSelectedTag] = useState('');

  const [manualServers, setManualServers] = useState<ManualServerEntry[]>(() =>
    loadManualServers()
  );
  const [manualProbes, setManualProbes] = useState<Record<string, ServerProbeState>>(
    () => {
      const initial: Record<string, ServerProbeState> = {};
      for (const entry of manualServers) {
        initial[entry.id] = { status: 'checking' };
      }
      return initial;
    }
  );
  const [manualDraft, setManualDraft] = useState('');
  const [manualFormError, setManualFormError] = useState<string | null>(null);
  const [editingManualId, setEditingManualId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [editingError, setEditingError] = useState<string | null>(null);

  const browserLang = navigator.language || 'en-US';

  const runProbes = useCallback((entries: MetaserverServerEntry[]) => {
    const initial: Record<string, ServerProbeState> = {};
    for (const entry of entries) {
      initial[entry.id] = { status: 'checking' };
    }
    setProbes(initial);

    entries.forEach((entry) => {
      probeServer(entry.baseUrl).then((result) => {
        setProbes((prev) => ({ ...prev, [entry.id]: result }));
      });
    });
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setDirectoryError(null);
    try {
      const directory = await fetchServerDirectory();
      setServers(directory.servers);
      setLoading(false);
      runProbes(directory.servers);
    } catch (err) {
      setLoading(false);
      setDirectoryError(
        err instanceof Error ? err.message : 'Failed to load server directory.'
      );
    }
  }, [runProbes]);

  useEffect(() => {
    let cancelled = false;

    fetchServerDirectory()
      .then((directory) => {
        if (cancelled) return;
        setServers(directory.servers);
        setLoading(false);
        runProbes(directory.servers);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        setDirectoryError(
          err instanceof Error ? err.message : 'Failed to load server directory.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [runProbes]);

  const availableRegions = useMemo(
    () => Array.from(new Set(servers.map((s) => s.region))).sort(),
    [servers]
  );

  const availableLanguages = useMemo(
    () => Array.from(new Set(servers.flatMap((s) => s.languages))).sort(),
    [servers]
  );

  const availableTags = useMemo(
    () => Array.from(new Set(servers.flatMap((s) => s.tags ?? []))).sort(),
    [servers]
  );

  const filteredServers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return servers.filter((server) => {
      if (selectedRegion && server.region !== selectedRegion) return false;
      if (selectedLanguage && !server.languages.includes(selectedLanguage)) return false;
      if (selectedTag && !(server.tags ?? []).includes(selectedTag)) return false;
      if (!query) return true;

      const desc = resolveLocalizedDescription(server, browserLang).toLowerCase();
      return (
        server.name.toLowerCase().includes(query) ||
        server.baseUrl.toLowerCase().includes(query) ||
        desc.includes(query) ||
        (server.tags ?? []).some((t) => t.toLowerCase().includes(query))
      );
    });
  }, [servers, search, selectedRegion, selectedLanguage, selectedTag, browserLang]);

  const handleLaunch = (baseUrl: string) => {
    const target = normalizeServerUrl(baseUrl);
    window.location.assign(target);
  };

  // --- Manual server management ---

  const probeManualServer = useCallback((id: string, url: string) => {
    setManualProbes((prev) => ({ ...prev, [id]: { status: 'checking' } }));
    probeServer(url).then((result) => {
      setManualProbes((prev) => ({ ...prev, [id]: result }));
    });
  }, []);

  // Probe each saved manual server exactly once. StrictMode re-runs effects,
  // so a ref deduplicates; results land through per-id functional updaters,
  // keeping useEffect free of synchronous setState calls.
  const probedManualIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const pending = manualServers.filter(
      (entry) => !probedManualIds.current.has(entry.id)
    );
    for (const entry of pending) {
      probedManualIds.current.add(entry.id);
      probeServer(entry.url).then((result) => {
        setManualProbes((prev) => ({ ...prev, [entry.id]: result }));
      });
    }
  }, [manualServers]);

  const handleAddManualServer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    let candidate: string;
    try {
      candidate = normalizeManualServerUrl(manualDraft);
    } catch (err) {
      setManualFormError(err instanceof Error ? err.message : 'Invalid server URL.');
      return;
    }

    const clash = servers.find((server) => {
      try {
        return normalizeServerUrl(server.baseUrl) === candidate;
      } catch {
        return false;
      }
    });
    if (clash) {
      setManualFormError(
        `"${clash.name}" is already listed in the public directory.`
      );
      return;
    }

    try {
      const next = addManualServer(manualDraft, manualServers);
      const added = next[next.length - 1];
      setManualServers(next);
      saveManualServers(next);
      setManualDraft('');
      setManualFormError(null);
      probeManualServer(added.id, added.url);
    } catch (err) {
      setManualFormError(
        err instanceof Error ? err.message : 'Could not add this server.'
      );
    }
  };

  const startEditingManual = (entry: ManualServerEntry) => {
    setEditingManualId(entry.id);
    setEditingDraft(entry.url);
    setEditingError(null);
  };

  const cancelEditingManual = () => {
    setEditingManualId(null);
    setEditingDraft('');
    setEditingError(null);
  };

  const handleSaveManualEdit = (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    try {
      const next = updateManualServerUrl(manualServers, id, editingDraft);
      const updated = next.find((entry) => entry.id === id);
      setManualServers(next);
      saveManualServers(next);
      cancelEditingManual();
      if (updated) probeManualServer(updated.id, updated.url);
    } catch (err) {
      setEditingError(
        err instanceof Error ? err.message : 'Could not update this server.'
      );
    }
  };

  const handleRemoveManualServer = (id: string) => {
    const next = removeManualServer(manualServers, id);
    setManualServers(next);
    saveManualServers(next);
    setManualProbes((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id))
    );
    if (editingManualId === id) cancelEditingManual();
  };

  return (
    <div className="launch-shell">
      <header className="launch-header">
        <div className="container launch-header-inner">
          <a className="brand" href="../en/">
            <img src="../assets/favicon.png" width={28} height={28} alt="" />
            <span>
              herrcht<span className="brand-period">.</span>
            </span>
          </a>

          <nav style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <a className="button button-quiet" href="../en/">
              Portal (EN)
            </a>
            <a className="button button-quiet" href="../pt/">
              Portal (PT)
            </a>
            <button
              type="button"
              className="button button-outline"
              onClick={loadDirectory}
              disabled={loading}
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </nav>
        </div>
      </header>

      <main className="container launch-main">
        <div className="launch-intro">
          <div>
            <p className="eyebrow">Federated Discovery</p>
            <h1>Herrcht Launcher</h1>
            <p>Select a public instance to connect directly to its web client.</p>
          </div>
        </div>

        <section className="manual-section" aria-label="Manual servers">
          <p className="eyebrow">My Servers</p>
          <h2 className="manual-title">Manual servers</h2>
          <p className="manual-hint">
            Saved in this browser only (localStorage). Entries follow the same
            HTTPS policy and health probes as public servers.
          </p>

          <form className="manual-form" onSubmit={handleAddManualServer} noValidate>
            <input
              type="url"
              className="launch-input"
              placeholder="https://your-server.example.com"
              value={manualDraft}
              onChange={(e) => {
                setManualDraft(e.target.value);
                if (manualFormError) setManualFormError(null);
              }}
              aria-label="Manual server URL"
            />
            <button
              type="submit"
              className="button button-primary"
              disabled={manualDraft.trim() === ''}
            >
              Add server
            </button>
          </form>

          {manualFormError && (
            <p className="manual-error" role="alert">
              {manualFormError}
            </p>
          )}

          {manualServers.length === 0 ? (
            <div className="launch-state">
              No manual servers yet. Add a server URL above to keep it in this
              browser.
            </div>
          ) : (
            <div className="server-grid">
              {manualServers.map((entry) => {
                const probe = manualProbes[entry.id];
                const isEditing = editingManualId === entry.id;

                return (
                  <article key={entry.id} className="server-card">
                    <div className="server-card-top">
                      <div>
                        <h2 className="server-card-title">{entry.name}</h2>
                        <div className="server-card-url">{entry.url}</div>
                      </div>

                      <div className="badge-row">
                        <span className="badge badge-manual">Manual</span>
                        {probe?.status === 'checking' && (
                          <span className="badge">Checking…</span>
                        )}
                        {probe?.status === 'online' && (
                          <span className="badge badge-online">Online</span>
                        )}
                        {(probe?.status === 'offline' ||
                          probe?.status === 'error') && (
                          <span className="badge badge-offline">Offline</span>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <form
                        className="manual-form"
                        onSubmit={(e) => handleSaveManualEdit(e, entry.id)}
                        noValidate
                      >
                        <input
                          type="url"
                          className="launch-input"
                          value={editingDraft}
                          onChange={(e) => {
                            setEditingDraft(e.target.value);
                            if (editingError) setEditingError(null);
                          }}
                          aria-label={`Edit URL for ${entry.name}`}
                        />
                        <button
                          type="submit"
                          className="button button-primary"
                          disabled={editingDraft.trim() === ''}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="button button-quiet"
                          onClick={cancelEditingManual}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <div className="server-card-footer">
                        <div className="server-metrics">
                          {probe?.status === 'online' && (
                            <>
                              {probe.version
                                ? `v${probe.version.replace(/^v/, '')}`
                                : 'Unknown version'}
                              {probe.pingMs != null ? ` · ${probe.pingMs} ms` : ''}
                            </>
                          )}
                          {(probe?.status === 'offline' ||
                            probe?.status === 'error') && (
                            <span>{probe.error || 'Unreachable'}</span>
                          )}
                          {probe?.status === 'checking' && <span>Probing…</span>}
                        </div>

                        <div className="manual-actions">
                          <button
                            type="button"
                            className="button button-quiet"
                            onClick={() => probeManualServer(entry.id, entry.url)}
                            disabled={probe?.status === 'checking'}
                          >
                            Re-check
                          </button>
                          <button
                            type="button"
                            className="button button-quiet"
                            onClick={() => startEditingManual(entry)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="button button-quiet manual-remove"
                            onClick={() => handleRemoveManualServer(entry.id)}
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            className="button button-primary"
                            onClick={() => handleLaunch(entry.url)}
                            disabled={probe?.status === 'error'}
                          >
                            Launch ↗
                          </button>
                        </div>
                      </div>
                    )}

                    {isEditing && editingError && (
                      <p className="manual-error" role="alert">
                        {editingError}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="launch-filters" aria-label="Filter servers">
          <input
            type="search"
            className="launch-input"
            placeholder="Search by name, URL, description, or tag…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="launch-select"
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            aria-label="Filter by region"
          >
            <option value="">All regions</option>
            {availableRegions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>

          <select
            className="launch-select"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by language"
          >
            <option value="">All languages</option>
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <select
            className="launch-select"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            aria-label="Filter by tag"
          >
            <option value="">All tags</option>
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </section>

        {loading && <div className="launch-state">Loading server directory…</div>}

        {!loading && directoryError && (
          <div className="launch-state">
            <p>Could not load servers.json: {directoryError}</p>
            <button type="button" className="button button-outline" onClick={loadDirectory}>
              Try again
            </button>
          </div>
        )}

        {!loading && !directoryError && filteredServers.length === 0 && (
          <div className="launch-state">No servers match your current filters.</div>
        )}

        {!loading && !directoryError && filteredServers.length > 0 && (
          <section className="server-grid" aria-label="Discovered servers">
            {filteredServers.map((server) => {
              const probe = probes[server.id];
              const description = resolveLocalizedDescription(server, browserLang);

              return (
                <article key={server.id} className="server-card">
                  <div className="server-card-top">
                    <div>
                      <h2 className="server-card-title">{server.name}</h2>
                      <div className="server-card-url">{server.baseUrl}</div>
                    </div>

                    <div className="badge-row">
                      {server.official && (
                        <span className="badge badge-official">Official</span>
                      )}
                      {probe?.status === 'checking' && (
                        <span className="badge">Checking…</span>
                      )}
                      {probe?.status === 'online' && (
                        <span className="badge badge-online">Online</span>
                      )}
                      {(probe?.status === 'offline' || probe?.status === 'error') && (
                        <span className="badge badge-offline">Offline</span>
                      )}
                    </div>
                  </div>

                  {description && <p className="server-card-desc">{description}</p>}

                  <div className="badge-row">
                    <span className="badge">{server.region}</span>
                    {server.languages.map((lang) => (
                      <span key={lang} className="badge">
                        {lang}
                      </span>
                    ))}
                    {(server.tags ?? []).map((tag) => (
                      <span key={tag} className="badge">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="server-card-footer">
                    <div className="server-metrics">
                      {probe?.status === 'online' && (
                        <>
                          {probe.version ? `v${probe.version.replace(/^v/, '')}` : 'Unknown version'}
                          {probe.pingMs != null ? ` · ${probe.pingMs} ms` : ''}
                        </>
                      )}
                      {(probe?.status === 'offline' || probe?.status === 'error') && (
                        <span>{probe.error || 'Unreachable'}</span>
                      )}
                      {probe?.status === 'checking' && <span>Probing…</span>}
                    </div>

                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => handleLaunch(server.baseUrl)}
                      disabled={probe?.status === 'error'}
                    >
                      Launch ↗
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}