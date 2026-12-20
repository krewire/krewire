module github.com/krewire/krewire

go 1.27.3

require (
	github.com/krewire/test v0.1.0
	go.krewire.com/core/app v0.1.0
	go.krewire.com/core/env v0.1.0
	go.krewire.com/core/errors v0.1.0
	go.krewire.com/core/lifecycle v0.1.0
	go.krewire.com/core/log v0.1.0
	go.krewire.com/data/cache v0.1.0
	go.krewire.com/data/fs v0.1.0
	go.krewire.com/data/orm v0.1.0
	go.krewire.com/data/sqlite v0.1.0
	go.krewire.com/data/storage v0.1.0
	go.krewire.com/messaging/mail v0.1.0
	go.krewire.com/observability/telemetry v0.1.0
	go.krewire.com/security/auth v0.1.0
	go.krewire.com/security/http v0.1.0
	go.krewire.com/security/validation v0.1.0
	go.krewire.com/tui/core v0.1.0
	go.krewire.com/tui/term v0.1.0
	go.krewire.com/ui/node v0.1.0
	go.krewire.com/web/registry v0.1.0
	go.krewire.com/web/router v0.1.0
	go.krewire.com/web/server v0.1.0
)

replace (
	github.com/krewire/test => ../test
	go.krewire.com/core/app => ../go/core/app
	go.krewire.com/core/env => ../go/core/env
	go.krewire.com/core/errors => ../go/core/errors
	go.krewire.com/core/lifecycle => ../go/core/lifecycle
	go.krewire.com/core/log => ../go/core/log
	go.krewire.com/data/cache => ../go/data/cache
	go.krewire.com/data/fs => ../go/data/fs
	go.krewire.com/data/orm => ../go/data/orm
	go.krewire.com/data/sqlite => ../go/data/sqlite
	go.krewire.com/data/storage => ../go/data/storage
	go.krewire.com/messaging/mail => ../go/messaging/mail
	go.krewire.com/observability/telemetry => ../go/observability/telemetry
	go.krewire.com/security/auth => ../go/security/auth
	go.krewire.com/security/http => ../go/security/http
	go.krewire.com/security/validation => ../go/security/validation
	go.krewire.com/tui/core => ../go/tui/core
	go.krewire.com/tui/term => ../go/tui/term
	go.krewire.com/ui/node => ../go/ui/node
	go.krewire.com/web/registry => ../go/web/registry
	go.krewire.com/web/router => ../go/web/router
	go.krewire.com/web/server => ../go/web/server
)
