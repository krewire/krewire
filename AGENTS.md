# AGENTS.md — Krewire Framework

Agent guide for `github.com/krewire/krewire` ([https://github.com/krewire/krewire](https://github.com/krewire/krewire)).

`krewire/krewire` is the opinionated composite framework built on top of `pkg.krewire.com/go/*` ([krewire/go](https://github.com/krewire/go)) and `@krewire/*` ([krewire/ts](https://github.com/krewire/ts)).

## Dependency Policy
- The Go Libraries dependency rules are defined once, in [`krewire/go` → `docs/foundation/dependency-policy.md`](https://github.com/krewire/go/blob/main/docs/foundation/dependency-policy.md), and summarized in `content/*/docs/11-architecture/01-layered-pyramid.md` (EN and ID must agree).

## Quality Gates
- Docs: `python3 scripts/py/check-i18n-parity.py`, `python3 -m unittest discover -s scripts/py -p 'test_*.py'`, `python3 scripts/py/site_smoke.py`
- Go: `gofmt -l .`, `go vet ./...`, `go test ./...`, `CGO_ENABLED=0 go build ./...`
- TypeScript: `cd ts && npm run build && npm test`

## Closing Replies

- End every task reply with a concise, actionable **Next Steps** recommendation (1–3 concrete follow-ups relevant to the completed work).
