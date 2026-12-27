# Architecture

## Multi-Page Application (MPA)

`herrcht-launcher-web` uses Vite MPA mode so search engines receive complete, indexable HTML entry points for `/en/` and `/pt/` without relying on client-side routing for SEO.

| Route | Entry HTML | React Entry | Indexed | Purpose |
| --- | --- | --- | --- | --- |
| `/` | `index.html` | *(inline script)* | Yes | Redirects to `./pt/` or `./en/` based on `navigator.languages` (fallback: `./en/`) |
| `/en/` | `en/index.html` | `src/entries/en.tsx` | Yes | English project portal |
| `/pt/` | `pt/index.html` | `src/entries/pt.tsx` | Yes | Portuguese project portal |
| `/launch/` | `launch/index.html` | `src/entries/launch.tsx` | **No** (`noindex, nofollow`) | Federated server launcher |

## Styling & Theming

- `src/styles/global.scss`: Defines CSS custom properties for `dark` (default) and `light` themes (`[data-theme='dark']` / `[data-theme='light']`), aligned with the Herrcht icon palette (`#090F17`, `#8CE8DF`, `#E0C18B`).
- `src/styles/portal.scss`: Portal layout, orbital hero visual, ecosystem list, release cards, and responsive breakpoints (`900px`, `680px`).
- `src/styles/launch.scss`: Launcher header, filter bar, server cards, status badges, and empty/error states.

## External Integrations

- **GitHub Releases API:** Used by `src/services/releases.ts` to display published releases for `herrcht/herrcht-server` and `herrcht/herrcht-client`.
- **Metaserver Directory:** `src/services/discovery.ts` fetches `servers.json` (Schema v2: multilingual `descriptions` and canonical `tags`).
- **Instance Health Probes:** For each discovered server, calls `GET /api/ping?clientTimestamp=<ms>` and `GET /api/version` with an `8000ms` timeout.