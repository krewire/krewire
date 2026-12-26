package config

import (
	"os"
	"strings"

	goconfig "pkg.krewire.com/go/config"
)

// ServerConfig holds HTTP server, environment, proxy, and domain settings for krewire-pkg.
type ServerConfig struct {
	Addr           string   `yaml:"addr" env:"KREWIRE_PKG_ADDR"`
	Domain         string   `yaml:"domain" env:"KREWIRE_PKG_DOMAIN"`
	StaticDir      string   `yaml:"static_dir" env:"KREWIRE_PKG_STATIC_DIR"`
	UIDistDir      string   `yaml:"ui_dist_dir" env:"KREWIRE_PKG_UI_DIST_DIR"`
	Environment    string   `yaml:"env" env:"APP_ENV"`
	TrustedProxies []string `yaml:"trusted_proxies"`
}

// Defaults returns baseline settings for krewire-pkg.
func Defaults() ServerConfig {
	return ServerConfig{
		Addr:        ":8096",
		Domain:      "pkg.krewire.com",
		StaticDir:   "/srv/pkg-site",
		UIDistDir:   "/srv/ui-dist",
		Environment: "production",
		TrustedProxies: []string{
			"127.0.0.1/32",
			"::1/128",
			"10.0.0.0/8",
			"172.16.0.0/12",
			"192.168.0.0/16",
		},
	}
}

// Load merges Defaults, an optional YAML config file, and environment overrides.
func Load(path string) (ServerConfig, error) {
	cfg := Defaults()
	if strings.TrimSpace(path) != "" {
		if err := goconfig.LoadOrDefault(path, &cfg); err != nil {
			return ServerConfig{}, err
		}
	}
	if err := goconfig.OverrideEnv(&cfg, goconfig.WithPrefix("KREWIRE_PKG")); err != nil {
		return ServerConfig{}, err
	}
	return cfg, nil
}

// FromEnv loads defaults with optional KREWIRE_PKG_CONFIG_FILE and env overrides.
func FromEnv() (ServerConfig, error) {
	return Load(os.Getenv("KREWIRE_PKG_CONFIG_FILE"))
}
