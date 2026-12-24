import { useEffect, useState } from 'react';
import { PORTAL_CONTENT, type PortalLang } from '../data/portalContent';
import { summarizeRelease, fetchReleases, type GitHubRelease, type ReleaseTarget } from '../services/releases';

interface PortalPageProps {
  lang: PortalLang;
}

function useRepoReleases(target: ReleaseTarget) {
  const [releases, setReleases] = useState<GitHubRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchReleases(target, 4, controller.signal)
      .then((data) => {
        setReleases(data);
        setError(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [target]);

  return { releases, loading, error };
}

export function PortalPage({ lang }: PortalPageProps) {
  const copy = PORTAL_CONTENT[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const serverReleases = useRepoReleases('server');
  const clientReleases = useRepoReleases('client');
  const currentYear = new Date().getFullYear();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('herrcht-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('herrcht-theme', theme);
  }, [theme]);

  const renderReleases = (state: ReturnType<typeof useRepoReleases>) => {
    if (state.loading) return <p className="release-state">{copy.releases.loading}</p>;
    if (state.error) return <p className="release-state error">{copy.releases.error}</p>;
    if (state.releases.length === 0) return <p className="release-state">{copy.releases.empty}</p>;

    return state.releases.map((release) => (
      <article key={release.id} className="release-item">
        <div className="release-item-top">
          <span className="release-version">{release.name || release.tag_name}</span>
          <span className="release-date">
            {new Date(release.published_at).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US')}
          </span>
        </div>
        {release.body && (
          <p className="release-description">
            {summarizeRelease(release.body)}
          </p>
        )}
        <a
          className="release-more"
          href={release.html_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {lang === 'pt' ? 'Ver release ↗' : 'View release ↗'}
        </a>
      </article>
    ));
  };

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Herrcht">
            <img src="../assets/header.png" width={32} height={32} alt="" />
            <span>
              herrcht<span className="brand-period">.</span>
            </span>
          </a>

          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            aria-label={copy.nav.toggleMenu}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>

          <nav className={`primary-nav ${menuOpen ? 'is-open' : ''}`} id="primary-nav">
            <a href="#overview" onClick={() => setMenuOpen(false)}>{copy.nav.overview}</a>
            <a href="#ecosystem" onClick={() => setMenuOpen(false)}>{copy.nav.ecosystem}</a>
            <a href="#releases" onClick={() => setMenuOpen(false)}>{copy.nav.releases}</a>
            <a href="#documentation" onClick={() => setMenuOpen(false)}>{copy.nav.documentation}</a>
            <a href="#contributing" onClick={() => setMenuOpen(false)}>{copy.nav.contributing}</a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="theme-toggle"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>
            <a className="button button-quiet" href={copy.nav.langSwitchHref}>
              {copy.nav.langSwitchLabel}
            </a>
            <a className="button button-quiet hide-tablet" href="https://github.com/herrcht" target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
            <a className="button button-primary" href="../launch/">
              {copy.nav.launch} ↗
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" /> {copy.hero.eyebrow}
              </p>
              <h1>
                {copy.hero.titleLine1}
                <br />
                <span>{copy.hero.titleAccent}</span>
              </h1>
              <p className="hero-description">{copy.hero.description}</p>
              <div className="hero-actions">
                <a className="button button-primary button-large" href="../launch/">
                  {copy.hero.primaryCta} ↗
                </a>
                <a
                  className="button button-outline button-large"
                  href="https://github.com/herrcht"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.hero.secondaryCta} ↗
                </a>
              </div>
              <p className="hero-note">{copy.hero.note}</p>
            </div>
            <div className="hero-visual" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="orbit orbit-three" />
              <div className="planet planet-main" />
              <div className="planet planet-small" />
              <div className="planet planet-tiny" />
              <div className="visual-label label-top">HERRCHT / SYSTEM</div>
              <div className="visual-label label-bottom">
                OPEN SOURCE PROJECT <span>●</span>
              </div>
              <div className="visual-cross cross-one">+</div>
              <div className="visual-cross cross-two">+</div>
            </div>
          </div>

          <div className="container hero-meta">
            <span>{copy.hero.metaLeft}</span>
            <span>{copy.hero.metaRight}</span>
          </div>
        </section>

        <section className="section" id="overview">
          <div className="container section-grid">
            <div className="section-heading">
              <p className="eyebrow">{copy.overview.eyebrow}</p>
              <h2>{copy.overview.title}</h2>
            </div>
            <div>
              <p className="lead">{copy.overview.lead}</p>
              <p>{copy.overview.body}</p>
              <a className="text-link" href="https://github.com/herrcht" target="_blank" rel="noopener noreferrer">
                {copy.overview.linkLabel} ↗
              </a>
            </div>
          </div>
        </section>

        <section className="section" id="ecosystem">
          <div className="container">
            <div className="section-topline">
              <div>
                <p className="eyebrow">{copy.ecosystem.eyebrow}</p>
                <h2>{copy.ecosystem.title}</h2>
              </div>
              <p className="section-aside">{copy.ecosystem.aside}</p>
            </div>

            <div className="component-list">
              {copy.ecosystem.items.map((item) => (
                <article key={item.index} className="component-row">
                  <div className="component-index">{item.index}</div>
                  <div className="component-main">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                  <div className="component-links">
                    {item.links.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                        {link.label}
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="releases">
          <div className="container">
            <div className="section-topline">
              <div>
                <p className="eyebrow">{copy.releases.eyebrow}</p>
                <h2>{copy.releases.title}</h2>
              </div>
              <p className="section-aside">{copy.releases.aside}</p>
            </div>

            <div className="release-columns">
              <div className="release-group">
                <div className="release-group-heading">
                  <h3>Server</h3>
                  <a href="https://github.com/herrcht/herrcht-server/releases" target="_blank" rel="noopener noreferrer">
                    {copy.releases.allVersions}
                  </a>
                </div>
                <div className="release-list" aria-live="polite">
                  {renderReleases(serverReleases)}
                </div>
              </div>

              <div className="release-group">
                <div className="release-group-heading">
                  <h3>Client</h3>
                  <a href="https://github.com/herrcht/herrcht-client/releases" target="_blank" rel="noopener noreferrer">
                    {copy.releases.allVersions}
                  </a>
                </div>
                <div className="release-list" aria-live="polite">
                  {renderReleases(clientReleases)}
                </div>
              </div>
            </div>

            <p className="api-note">{copy.releases.apiNote}</p>
          </div>
        </section>

        <section className="section" id="documentation">
          <div className="container section-grid">
            <div className="section-heading">
              <p className="eyebrow">{copy.documentation.eyebrow}</p>
              <h2>{copy.documentation.title}</h2>
            </div>
            <div>
              <p className="lead">{copy.documentation.lead}</p>
              <div className="doc-links">
                <a href="https://herrcht-docs.fgd-sys.site/" target="_blank" rel="noopener noreferrer">
                  <span>
                    <strong>{copy.documentation.portalTitle}</strong>
                    <small>{copy.documentation.portalDesc}</small>
                  </span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
              <p className="muted-note">{copy.documentation.wikiNote}</p>
            </div>
          </div>
        </section>

        <section className="section" id="contributing">
          <div className="container section-grid">
            <div className="section-heading">
              <p className="eyebrow">{copy.contributing.eyebrow}</p>
              <h2>{copy.contributing.title}</h2>
            </div>
            <div>
              <p className="lead">{copy.contributing.lead}</p>
              <div className="contribution-actions">
                <a className="button button-outline" href="https://github.com/herrcht" target="_blank" rel="noopener noreferrer">
                  {copy.contributing.exploreRepos}
                </a>
                <a className="button button-outline" href="https://github.com/herrcht/herrcht-launcher-web/discussions" target="_blank" rel="noopener noreferrer">
                  {copy.contributing.discussions}
                </a>
                <a className="button button-outline" href="https://herrcht-docs.fgd-sys.site/contributing/general-guidelines.html" target="_blank" rel="noopener noreferrer">
                  {copy.contributing.guidelines}
                </a>
              </div>
              <p className="muted-note">{copy.contributing.note}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-main">
          <a className="brand" href="#top">
            <img src="../assets/header.png" width={26} height={26} alt="" className="brand footer-brand" />
            <span>
              herrcht<span className="brand-period">.</span>
            </span>
          </a>
          <p>{copy.footer.tagline}</p>
          <div className="footer-links">
            <a href="https://github.com/herrcht" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            <a href="https://github.com/herrcht/herrcht-server" target="_blank" rel="noopener noreferrer">Server</a>
            <a href="https://github.com/herrcht/herrcht-client" target="_blank" rel="noopener noreferrer">Client</a>
            <a href="https://github.com/herrcht/herrcht-metaserver" target="_blank" rel="noopener noreferrer">Metaserver</a>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {currentYear} Herrcht</span>
          <a href="https://github.com/herrcht/herrcht-launcher-web/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">
            GNU AGPL-3.0
          </a>
          <span>{copy.footer.community}</span>
        </div>
      </footer>
    </>
  );
}