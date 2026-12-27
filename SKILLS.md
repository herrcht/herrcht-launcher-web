# SKILLS.md — Reusable Workflow Recipes

Each skill below is a self-contained recipe: invoke it **by name alone** and follow its inputs, steps, and verification criteria. Standing repo policy lives in `AGENTS.md`; skills assume it is in force and do not restate it.

## `validate-and-ship`

**When:** Before opening a PR or shipping any committed work.

**Inputs:**
- A `feature/**`, `fix/**`, or `chore/**` branch with the task's changes.
- All quality gates runnable locally (`npm` available).

**Steps:**
1. Run `npm run build && npm run lint`; fix every TypeScript error, Vite warning, and ESLint error (especially `react-hooks/set-state-in-effect`).
2. Verify branch hygiene against `develop`: run `git fetch origin --prune && git branch --merged develop` and confirm the current feature branch has not already been merged unexpectedly.
3. Run `git status` and confirm no unintended artifacts are staged (`dist/`, `.env*`, `CNAME`, editor files). Confirm no `session-*.md` file is staged or included in the commit; these files must never be committed.
4. Stage only task-related files; commit with Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `chore(scope): ...`).
5. Push the branch and open a PR targeting `develop` with a concise title and summary of user-visible changes.
6. After CI/review is green and the PR is squash-merged into `develop`, switch to `develop`, pull with `git pull --ff-only`, then delete the merged local feature branch and its remote branch (`git push origin --delete <feature-branch>`).
7. Never touch `main` during feature development or cleanup.

**Verification:**
- `npm run build && npm run lint` exits clean.
- PR diff contains no generated, secret, or `session-*.md` files.
- PR targets `develop`; after its squash merge, `develop` is fast-forward updated and the feature branch is deleted locally and remotely.
- `main` was not touched.

## `add-portal-section`

**When:** Adding or changing a section of the SEO portal (`/en/`, `/pt/`).

**Inputs:**
- The section's content and intent (heading, body, links, visuals).
- Target location in the page flow.

**Steps:**
1. Add localized strings for **both** `en` and `pt` in `src/data/portalContent.ts`; never hardcode portal copy in `PortalPage.tsx`.
2. Render the section in `src/pages/PortalPage.tsx` using the localized content.
3. Style in `src/styles/portal.scss` using existing CSS variables only; verify the result in both `dark` and `light` themes.
4. Keep `.section-aside` single-line and right-aligned on desktop, wrapping below the heading on `<= 680px`.
5. If new public assets or metadata are involved, run `seo-check` afterwards.

**Verification:**
- Section renders identically (structurally) in `/en/` and `/pt/` with fully translated copy.
- Layout correct at desktop, `900px`, and `680px`/`520px` breakpoints in both themes.
- `npm run build && npm run lint` clean.

## `launcher-network-feature`

**When:** Adding any networked behavior to the launcher (`/launch/`): discovery, probing, persistence-backed server lists, or new API calls.

**Inputs:**
- The feature's data contract (what is fetched/stored and its shape).
- User-facing states it must express (e.g. `loading`, `checking`, `online`, `offline`, `error`, `empty`).

**Steps:**
1. Put typed contracts in `src/types/server.ts`.
2. Put fetch/probe/validation logic in `src/services/` (`discovery.ts` for remote sources, a dedicated service module for persistence such as `manualServers.ts`).
3. Validate every URL with `normalizeServerUrl()` — HTTPS required for public hosts; `http:` only for `localhost`, `127.0.0.0/8`, `[::1]`, RFC 1918 IPv4, and IPv6 ULA (`fc00::/7`). Never bypass it for user input or stored data.
4. Wrap every outbound request with `fetchWithTimeout()` (8s `AbortController`).
5. In `src/pages/LaunchPage.tsx`, handle `loading`, `error`, `empty`, and per-item probe states cleanly; use lazy `useState` initializers for synchronous sources (`localStorage`) and `.then`/`.catch` (or per-id functional updaters) for async results.
6. Keep `useEffect` free of synchronous `setState` calls and StrictMode-safe (no duplicated work or dropped results on double invocation).
7. Style new UI in `src/styles/launch.scss` with existing CSS variables; remember `/launch/` does not load `portal.scss`.

**Verification:**
- Invalid, duplicate, and non-HTTPS public URLs are rejected with clear inline feedback.
- All four probe states (`checking`, `online`, `offline`, `error`) are visually distinct in both themes.
- `npm run build && npm run lint` clean; no synchronous `setState` inside any `useEffect`.

## `seo-check`

**When:** Before any release, or after touching portal pages, `public/robots.txt`, `public/sitemap.xml`, or shared metadata.

**Inputs:**
- Access to `en/index.html`, `pt/index.html`, `launch/index.html`, and `public/`.

**Steps:**
1. Confirm `en/index.html` and `pt/index.html` each have: `canonical`, `hreflang` alternates (`en`, `pt-BR`, `x-default`), Open Graph tags (`og:image` must point to a PNG), Twitter Card tags, and JSON-LD structured data.
2. Confirm `launch/index.html` has `<meta name="robots" content="noindex, nofollow" />`.
3. Confirm `public/robots.txt` disallows `/launch/` and allows `/`, `/en/`, `/pt/`.
4. Confirm `public/sitemap.xml` lists only `/en/` and `/pt/` (never `/launch/`).

**Verification:**
- All four checks pass with no missing or stale tags.
- No indexed-route change was made to the launcher.
