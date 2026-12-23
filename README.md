# Krewire Documentation (`docs.krewire.com`)

Official bilingual documentation site (EN & ID) for the Krewire ecosystem, deployed in the `krewire-docs` Docker container at `https://docs.krewire.com/`.

The Go application runtime module previously hosted here has moved to `go/app` (`pkg.krewire.com/go/app`), and the TypeScript runtime module has moved to `ts/app` (`@krewire/app`).

## Deploy

```bash
docker compose -f docker-compose.docs.yml up -d --build
```

## Verification

```bash
python3 scripts/py/check-i18n-parity.py
python3 -m unittest discover -s scripts/py -p 'test_*.py'
python3 scripts/py/site_smoke.py
```
