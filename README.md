# Krewire Framework (`krewire/krewire`)

> **Opinionated composite application framework built on top of Krewire Libraries (`krewire/go` and `krewire/ts`).**

## Framework vs. Libraries

- **Krewire Libraries** ([krewire/go](https://github.com/krewire/go), [krewire/ts](https://github.com/krewire/ts)): Unopinionated, modular building blocks—your application owns the control flow and imports only what it needs.
- **Krewire Framework** ([krewire/krewire](https://github.com/krewire/krewire)): The opinionated composite runtime (*inversion of control*) that wires Krewire Libraries into a batteries-included application container with lifecycle hooks, DI, security headers, routing, and `/healthz` conventions.

## Usage

- **Go** (`github.com/krewire/krewire`): `krewire.New(krewire.Config{...}).Use(...).Route(...).Run(ctx)`
- **TypeScript** (`@krewire/framework`): `createApp({ name: "..." }).use(...).route(...).handle(req)`
