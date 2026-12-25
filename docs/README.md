# Krewire Monorepo (`docs.krewire.com` & `pkg.krewire.com`)

Monorepo hosting two Krewire web platforms under the canonical `apps/` layout:

- `apps/docs/` — Bilingual documentation site (`docs.krewire.com`, `krewire-docs` container).
- `apps/pkg/` — Unified polyglot package registry & frontend (`pkg.krewire.com`, `krewire-pkg` container).
- `deploy/docker/` — Dockerfiles and Nginx configuration for both services.
- `scripts/py/` — Documentation parity and smoke-check scripts.
- `tests/site/` — Site manifest and command parity fixtures.
