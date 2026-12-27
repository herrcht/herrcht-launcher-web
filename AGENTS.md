# AGENTS.md — herrcht-launcher-web

Evergreen repository contract for OpenCode and other AI coding agents. These rules are standing policy: apply them on every task without waiting for them to be repeated in a prompt.

## Project Overview

`herrcht-launcher-web` is the unified web application for Herrcht:

1. **Project Portal (SEO-friendly):** `/en/` and `/pt/`; `/` redirects based on browser language (fallback `/en/`).
2. **Web Launcher (non-indexed):** `/launch/` for federated server discovery and manual instance management.

**Explicit non-goals:**

- This app is **not a PWA**.
- Do **not** add in-app `checkUpdate`, Service Worker, or cache-purge reload logic.

## Tech Stack

- React + TypeScript + Vite (MPA mode) + Sass (SCSS).
- Static HTML entry points declared in `vite.config.ts` with `import.meta.dirname` (never `__dirname`).
- No runtime dependencies beyond React; no state or data-fetching libraries.

## MPA Routing

| Route | Entry HTML | React Entry | Indexed |
| --- | --- | --- | --- |
| `/` | `index.html` | *(inline script)* | Yes — redirects to `./pt/` or `./en/` |
| `/en/` | `en/index.html` | `src/entries/en.tsx` → `src/pages/PortalPage.tsx` | Yes |
| `/pt/` | `pt/index.html` | `src/entries/pt.tsx` → `src/pages/PortalPage.tsx` | Yes |
| `/launch/` | `launch/index.html` | `src/entries/launch.tsx` → `src/pages/LaunchPage.tsx` | **No** (`noindex, nofollow`) |

`public/robots.txt` allows `/`, `/en/`, `/pt/` and disallows `/launch/`. `public/sitemap.xml` lists only `/en/` and `/pt/`.

## Theming

- Dark is the default theme; Light/Dark switch via `data-theme="dark|light"` persisted in `localStorage` under `herrcht-theme`.
- All colors come from CSS variables defined in `src/styles/global.scss`: `--bg`, `--surface`, `--surface-2`, `--line`, `--text`, `--muted`, `--subtle`, `--accent`, `--accent-strong`, `--accent-warm`, `--accent-on`, `--header-bg`, `--border-subtle`.
- Page styles live in `src/styles/portal.scss` and `src/styles/launch.scss`. Each entry imports only what it needs (`launch.tsx` does **not** load `portal.scss`), so launcher styles must stay self-contained and use the shared variables.
- Every new style must be verified in **both** themes.

## Git & Branching Workflow

- **Base branch:** `develop`. Never commit feature work directly to `develop` or `main`.
- **Branch naming:** `<type>/<ticket-id>-<short-kebab-description>`, where `<type>` is `feature`, `fix`, or `chore` (e.g. `feature/hr-68-manual-servers`).
- **Commits:** Conventional Commits — `feat(launch): ...`, `feat(portal): ...`, `fix(...): ...`, `chore(...): ...`.
- **Pull requests:** target `develop`, squash merge, delete the branch after merge. Always verify merge status against `develop` with `git fetch origin --prune && git branch --merged develop`.
- After a squash-merged PR into `develop`, switch to `develop`, run `git pull --ff-only`, and delete the merged local and remote feature branch.
- **Never touch `main`** during feature development or cleanup.
- Never commit `session-*.md` files.
- Do **not** add a `CNAME` to `public/` or perform a domain/Search Console cutover unless explicitly instructed for the release milestone.

## Quality Gates

Run before finishing **any** task:

```bash
npm run build && npm run lint
```

- Zero TypeScript errors (`tsc -b`).
- Zero Vite config warnings (use `import.meta.dirname`).
- Zero ESLint errors — especially `react-hooks/set-state-in-effect`: never call `setState` synchronously inside `useEffect`. For synchronous sources (e.g. `localStorage`) use lazy `useState` initializers; for async work use `.then`/`.catch` with a `cancelled` flag or per-id functional updaters.
- Keep effects StrictMode-safe (StrictMode is enabled in every entry): double-invoked effects must not duplicate work or drop results.

## Security & URL Policy

- `normalizeServerUrl()` in `src/services/discovery.ts` **must** enforce:
  - `https:` required for all public hosts.
  - `http:` allowed **only** for `localhost`, `127.0.0.0/8`, `[::1]`, private IPv4 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and IPv6 ULA (`fc00::/7`).
- Every outbound `fetch` to an external server or metaserver must use an `AbortController` timeout of `8000ms` (`fetchWithTimeout()`).
- User-supplied or stored URLs are always normalized and validated before use (add, edit, probe, launch).
- Release notes markdown rendered on the portal must pass through `summarizeRelease()`.

## Language Convention

- Code, comments, commit messages, PR titles/descriptions, docs, and GitHub issues: **English**.
- User-facing portal copy is localized in `src/data/portalContent.ts` (`en` and `pt`); never hardcode portal strings inside components. Launcher copy is localized in `src/data/launchContent.ts` (`en` and `pt`).
