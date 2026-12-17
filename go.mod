module github.com/krewire/krewire

go 1.27.3

require (
	github.com/krewire/test v0.0.0
	go.krewire.com/core/app v0.0.0
	go.krewire.com/core/env v0.0.0
	go.krewire.com/core/errors v0.0.0
	go.krewire.com/core/lifecycle v0.0.0
	go.krewire.com/core/log v0.0.0
	go.krewire.com/data/cache v0.0.0
	go.krewire.com/observability/telemetry v0.0.0
	go.krewire.com/security/http v0.0.0
	go.krewire.com/tui/core v0.0.0
	go.krewire.com/tui/term v0.0.0
	go.krewire.com/ui/node v0.0.0
	go.krewire.com/web/router v0.0.0
	go.krewire.com/web/server v0.0.0
)

replace (
	github.com/krewire/test => ../test
	go.krewire.com/core/app => ../go/core/app
	go.krewire.com/core/env => ../go/core/env
	go.krewire.com/core/errors => ../go/core/errors
	go.krewire.com/core/lifecycle => ../go/core/lifecycle
	go.krewire.com/core/log => ../go/core/log
	go.krewire.com/data/cache => ../go/data/cache
	go.krewire.com/observability/telemetry => ../go/observability/telemetry
	go.krewire.com/security/http => ../go/security/http
	go.krewire.com/tui/core => ../go/tui/core
	go.krewire.com/tui/term => ../go/tui/term
	go.krewire.com/ui/node => ../go/ui/node
	go.krewire.com/web/router => ../go/web/router
	go.krewire.com/web/server => ../go/web/server
)
