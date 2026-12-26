# Krewire Documentation & Package Registry

Monorepo hosting two Krewire web surfaces:

- `apps/docs/` — Official bilingual documentation site (EN & ID) deployed in `krewire-docs` at `https://docs.krewire.com/`.
- `apps/pkg/` — Unified polyglot package registry server (`pkg.krewire.com`) built on `pkg.krewire.com/go/app` (`TargetService`, `AppProvider`, `DefaultHTTPRunner`) and deployed in `krewire-pkg`.

## Deploy

```bash
docker compose -f docker-compose.docs.yml up -d --build
docker compose -f docker-compose.pkg.yml up -d --build
```

## Verification

```bash
cd apps/pkg && GOWORK=off go test ./...
python3 scripts/py/check-i18n-parity.py
python3 -m unittest discover -s scripts/py -p 'test_*.py'
python3 scripts/py/site_smoke.py
```
