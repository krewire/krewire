// Package data composes go.krewire.com/data/cache into pluggable,
// zero-lock-in data adapters for Krewire Framework applications.
package data

import (
	"go.krewire.com/data/cache"
)

// NewMemoryCache returns an in-memory cache.Cache backend.
func NewMemoryCache() cache.Cache {
	return cache.NewMemory()
}

// Cache is re-exported from go.krewire.com/data/cache so applications depend on
// the swappable port interface rather than a concrete vendor driver.
type Cache = cache.Cache
