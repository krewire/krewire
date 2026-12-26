---
title: "Primitif Autentikasi"
description: "Penandatanganan dan verifikasi kriptografis JWT, HTTP Basic Authentication dengan perbandingan waktu konstan di auth."
date: "2026-12-26"
---

# Primitif Autentikasi (`auth`)

Jalur impor: `pkg.krewire.com/go/security/auth`

`auth` menyediakan primitif autentikasi kriptografis inti dan rutinitas verifikasi token untuk API dan layanan web.

---

## Autentikasi JWT

Membuat tanda tangan, mengurai, dan memverifikasi JSON Web Token secara kriptografis menggunakan HMAC-SHA256:

```go
package main

import (
	"crypto/subtle"
	"os"
	"time"

	"pkg.krewire.com/go/security/auth"
	"pkg.krewire.com/go/web"
)

func main() {
	secret := []byte(os.Getenv("JWT_SECRET"))

	// Menandatangani token (auth.Claims bertipe map[string]any)
	token, err := auth.SignJWT(secret, auth.Claims{
		"sub": "user_123",
		"exp": time.Now().Add(24 * time.Hour).Unix(),
	})
	_ = token
	_ = err

	// Verifikasi middleware
	router := web.NewRouter()
	router.Use(auth.JWTAuth(secret))

	// HTTP Basic Authentication dengan verifikasi waktu konstan
	expectedPass := []byte(os.Getenv("ADMIN_PASSWORD"))
	router.Use(auth.BasicAuth("AdminRealm", func(user, pass string) bool {
		return user == "admin" && subtle.ConstantTimeCompare([]byte(pass), expectedPass) == 1
	}))
}
```

Gunakan `auth.ParseJWT(secret, token)` saat memverifikasi token langsung di luar middleware.