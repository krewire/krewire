# AGENTS.md — Krewire Framework

Agent guide for `github.com/krewire/krewire` ([https://github.com/krewire/krewire](https://github.com/krewire/krewire)).

`krewire/krewire` is the opinionated composite framework built on top of `pkg.krewire.com/go/*` ([krewire/go](https://github.com/krewire/go)) and `@krewire/*` ([krewire/ts](https://github.com/krewire/ts)).

## Quality Gates
- Go: `gofmt -l .`, `go vet ./...`, `go test ./...`, `CGO_ENABLED=0 go build ./...`
- TypeScript: `cd ts && npm run build && npm test`

## Closing Replies

- End every task reply with a concise, actionable **Next Steps** recommendation (1–3 concrete follow-ups relevant to the completed work).
