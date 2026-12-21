module github.com/krewire/krewire

go 1.27.3

require (
	pkg.krewire.com/go/devtools v0.1.0
	pkg.krewire.com/go/core v0.1.0
	pkg.krewire.com/go/data v0.1.0
	pkg.krewire.com/go/messaging v0.1.0
	pkg.krewire.com/go/observability v0.1.0
	pkg.krewire.com/go/security v0.1.0
	pkg.krewire.com/go/tui v0.1.0
	pkg.krewire.com/go/ui v0.1.0
	pkg.krewire.com/go/web v0.1.0
)

replace (
	pkg.krewire.com/go/devtools => ../go/devtools
	pkg.krewire.com/go/core => ../go/core
	pkg.krewire.com/go/data => ../go/data
	pkg.krewire.com/go/messaging => ../go/messaging
	pkg.krewire.com/go/observability => ../go/observability
	pkg.krewire.com/go/security => ../go/security
	pkg.krewire.com/go/tui => ../go/tui
	pkg.krewire.com/go/ui => ../go/ui
	pkg.krewire.com/go/web => ../go/web
)
