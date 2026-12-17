package data

import (
	kfs "go.krewire.com/data/fs"
	"go.krewire.com/data/storage"
)

// Storage is re-exported from go.krewire.com/data/storage so apps stay decoupled from concrete backends.
type Storage = storage.Store

// NewLocalStorage constructs a traversal-safe local file storage rooted at root.
func NewLocalStorage(root string) (*storage.Local, error) {
	return storage.NewLocal(root, kfs.OS{})
}
