---
title: "Declarative Struct Validation"
description: "Reflection-based struct and scalar validation using validate tags in Go-first validation."
date: "2026-12-26"
---

# Declarative Struct Validation (`validation`)

Import path: `pkg.krewire.com/go/security/validation` (also re-exported from `pkg.krewire.com/go/security`)

The `validation` package validates Go structs, maps, and scalar fields using `validate` struct tags. It is framework-agnostic and relies on the Go standard library, allowing HTTP handlers, CLI commands, DTOs, and domain entities to share one unified validation engine.

---

## 1. Supported Rules

- **`required`**: Field must not be zero-valued, empty, or `nil`.
- **`omitempty`**: Skips remaining rules when the value is zero.
- **`min=N`** / **`max=N`**: Minimum or maximum numeric value, Unicode rune count (for strings), or collection length (slice, array, map).
- **`len=N`**: Exact Unicode rune count or collection length.
- **`gt=N`** / **`gte=N`** / **`lt=N`** / **`lte=N`**: Strict or inclusive numeric comparisons.
- **`email`**: Valid RFC 5322 email address format.
- **`url`**: Valid `http` or `https` URL with a non-empty host.
- **`uuid`**: Canonical `8-4-4-4-12` hexadecimal UUID.
- **`slug`**: Lowercase alphanumeric words joined by single hyphens.
- **`alpha`** / **`alphanum`**: ASCII letters only, or ASCII letters and digits.
- **`numeric`**: Valid numeric string or numeric Go kind.
- **`ip`**: Valid IPv4 or IPv6 address.
- **`oneof=a b c`**: Value must match one of the listed options.
- **`pattern=regex`**: Value must match the anchored regular expression.

---

## 2. Core API Reference

- **`validation.Struct(v any) error`**: Validates a struct or pointer to a struct. Returns `nil` when all rules pass, or a `*validation.ValidationError` detailing failing fields.
- **`validation.Field(value any, tag string) error`**: Validates a single scalar value against a rule string.
- **`validation.Map(data map[string]any, rules map[string]string) error`**: Validates dynamic maps against field rules.
- **`validation.RegisterRule(name string, fn rules.Evaluator)`**: Registers or overrides a custom validation rule safely for concurrent use.
- **`(*validation.ValidationError).Map() map[string]string`**: Returns a field-to-message lookup map suitable for JSON API responses.

Scaffolded DTO request structs (`krew make dto`, `krew make model`, `krew make resource`, `krew make module`) include a `Validate() error` method wired to `validation.Struct(r)`.

---

## 3. Usage Example

```go
package main

import (
	"errors"
	"fmt"
	"reflect"
	"strings"

	"pkg.krewire.com/go/security/validation"
)

type UserRegistration struct {
	Username string `json:"username" validate:"required,min=3,max=32,slug"`
	Email    string `json:"email"    validate:"required,email"`
	Website  string `json:"website"  validate:"omitempty,url"`
	Role     string `json:"role"     validate:"required,oneof=developer admin observer"`
	Age      int    `json:"age"      validate:"gte=13,lte=120"`
}

func main() {
	validation.RegisterRule("prefix_kw", func(_ string, v reflect.Value) (bool, error) {
		return v.Kind() != reflect.String || !strings.HasPrefix(v.String(), "kw_"), nil
	})

	user := UserRegistration{
		Username: "al",
		Email:    "invalid-email",
		Website:  "not-a-url",
		Role:     "superuser",
		Age:      10,
	}

	if err := validation.Struct(user); err != nil {
		var valErr *validation.ValidationError
		if errors.As(err, &valErr) {
			for field, msg := range valErr.Map() {
				fmt.Printf("%s: %s\n", field, msg)
			}
		}
	}
}
```

---

## 4. Alignment with the Three Pillars (3S)

- **Secure (S1)**: Invariants are validated at the perimeter before untrusted client payloads reach databases, command executors, or file storage.
- **Sustainable (S2)**: Go-first standard library reflection; zero CGO.
- **Scalable (S3)**: Single validation schema shared identically across web handlers, DTOs, CLI arguments, and background jobs.
