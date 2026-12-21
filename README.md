# herrcht-launcher-web

Lightweight React web launcher and federated server directory for **Herrcht MMO**.

This repository serves as the web entry point (`herrcht-client.fgd-sys.site`) for discovering public instances via the metaserver, checking server status and version compatibility, managing custom server URLs locally, and launching players directly into the selected server.

> **Status:** Early setup (pre-development). The initial implementation will begin alongside the `0.5.0` cycle.

## Planned Features

- **Federated Server Discovery:** Fetch and display public instances from the `herrcht-metaserver` manifest (`servers.json`, Schema v2), including multilingual descriptions and canonical tags.
- **Health & Compatibility Checks:** Query `GET /api/status?language=` and `GET /api/version` to display online state, latency, and compatibility.
- **Custom Servers:** Add, edit, and remove private or local server URLs stored in `localStorage`.
- **Direct Launch:** Redirect players to the root (`/`) of the chosen instance.
- **Internationalization (i18n):** Browser language detection with English as the default fallback.

## Planned Stack

- React + TypeScript
- Vite
- Sass

## Ecosystem

- [`herrcht-server`](https://github.com/herrcht/herrcht-server) — Authoritative Java / Spring Boot backend
- [`herrcht-client`](https://github.com/herrcht/herrcht-client) — Multi-platform Flutter client
- [`herrcht-metaserver`](https://github.com/herrcht/herrcht-metaserver) — Public Git-versioned server directory
- [`herrcht-mail-sdk`](https://github.com/herrcht/herrcht-mail-sdk) — Zero-dependency Java 25 email plugin SPI

## Community Standards

Please read our [Code of Conduct](CODE_OF_CONDUCT.md) before participating in this repository.

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See the [LICENSE](LICENSE) file for details.