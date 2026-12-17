module github.com/krewire/krewire

go 1.27.3

require (
	go.krewire.com/core/errors v0.0.0
	go.krewire.com/core/log v0.0.0
	go.krewire.com/security/http v0.0.0
	go.krewire.com/web/router v0.0.0
)

replace (
	go.krewire.com/core/errors => ../go/core/errors
	go.krewire.com/core/log => ../go/core/log
	go.krewire.com/security/http => ../go/security/http
	go.krewire.com/web/router => ../go/web/router
)
