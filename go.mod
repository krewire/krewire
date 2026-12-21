module github.com/krewire/krewire

go 1.27.3

require (
	github.com/krewire/test v0.1.0
	pkg.krewire.com/go/core/app v0.1.0
	pkg.krewire.com/go/core/env v0.1.0
	pkg.krewire.com/go/core/errors v0.1.0
	pkg.krewire.com/go/core/lifecycle v0.1.0
	pkg.krewire.com/go/core/log v0.1.0
	pkg.krewire.com/go/data/cache v0.1.0
	pkg.krewire.com/go/data/fs v0.1.0
	pkg.krewire.com/go/data/orm v0.1.0
	pkg.krewire.com/go/data/sqlite v0.1.0
	pkg.krewire.com/go/data/storage v0.1.0
	pkg.krewire.com/go/messaging/mail v0.1.0
	pkg.krewire.com/go/observability/telemetry v0.1.0
	pkg.krewire.com/go/security/auth v0.1.0
	pkg.krewire.com/go/security/http v0.1.0
	pkg.krewire.com/go/security/validation v0.1.0
	pkg.krewire.com/go/tui/core v0.1.0
	pkg.krewire.com/go/tui/term v0.1.0
	pkg.krewire.com/go/ui/core v0.1.0
	pkg.krewire.com/go/ui/kiw v0.1.0
	pkg.krewire.com/go/ui/node v0.1.0
	pkg.krewire.com/go/ui/styles v0.1.0
	pkg.krewire.com/go/web/registry v0.1.0
	pkg.krewire.com/go/web/router v0.1.0
	pkg.krewire.com/go/web/server v0.1.0
)

replace (
	github.com/krewire/test => ../test
	pkg.krewire.com/go/core/app => ../go/core/app
	pkg.krewire.com/go/core/env => ../go/core/env
	pkg.krewire.com/go/core/errors => ../go/core/errors
	pkg.krewire.com/go/core/lifecycle => ../go/core/lifecycle
	pkg.krewire.com/go/core/log => ../go/core/log
	pkg.krewire.com/go/data/cache => ../go/data/cache
	pkg.krewire.com/go/data/fs => ../go/data/fs
	pkg.krewire.com/go/data/orm => ../go/data/orm
	pkg.krewire.com/go/data/sqlite => ../go/data/sqlite
	pkg.krewire.com/go/data/storage => ../go/data/storage
	pkg.krewire.com/go/messaging/mail => ../go/messaging/mail
	pkg.krewire.com/go/observability/telemetry => ../go/observability/telemetry
	pkg.krewire.com/go/security/auth => ../go/security/auth
	pkg.krewire.com/go/security/http => ../go/security/http
	pkg.krewire.com/go/security/validation => ../go/security/validation
	pkg.krewire.com/go/tui/core => ../go/tui/core
	pkg.krewire.com/go/tui/term => ../go/tui/term
	pkg.krewire.com/go/ui/core => ../go/ui/core
	pkg.krewire.com/go/ui/kiw => ../go/ui/kiw
	pkg.krewire.com/go/ui/node => ../go/ui/node
	pkg.krewire.com/go/ui/styles => ../go/ui/styles
	pkg.krewire.com/go/web/registry => ../go/web/registry
	pkg.krewire.com/go/web/router => ../go/web/router
	pkg.krewire.com/go/web/server => ../go/web/server
)
