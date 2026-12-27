import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { LAUNCH_CONTENT, type LaunchLang } from '../data/launchContent';
import {
  fetchServerDirectory,
  fetchServerStatus,
  normalizeServerUrl,
  probeServer,
  resolveLocalizedDescription,
} from '../services/discovery';
import type { ServerStatusDetails } from '../services/discovery';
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
  MetaserverDirectory,
  MetaserverServerEntry,
  ServerProbeState,
} from '../types/server';

type Theme = 'dark' | 'light';
type SortMode = 'ping' | 'name';
type SelectedServer = { name: string; url: string };
type ExternalDestination = { label: string; url: string };

function getInitialLanguage(): LaunchLang {
  const saved = window.localStorage.getItem('herrcht-language');
  if (saved === 'en' || saved === 'pt') return saved;
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? ''));
}

function getManualError(error: unknown, copy: (typeof LAUNCH_CONTENT)[LaunchLang]): string {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('Enter a server URL')) return copy.manual.enterUrl;
  if (message.includes('Only HTTPS URLs')) return copy.manual.publicHttps;
  if (message.includes('credentials')) return copy.manual.credentials;
  if (message.includes('already saved')) return copy.manual.duplicate;
  if (message.includes('already uses this URL')) return copy.manual.duplicateOther;
  return copy.manual.invalidUrl;
}

function getSafeExternalUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function renderBasicMarkdown(markdown: string): ReactNode {
  const inline = (text: string, keyPrefix: string): ReactNode[] => {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, index) => {
      const key = `${keyPrefix}-${index}`;
      if (part.startsWith('`') && part.endsWith('`')) return <code key={key}>{part.slice(1, -1)}</code>;
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>;
      if (part.startsWith('*') && part.endsWith('*')) return <em key={key}>{part.slice(1, -1)}</em>;
      return part;
    });
  };

  return markdown.split(/\r?\n/).map((line, index) => {
    const key = `md-${index}`;
    if (/^#{1,3}\s/.test(line)) return <h4 key={key}>{inline(line.replace(/^#{1,3}\s+/, ''), key)}</h4>;
    if (/^[-*]\s/.test(line)) return <p className="markdown-list-item" key={key}>• {inline(line.slice(2), key)}</p>;
    if (!line.trim()) return <br key={key} />;
    return <p key={key}>{inline(line, key)}</p>;
  });
}

function MarkdownSection({ title, text, empty }: { title: string; text: string; empty: string }) {
  return (
    <section className="details-section">
      <h3>{title}</h3>
      <div className="markdown-content">
        {text.trim() ? renderBasicMarkdown(text) : <p>{empty}</p>}
      </div>
    </section>
  );
}

export function LaunchPage() {
  const [language, setLanguage] = useState<LaunchLang>(getInitialLanguage);
  const copy = LAUNCH_CONTENT[language];
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = window.localStorage.getItem('herrcht-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [servers, setServers] = useState<MetaserverServerEntry[]>([]);
  const [probes, setProbes] = useState<Record<string, ServerProbeState>>({});
  const [loading, setLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('ping');
  const [manualServers, setManualServers] = useState<ManualServerEntry[]>(() => loadManualServers());
  const [manualProbes, setManualProbes] = useState<Record<string, ServerProbeState>>(() => {
    const initial: Record<string, ServerProbeState> = {};
    for (const entry of loadManualServers()) initial[entry.id] = { status: 'checking' };
    return initial;
  });
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualDraft, setManualDraft] = useState('');
  const [manualFormError, setManualFormError] = useState<string | null>(null);
  const [editingManualId, setEditingManualId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [editingError, setEditingError] = useState<string | null>(null);
  const [selectedServer, setSelectedServer] = useState<SelectedServer | null>(null);
  const [serverDetails, setServerDetails] = useState<ServerStatusDetails | null>(null);
  const [detailsError, setDetailsError] = useState(false);
  const [externalDestination, setExternalDestination] = useState<ExternalDestination | null>(null);
  const directoryRequest = useRef<Promise<MetaserverDirectory> | null>(null);
  const probedManualIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('herrcht-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
    localStorage.setItem('herrcht-language', language);
  }, [language]);

  const getDirectory = useCallback(() => {
    if (!directoryRequest.current) {
      directoryRequest.current = fetchServerDirectory().finally(() => {
        directoryRequest.current = null;
      });
    }
    return directoryRequest.current;
  }, []);

  const updateDiscoveredProbes = useCallback((entries: MetaserverServerEntry[]) => {
    const initial: Record<string, ServerProbeState> = {};
    for (const entry of entries) initial[entry.id] = { status: 'checking' };
    setProbes(initial);
    entries.forEach((entry) => {
      probeServer(entry.baseUrl).then((result) => {
        setProbes((previous) => ({ ...previous, [entry.id]: result }));
      });
    });
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setDirectoryError(false);
    try {
      const directory = await getDirectory();
      setServers(directory.servers);
      setLoading(false);
      updateDiscoveredProbes(directory.servers);
    } catch {
      setLoading(false);
      setDirectoryError(true);
    }
  }, [getDirectory, updateDiscoveredProbes]);

  useEffect(() => {
    let cancelled = false;
    getDirectory()
      .then((directory) => {
        if (cancelled) return;
        setServers(directory.servers);
        setLoading(false);
        updateDiscoveredProbes(directory.servers);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setDirectoryError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [getDirectory, updateDiscoveredProbes]);

  const probeManualServer = useCallback((id: string, url: string) => {
    probedManualIds.current.add(id);
    setManualProbes((previous) => ({ ...previous, [id]: { status: 'checking' } }));
    probeServer(url).then((result) => {
      setManualProbes((previous) => ({ ...previous, [id]: result }));
    });
  }, []);

  useEffect(() => {
    const pending = manualServers.filter((entry) => !probedManualIds.current.has(entry.id));
    for (const entry of pending) {
      probedManualIds.current.add(entry.id);
      probeServer(entry.url).then((result) => {
        setManualProbes((previous) => ({ ...previous, [entry.id]: result }));
      });
    }
  }, [manualServers]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadDirectory();
      manualServers.forEach((entry) => probeManualServer(entry.id, entry.url));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadDirectory, manualServers, probeManualServer]);

  useEffect(() => {
    if (!selectedServer) return;
    let cancelled = false;
    fetchServerStatus(selectedServer.url, language)
      .then((details) => {
        if (cancelled) return;
        setServerDetails(details);
        setDetailsError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setServerDetails(null);
        setDetailsError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedServer, language]);

  const availableRegions = useMemo(() => Array.from(new Set(servers.map((server) => server.region))).sort(), [servers]);
  const availableLanguages = useMemo(() => Array.from(new Set(servers.flatMap((server) => server.languages))).sort(), [servers]);
  const availableTags = useMemo(() => Array.from(new Set(servers.flatMap((server) => server.tags ?? []))).sort(), [servers]);

  const filteredServers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = servers.filter((server) => {
      if (selectedRegion && server.region !== selectedRegion) return false;
      if (selectedLanguage && !server.languages.includes(selectedLanguage)) return false;
      if (selectedTag && !(server.tags ?? []).includes(selectedTag)) return false;
      if (!query) return true;
      const description = resolveLocalizedDescription(server, language).toLowerCase();
      return server.name.toLowerCase().includes(query)
        || server.baseUrl.toLowerCase().includes(query)
        || description.includes(query)
        || (server.tags ?? []).some((tag) => tag.toLowerCase().includes(query));
    });
    return filtered.sort((left, right) => {
      if (sortMode === 'name') return left.name.localeCompare(right.name);
      const leftPing = probes[left.id]?.pingMs;
      const rightPing = probes[right.id]?.pingMs;
      if (leftPing == null && rightPing == null) return left.name.localeCompare(right.name);
      if (leftPing == null) return 1;
      if (rightPing == null) return -1;
      return leftPing - rightPing;
    });
  }, [servers, search, selectedRegion, selectedLanguage, selectedTag, language, sortMode, probes]);

  const handleLaunch = (baseUrl: string) => {
    try {
      window.location.assign(normalizeServerUrl(baseUrl));
    } catch {
      // Directory URLs are validated before use; malformed saved URLs are skipped during load.
    }
  };

  const handleAddManualServer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let candidate: string;
    try {
      candidate = normalizeManualServerUrl(manualDraft);
    } catch (error) {
      setManualFormError(getManualError(error, copy));
      return;
    }
    const clash = servers.find((server) => {
      try { return normalizeServerUrl(server.baseUrl) === candidate; } catch { return false; }
    });
    if (clash) {
      setManualFormError(interpolate(copy.manual.publicDuplicate, { name: clash.name }));
      return;
    }
    try {
      const next = addManualServer(manualDraft, manualServers);
      const added = next[next.length - 1];
      setManualServers(next);
      saveManualServers(next);
      setManualDraft('');
      setManualFormError(null);
      setShowManualForm(false);
      probeManualServer(added.id, added.url);
    } catch (error) {
      setManualFormError(getManualError(error, copy));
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
    } catch (error) {
      setEditingError(getManualError(error, copy));
    }
  };

  const handleRemoveManualServer = (entry: ManualServerEntry) => {
    if (!window.confirm(interpolate(copy.manual.removeConfirm, { name: entry.name }))) return;
    const next = removeManualServer(manualServers, entry.id);
    setManualServers(next);
    saveManualServers(next);
    setManualProbes((previous) => Object.fromEntries(Object.entries(previous).filter(([id]) => id !== entry.id)));
    if (editingManualId === entry.id) cancelEditingManual();
  };

  const saveDiscoveredServer = (server: MetaserverServerEntry) => {
    try {
      const next = addManualServer(server.baseUrl, manualServers);
      setManualServers(next);
      saveManualServers(next);
      setShowManualForm(false);
      const added = next[next.length - 1];
      probeManualServer(added.id, added.url);
    } catch {
      // Duplicate state is presented on the card; other validation failures stay non-destructive.
    }
  };

  const isSaved = (server: MetaserverServerEntry) => manualServers.some((entry) => {
    try { return normalizeServerUrl(entry.url) === normalizeServerUrl(server.baseUrl); } catch { return false; }
  });

  const openDetails = (server: SelectedServer) => {
    setServerDetails(null);
    setDetailsError(false);
    setSelectedServer(server);
  };

  const renderProbeStatus = (probe: ServerProbeState | undefined) => {
    if (!probe || probe.status === 'checking') return <span className="badge">{copy.status.checking}</span>;
    if (probe.status === 'online') return <span className="badge badge-online">{copy.status.online}</span>;
    return <span className="badge badge-offline">{copy.status.offline}</span>;
  };

  const renderMetrics = (probe: ServerProbeState | undefined) => {
    if (!probe || probe.status === 'checking') return <span>{copy.status.probing}</span>;
    if (probe.status !== 'online') return <span>{copy.status.unreachable}</span>;
    return <>
      <span className="badge version-chip">{probe.version ? `v${probe.version.replace(/^v/, '')}` : copy.status.unknownVersion}</span>
      {probe.pingMs != null && <span className="ping-label">{copy.status.ping}: {probe.pingMs} {copy.status.milliseconds}</span>}
    </>;
  };

  const renderDetailsDialog = () => selectedServer && (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) setSelectedServer(null);
    }}>
      <section className="launch-dialog" role="dialog" aria-modal="true" aria-labelledby="details-title">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{copy.details.title}</p>
            <h2 id="details-title">{selectedServer.name}</h2>
            <p className="server-card-url">{selectedServer.url}</p>
          </div>
          <button type="button" className="button button-quiet" onClick={() => setSelectedServer(null)} aria-label={copy.actions.close}>×</button>
        </div>
        {detailsError ? <p className="dialog-state" role="alert">{copy.details.error}</p> : !serverDetails ? <p className="dialog-state">{copy.details.loading}</p> : (
          <div className="details-content">
            <MarkdownSection title={copy.details.welcome} text={serverDetails.welcome} empty={copy.details.noContent} />
            <MarkdownSection title={copy.details.motd} text={serverDetails.motd} empty={copy.details.noContent} />
            <MarkdownSection title={copy.details.rules} text={serverDetails.rules} empty={copy.details.noContent} />
            <section className="details-section">
              <h3>{copy.details.links}</h3>
              <div className="details-links">
                {([
                  [copy.details.homepage, serverDetails.homepage],
                  [copy.details.termsOfService, serverDetails.termsOfService],
                  [copy.details.codeOfConduct, serverDetails.codeOfConduct],
                ] as const).map(([label, rawUrl]) => {
                  const url = rawUrl ? getSafeExternalUrl(rawUrl) : null;
                  return url ? <button className="button button-quiet" type="button" key={label} onClick={() => setExternalDestination({ label, url })}>{label} ↗</button> : null;
                })}
                {!serverDetails.homepage && !serverDetails.termsOfService && !serverDetails.codeOfConduct && <p>{copy.details.noContent}</p>}
              </div>
            </section>
          </div>
        )}
        <div className="dialog-actions">
          <button type="button" className="button button-outline" onClick={() => setSelectedServer(null)}>{copy.actions.close}</button>
        </div>
      </section>
    </div>
  );

  return (
    <div className="launch-shell">
      <header className="launch-header">
        <div className="container launch-header-inner">
          <a className="brand" href={language === 'pt' ? '../pt/' : '../en/'}>
            <img src="../assets/favicon.png" width={28} height={28} alt="" />
            <span>herrcht<span className="brand-period">.</span></span>
          </a>
          <nav className="launch-header-actions" aria-label={copy.header.controls}>
            <a className="button button-quiet portal-link" href={language === 'pt' ? '../pt/' : '../en/'}>{copy.header.portal}</a>
            <div className="segmented-control" role="group" aria-label={copy.header.language}>
              <button type="button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
              <button type="button" aria-pressed={language === 'pt'} onClick={() => setLanguage('pt')}>PT</button>
            </div>
            <button type="button" className="button button-outline" aria-label={theme === 'dark' ? copy.header.themeDark : copy.header.themeLight} onClick={() => setTheme((previous) => previous === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? `☀ ${copy.header.light}` : `☾ ${copy.header.dark}`}
            </button>
            <button type="button" className={`button button-outline auto-refresh-button ${autoRefresh ? 'is-active' : ''}`} aria-pressed={autoRefresh} title={autoRefresh ? copy.header.autoRefreshOn : copy.header.autoRefreshOff} onClick={() => setAutoRefresh((enabled) => !enabled)}>
              <span className="toggle-indicator" aria-hidden="true" />{copy.header.autoRefresh}
            </button>
            <button type="button" className="button button-outline" onClick={() => { void loadDirectory(); manualServers.forEach((entry) => probeManualServer(entry.id, entry.url)); }} disabled={loading}>
              {loading ? copy.header.refreshing : copy.header.refresh}
            </button>
          </nav>
        </div>
      </header>

      <main className="container launch-main">
        <aside className="third-party-disclaimer" role="note">{copy.intro.disclaimer}</aside>
        <div className="launch-intro">
          <div>
            <p className="eyebrow">{copy.intro.eyebrow}</p>
            <h1>{copy.intro.title}</h1>
            <p>{copy.intro.description}</p>
          </div>
        </div>

        <section className="manual-section" aria-labelledby="manual-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{copy.intro.myServers} ({manualServers.length})</p>
              <h2 className="manual-title" id="manual-title">{copy.intro.manualServers}</h2>
            </div>
            <button type="button" className="button button-primary" onClick={() => { setShowManualForm((visible) => !visible); setManualFormError(null); }}>
              {copy.manual.addUrl}
            </button>
          </div>
          <p className="manual-hint">{copy.manual.hint}</p>
          {showManualForm && <form className="manual-form" onSubmit={handleAddManualServer} noValidate>
            <input type="text" className="launch-input" placeholder={copy.manual.urlPlaceholder} value={manualDraft} onChange={(event) => { setManualDraft(event.target.value); if (manualFormError) setManualFormError(null); }} aria-label={copy.manual.urlLabel} />
            <button type="submit" className="button button-primary" disabled={!manualDraft.trim()}>{copy.manual.addServer}</button>
            <button type="button" className="button button-quiet" onClick={() => { setShowManualForm(false); setManualFormError(null); }}>{copy.manual.cancel}</button>
          </form>}
          {manualFormError && <p className="manual-error" role="alert">{manualFormError}</p>}
          {manualServers.length === 0 ? <div className="launch-state">{copy.manual.empty}</div> : (
            <div className="server-grid">
              {manualServers.map((entry) => {
                const probe = manualProbes[entry.id];
                const isEditing = editingManualId === entry.id;
                return <article key={entry.id} className="server-card">
                  <div className="server-card-top">
                    <div><h3 className="server-card-title">{entry.name}</h3><div className="server-card-url">{entry.url}</div></div>
                    <div className="badge-row"><span className="badge badge-manual">{copy.manual.manualBadge}</span>{renderProbeStatus(probe)}</div>
                  </div>
                  {isEditing ? <form className="manual-form" onSubmit={(event) => handleSaveManualEdit(event, entry.id)} noValidate>
                    <input type="text" className="launch-input" value={editingDraft} onChange={(event) => { setEditingDraft(event.target.value); if (editingError) setEditingError(null); }} aria-label={interpolate(copy.manual.editUrl, { name: entry.name })} />
                    <button type="submit" className="button button-primary" disabled={!editingDraft.trim()}>{copy.manual.save}</button>
                    <button type="button" className="button button-quiet" onClick={cancelEditingManual}>{copy.manual.cancel}</button>
                    {editingError && <p className="manual-error" role="alert">{editingError}</p>}
                  </form> : <div className="server-card-footer">
                    <div className="server-metrics">{renderMetrics(probe)}</div>
                    <div className="manual-actions">
                      <button type="button" className="button button-quiet" onClick={() => openDetails({ name: entry.name, url: entry.url })}>{copy.actions.details}</button>
                      <button type="button" className="button button-quiet" onClick={() => probeManualServer(entry.id, entry.url)} disabled={probe?.status === 'checking'}>{copy.actions.recheck}</button>
                      <button type="button" className="button button-quiet" onClick={() => startEditingManual(entry)}>{copy.actions.edit}</button>
                      <button type="button" className="button button-quiet manual-remove" onClick={() => handleRemoveManualServer(entry)}>{copy.actions.remove}</button>
                      <button type="button" className="button button-primary" onClick={() => handleLaunch(entry.url)}>{copy.actions.connect} ↗</button>
                    </div>
                  </div>}
                </article>;
              })}
            </div>
          )}
        </section>

        <section className="discovery-section" aria-labelledby="discovery-title">
          <div className="section-heading discovery-heading">
            <div><p className="eyebrow">{copy.discovery.count.replace('{count}', String(filteredServers.length))}</p><h2 id="discovery-title">{copy.intro.publicDiscovery}</h2></div>
            <div className="sort-control" role="group" aria-label={copy.discovery.sortBy}>
              <span>{copy.discovery.sortBy}:</span>
              <button type="button" aria-pressed={sortMode === 'ping'} onClick={() => setSortMode('ping')}>{copy.discovery.ping}</button>
              <button type="button" aria-pressed={sortMode === 'name'} onClick={() => setSortMode('name')}>{copy.discovery.name}</button>
            </div>
          </div>
          <section className="launch-filters" aria-label={copy.intro.publicDiscovery}>
            <input type="search" className="launch-input" placeholder={copy.discovery.search} aria-label={copy.discovery.searchLabel} value={search} onChange={(event) => setSearch(event.target.value)} />
            <select className="launch-select" value={selectedRegion} onChange={(event) => setSelectedRegion(event.target.value)} aria-label={copy.discovery.region}><option value="">{copy.discovery.allRegions}</option>{availableRegions.map((region) => <option key={region} value={region}>{region}</option>)}</select>
            <select className="launch-select" value={selectedLanguage} onChange={(event) => setSelectedLanguage(event.target.value)} aria-label={copy.discovery.language}><option value="">{copy.discovery.allLanguages}</option>{availableLanguages.map((lang) => <option key={lang} value={lang}>{lang}</option>)}</select>
            <select className="launch-select" value={selectedTag} onChange={(event) => setSelectedTag(event.target.value)} aria-label={copy.discovery.tag}><option value="">{copy.discovery.allTags}</option>{availableTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}</select>
          </section>

          {loading && <div className="launch-state">{copy.discovery.loading}</div>}
          {!loading && directoryError && <div className="launch-state"><p>{copy.discovery.loadError}</p><button type="button" className="button button-outline" onClick={() => { void loadDirectory(); }}>{copy.discovery.retry}</button></div>}
          {!loading && !directoryError && filteredServers.length === 0 && <div className="launch-state">{servers.length ? copy.discovery.noResults : copy.discovery.noPublicServers}</div>}
          {!loading && !directoryError && filteredServers.length > 0 && <section className="server-grid" aria-label={copy.intro.publicDiscovery}>
            {filteredServers.map((server) => {
              const probe = probes[server.id];
              const description = resolveLocalizedDescription(server, language);
              const saved = isSaved(server);
              return <article key={server.id} className="server-card">
                <div className="server-card-top"><div><h3 className="server-card-title">{server.name}</h3><div className="server-card-url">{server.baseUrl}</div></div><div className="badge-row">{server.official && <span className="badge badge-official">{copy.status.official}</span>}{renderProbeStatus(probe)}</div></div>
                {description && <p className="server-card-desc">{description}</p>}
                <div className="badge-row"><span className="badge">{server.region}</span>{server.languages.map((lang) => <span key={lang} className="badge">{lang}</span>)}{(server.tags ?? []).map((tag) => <span key={tag} className="badge">#{tag}</span>)}</div>
                <div className="server-card-footer"><div className="server-metrics">{renderMetrics(probe)}</div><div className="manual-actions">
                  <button type="button" className={`button ${saved ? 'button-quiet' : 'button-outline'}`} onClick={() => saveDiscoveredServer(server)} disabled={saved}>{saved ? copy.actions.saved : copy.actions.save}</button>
                  <button type="button" className="button button-quiet" onClick={() => openDetails({ name: server.name, url: server.baseUrl })}>{copy.actions.details}</button>
                  <button type="button" className="button button-primary" onClick={() => handleLaunch(server.baseUrl)} disabled={probe?.status === 'offline' || probe?.status === 'error'}>{copy.actions.connect} ↗</button>
                </div></div>
              </article>;
            })}
          </section>}
        </section>
      </main>

      {renderDetailsDialog()}
      {externalDestination && <div className="dialog-backdrop external-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setExternalDestination(null); }}>
        <section className="launch-dialog external-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="external-title">
          <h2 id="external-title">{copy.details.externalTitle}</h2>
          <p>{copy.details.externalMessage}</p>
          <p className="destination-label">{copy.details.destination}</p>
          <code className="destination-url">{externalDestination.url}</code>
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={() => setExternalDestination(null)}>{copy.actions.cancel}</button>
            <button type="button" className="button button-primary" onClick={() => { const url = externalDestination.url; setExternalDestination(null); window.open(url, '_blank', 'noopener,noreferrer'); }}>{copy.actions.confirmExternal} ↗</button>
          </div>
        </section>
      </div>}
    </div>
  );
}
