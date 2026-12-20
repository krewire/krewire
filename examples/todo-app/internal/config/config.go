// Package config defines the typed application configuration
// using zero-config defaults and environment overrides.
package config

import (
	"fmt"
	"os"

	rconfig "pkg.krewire.com/go/core/config"
	validation "pkg.krewire.com/go/security/validation"
)

// Metadata holds zero-config application metadata.
type Metadata struct {
	Project Project `yaml:"project"`
	Dev     Dev     `yaml:"dev"`
}

// Project holds the project metadata section.
type Project struct {
	Name    string `yaml:"name" validate:"required"`
	Kind    string `yaml:"kind" validate:"required"`
	Version string `yaml:"version"`
}

// Dev holds the dev server configuration section.
type Dev struct {
	Port int `yaml:"port"`
}

// Addr returns the listen address derived from env or dev.port.
func (m *Metadata) Addr() string {
	if addr := os.Getenv("APP_ADDR"); addr != "" {
		return addr
	}
	if m.Dev.Port > 0 {
		return fmt.Sprintf(":%d", m.Dev.Port)
	}
	return ":8080"
}

// Env returns the environment variable for key, or fallback if unset or empty (KWL-CFGV-005).
func Env(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

// LoadMetadata returns zero-config metadata overlaid with environment variables and
// validated.
func LoadMetadata() (*Metadata, error) {
	cfg := &Metadata{
		Project: Project{
			Name:    "todo-app",
			Kind:    "app",
			Version: "0.1.0",
		},
		Dev: Dev{Port: 8080},
	}
	if err := rconfig.Override(cfg, os.LookupEnv); err != nil {
		return nil, err
	}
	if err := validation.Struct(cfg); err != nil {
		return nil, fmt.Errorf("config: %w", err)
	}
	return cfg, nil
}
