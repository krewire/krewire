---
title: "Authentication Primitives"
description: "Cryptographic JWT signing and verification, HTTP Basic Authentication with constant-time password comparison in auth."
date: "2026-12-26"
---

# Authentication Primitives (`auth`)

Import path: `pkg.krewire.com/go/security/auth`

`auth` provides core cryptographic authentication primitives and token verification routines for APIs and web services.

---

## JWT Authentication

Sign, parse, and verify cryptographically signed JSON Web Tokens using HMAC-SHA256:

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

	// Sign token (auth.Claims is map[string]any)
	token, err := auth.SignJWT(secret, auth.Claims{
		"sub": "user_123",
		"exp": time.Now().Add(24 * time.Hour).Unix(),
	})
	_ = token
	_ = err

	// Middleware verification
	router := web.NewRouter()
	router.Use(auth.JWTAuth(secret))

	// HTTP Basic Authentication with constant-time verification
	expectedPass := []byte(os.Getenv("ADMIN_PASSWORD"))
	router.Use(auth.BasicAuth("AdminRealm", func(user, pass string) bool {
		return user == "admin" && subtle.ConstantTimeCompare([]byte(pass), expectedPass) == 1
	}))
}
```

Use `auth.ParseJWT(secret, token)` when verifying tokens directly outside middleware.