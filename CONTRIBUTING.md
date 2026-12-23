# Contributing to Herrcht Launcher Web

Thank you for contributing to **`herrcht-launcher-web`**, the React web launcher for the **Herrcht** ecosystem.

Before opening an issue or Pull Request, please read our organization-wide rules (roadmap alignment, Git workflow, branching, testing, and review criteria):

- **General Contribution Guidelines:** [https://herrcht-docs.fgd-sys.site/contributing/general-guidelines.html](https://herrcht-docs.fgd-sys.site/contributing/general-guidelines.html)
- **Roadmap (GitHub Projects):** [https://github.com/orgs/herrcht/projects/2](https://github.com/orgs/herrcht/projects/2)
- **Central Discussions:** [https://github.com/herrcht/herrcht-launcher-web/discussions](https://github.com/herrcht/herrcht-launcher-web/discussions)
- **Code of Conduct:** [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

## Repository-Specific Rules (`herrcht-launcher-web`)

- **Scope:** This repository covers **only the launcher** (federated server discovery, status/version checks, manual servers, and redirecting players to selected instances) plus integration with `herrcht.fgd-sys.site`. Game UI belongs in `herrcht-game-web`.
- **Stack:** React (TypeScript recommended) with clean component separation.
- **Quality & Checks:** Ensure linting, type checking, unit tests, and the production build pass locally before opening a Pull Request.
- **Security:** Sanitize all dynamic/external data rendered in the UI (including server descriptions, tags, and BBCode where applicable) and avoid introducing untrusted external links.
- **Language:** All code, comments, commit messages, documentation, and Pull Request descriptions must be written in **English**.