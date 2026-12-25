module github.com/krewire/krewire/apps/pkg

go 1.27.3

require (
	pkg.krewire.com/go/config v0.1.0
	pkg.krewire.com/go/web v0.1.0
)

require (
	github.com/kr/text v0.2.0 // indirect
	github.com/rogpeppe/go-internal v1.16.0 // indirect
	gopkg.in/yaml.v3 v3.0.1 // indirect
)

replace (
	pkg.krewire.com/go/config => ../../../go/config
	pkg.krewire.com/go/core => ../../../go/core
	pkg.krewire.com/go/security => ../../../go/security
	pkg.krewire.com/go/ui => ../../../go/ui
	pkg.krewire.com/go/web => ../../../go/web
)
