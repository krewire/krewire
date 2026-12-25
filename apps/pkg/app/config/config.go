package config

import (
	"os"
	"strings"

	goconfig "pkg.krewire.com/go/config"
)

// ServerConfig holds HTTP server and domain settings for krewire-pkg.
type ServerConfig struct {
	Addr      string `yaml:"addr" env:"KREWIRE_PKG_ADDR"`
	Domain    string `yaml:"domain" env:"KREWIRE_PKG_DOMAIN"`
	StaticDir string `yaml:"static_dir" env:"KREWIRE_PKG_STATIC_DIR"`
}

// Defaults returns baseline settings for krewire-pkg.
func Defaults() ServerConfig {
	return ServerConfig{
		Addr:      ":8096",
		Domain:    "pkg.krewire.com",
		StaticDir: "/srv/pkg-site",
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
