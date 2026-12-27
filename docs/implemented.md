# Implemented Features (v0.5.0 Milestone)

## Completed
- [x] **Scaffold & MPA Routing** (`vite.config.ts` with `import.meta.dirname`, React + TypeScript + Sass, static entries for `/`, `/en/`, `/pt/`, `/launch/`).
- [x] **Portal Migration (`herrcht.github.io` → `/en/`, `/pt/`)**
  - Assets copied to `public/assets/` (`favicon.png`, `Icon-192.png`).
  - Localized copy in `src/data/portalContent.ts`.
  - Orbital hero visual, ecosystem rows, docs links, and contributing actions.
  - Live GitHub Releases integration (`src/services/releases.ts`) with `summarizeRelease()` markdown cleanup.
  - Icon-aligned color palette and Light/Dark theme toggle (`localStorage` key: `herrcht-theme`).
  - Single-line right-aligned `.section-aside` on desktop, stacked on mobile (`<= 680px`).
  - Full SEO metadata (`canonical`, `hreflang`, Open Graph, Twitter Card, JSON-LD) on `/en/` and `/pt/`.
  - `public/robots.txt` (`Disallow: /launch/`) and `public/sitemap.xml` (`/en/` and `/pt/` only).
- [x] **Federated Server Discovery (`/launch/`)**
  - `src/types/server.ts` and `src/services/discovery.ts` supporting `servers.json` Schema v2.
  - Multilingual description resolution with fallback (`preferredLang` → base lang → `en-US` → `en` → `description`).
  - Live probes (`GET /api/ping` and `GET /api/version`) with `8000ms` timeout and clear offline/error feedback.
  - Search and filtering by region, language, and tag.
  - Direct redirect to selected server root URL via `normalizeServerUrl()`.
  - Extended HTTP allowlist in `normalizeServerUrl()` for `localhost`, `127.0.0.0/8`, `[::1]`, private IPv4 (RFC 1918), and IPv6 ULA (`fc00::/7`).
- [x] **Manual Server Management (`localStorage`)** (`feature/hr-68-manual-servers`)
  - `src/services/manualServers.ts`: typed persistence helpers (`loadManualServers`, `saveManualServers`, `addManualServer`, `updateManualServerUrl`, `removeManualServer`) backed by `localStorage` key `herrcht-manual-servers`, with tolerant parsing of stored data.
  - Inline add/edit forms with URL validation via `normalizeServerUrl()`/`normalizeManualServerUrl()`, duplicate prevention against saved entries and the public directory, and localized inline feedback.
  - Scheme-less host:port input is normalized to `http://` only for allowlisted loopback/private hosts and `https://` for public hosts; explicit public HTTP remains rejected.
  - Connectivity probing (`GET /api/ping`, `GET /api/version`) with status, version, ping, re-check, and direct connection actions.
  - **Launcher parity and EN/PT localization:** `src/data/launchContent.ts`, persisted language switcher, theme toggle, optional 30-second auto-refresh, manual refresh, third-party responsibility disclaimer, server counts, and discovery sort by ping or name.
  - Public cards include official/region/language/tag badges, localized description, version/ping, save-to-My-Servers state, details, and connect actions.
  - Server details use `GET /api/status?language=<lang>` with the shared `8000ms` timeout; welcome, MOTD, and rules use safe text-based basic Markdown rendering. External policy links require a confirmation dialog displaying the destination before opening.
  - `/launch/` remains `noindex, nofollow`, disallowed in `public/robots.txt`, and excluded from `public/sitemap.xml`.
  - StrictMode-safe async result handling and self-contained launcher styles in `src/styles/launch.scss`, using shared CSS variables in both themes; `/launch/` does not load `portal.scss`.

## Planned Next (OpenCode)
- [ ] **Java `herrcht-metaserver` Integration** (blocked on metaserver rewrite): OIDC auth, community server listings, UP/DOWN voting, and comments.
- [ ] **v0.5.0 Release Cutover:** Add `CNAME` (`herrcht.fgd-sys.site`) and trigger Search Console re-indexing.