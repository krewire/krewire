module github.com/krewire/krewire/apps/pkg

go 1.27.3

require (
	pkg.krewire.com/go/app v0.1.0
	pkg.krewire.com/go/config v0.1.0
	pkg.krewire.com/go/web v0.1.0
)

require (
	github.com/chai2010/webp v1.4.0 // indirect
	github.com/rogpeppe/go-internal v1.16.0 // indirect
	github.com/tdewolff/minify/v2 v2.24.19 // indirect
	github.com/tdewolff/parse/v2 v2.8.16 // indirect
	golang.org/x/image v0.49.0 // indirect
	golang.org/x/net v0.65.0 // indirect
	gopkg.in/yaml.v3 v3.0.1 // indirect
	pkg.krewire.com/go/async v0.1.0 // indirect
	pkg.krewire.com/go/cache v0.1.0 // indirect
	pkg.krewire.com/go/core v0.1.0 // indirect
	pkg.krewire.com/go/data v0.1.0 // indirect
	pkg.krewire.com/go/messaging v0.1.0 // indirect
	pkg.krewire.com/go/observability v0.1.0 // indirect
	pkg.krewire.com/go/runtime v0.1.0 // indirect
	pkg.krewire.com/go/security v0.1.0 // indirect
	github.com/krewire/ui/tui v0.1.0 // indirect
	github.com/krewire/ui/css v0.1.0 // indirect
	github.com/krewire/ui/kiw v0.1.0 // indirect
	github.com/krewire/ui/ts v0.1.0 // indirect
	github.com/krewire/ui/web v0.1.0 // indirect
)

replace (
	pkg.krewire.com/go/app => ../../../go/app
	pkg.krewire.com/go/async => ../../../go/async
	pkg.krewire.com/go/cache => ../../../go/cache
	pkg.krewire.com/go/config => ../../../go/config
	pkg.krewire.com/go/core => ../../../go/core
	pkg.krewire.com/go/data => ../../../go/data
	pkg.krewire.com/go/infra => ../../../go/infra
	pkg.krewire.com/go/mcp => ../../../go/mcp
	pkg.krewire.com/go/messaging => ../../../go/messaging
	pkg.krewire.com/go/observability => ../../../go/observability
	pkg.krewire.com/go/runtime => ../../../go/runtime
	pkg.krewire.com/go/security => ../../../go/security
	pkg.krewire.com/go/testing => ../../../go/testing
	github.com/krewire/ui/tui => ../../../ui/tui
	github.com/krewire/ui/css => ../../../ui/css
	github.com/krewire/ui/kiw => ../../../ui/kiw
	github.com/krewire/ui/ts => ../../../ui/ts
	github.com/krewire/ui/web => ../../../ui/web
	pkg.krewire.com/go/web => ../../../go/web
)
