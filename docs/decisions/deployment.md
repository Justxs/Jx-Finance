# Deployment: decisions

Related: architecture [Containers and the recovery command](../architecture/deployment.md).

## Current

Gitea Actions configuration already exists, including client drift; no platform-selection question remains

The API and Caddy run as non-root users with all Linux capabilities dropped. Compose maps the public ports to unprivileged ports in the containers.

## Left to the operator

Deployment choices still belong to the operator: host/private address, hostname/certificate trust and production credentials. Email is now one of them: the application carries the machinery, but the SMTP server, the sender address and `App:SiteUrl` are the operator's to fill in, and nothing in the product stops working while they are empty. Advanced features still require a later scoped change, not an implied promise in this release.

## Log

Newest first. Each entry is a choice between real alternatives: what was chosen, what was rejected, and why.

- **2026-12-21.** Caddy caches the hashed files under `/assets/` for a year as `immutable`, sends every other static file, `index.html` included, as `no-cache`, and serves Brotli and gzip copies written at image build time through `precompressed br gzip`.
  - Rejected: Leaving caching to the browser's heuristics, which could keep an old `index.html` after an upgrade and ask for chunks the new image no longer has; `max-age` on `index.html`, for the same reason; compressing only on the fly with `encode`, which redoes the work for a 2 MB script on every cold load and cannot afford Brotli's highest level; a Vite compression plugin, when two command-line tools in the build stage do the same.
  - Why: Static files had no `Cache-Control` at all. The main script is about 20 percent smaller as Brotli at level 11 than as gzip at level 9 (on 2026-12-21: 529 KB against 657 KB before this change's bundle split), and a returning browser now loads it from its cache without a request.
- **2026-12-15.** Caddy runs as UID 10001 and listens on 8080 for HTTP or 8443 for HTTPS. Compose keeps the existing host ports.
  - We considered keeping ports 80 and 443 inside the container with a capability to bind low ports. Port mapping already handles this, so the web server can run without capabilities. A fixed UID also lets operators preserve the existing certificate authority when updating [volume ownership](../architecture/deployment.md#containers).
- **2026-11-29.** PostgreSQL 18 replaces 16 before the first release, with the data volume mounted at `/var/lib/postgresql`; the Testcontainers image is pinned by digest like the others and refreshed by `scripts/update-images.mjs`, and the frontend build image moves to Node 26
  - Rejected: Staying on PostgreSQL 16, which is supported until November 2028; waiting for a release and offering a dump-and-restore upgrade then; keeping the old mount point through `PGDATA`
  - Why: Once self-hosters run the application, every major upgrade is a dump and restore on each installation, while before the first release it costs one development database. 18 adds a native `uuidv7()`, asynchronous I/O and planner statistics that survive `pg_upgrade`. The 18 image keeps its cluster in a versioned folder so a later `pg_upgrade --link` can run inside one volume, which needs the volume one level up; overriding `PGDATA` would give that up. Node 26 is the current LTS line and matches `@types/node`.
- **2026-09-19.** Signing key, Data Protection keys and backups stay unencrypted on their volumes; the risk and the operator's mitigations (host disk encryption, volume permissions, download-and-delete for backups) are documented in Quality requirements
  - Rejected: Encrypting them in the application with a key from `.env` or a passphrase
  - Why: A key stored on the same host protects against nothing that disk encryption does not, and a passphrase typed at start breaks unattended restarts; where a real key lives is the operator's key-management decision, not something the application should invent
- **2026-09-19.** Base images pinned as patch tag plus digest, refreshed by `scripts/update-images.mjs` inside the weekly update pull request
  - Rejected: Floating tags (`postgres:16`, `caddy:2-alpine`); digest only without a tag; a bot such as Renovate
  - Why: A floating tag makes builds differ between hosts and days; a bare digest is unreadable in review; Renovate is another service to run for six images. The script talks to the registry API directly, so it runs in Gitea Actions without Docker
- **2026-09-19.** The production overlay replaces port lists (`!override`, `!reset`) and publishes only 443; `Caddyfile.production` is baked into the frontend image and selected by command
  - Rejected: A `FRONTEND_PORT` variable in the base file; a separate full production compose file; bind-mounting the Caddyfile
  - Why: Compose merges port lists, which left `8081:80` published beside 443. The e2e overlay already uses the same tags; a second full file would drift; a bind mount fails when the Docker daemon cannot see the checkout, as in CI
- **2026-09-19.** HSTS is sent without `includeSubDomains` and without `preload`
  - Rejected: Adding `includeSubDomains`
  - Why: The hostname is operator-chosen and private; sibling subdomains may serve plain HTTP, cookies are host-only, and an internal name cannot be preloaded
- **2026-09-19.** The frontend dependency audit blocks CI only for shipped packages (`nub audit --prod`); development-only advisories are printed
  - Rejected: Failing on every advisory; no audit
  - Why: On 2026-09-19 the full audit listed 13 advisories, all denial-of-service issues in build tooling (brace-expansion, browserslist, fast-uri, linkify-it, baseline-browser-mapping) that never reach the browser; blocking on them would stop unrelated work until upstream releases
