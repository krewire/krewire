---
title: "Authentication Primitives"
description: "Cryptographic JWT signing and verification, HTTP Basic Authentication with constant-time password comparison in auth."
date: "2026-10-25"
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
	"time"

	"pkg.krewire.com/go/security/auth"
	"pkg.krewire.com/go/web"
)

func main() {
	secretKey := "my-secret-key"

	// Sign token
	token, err := auth.SignJWT(auth.Claims{
		Subject:   "user_123",
		ExpiresAt: time.Now().Add(24 * time.Hour),
	}, []byte(secretKey))

	// Middleware verification
	router := web.NewRouter()
	router.Use(auth.JWTAuth(auth.JWTConfig{
		Secret: []byte(secretKey),
	}))
}
```

---

## Basic Authentication

RFC 7617 HTTP Basic Authentication with constant-time password comparison to prevent timing attacks:

```go
router.Use(auth.BasicAuth("AdminRealm", map[string]string{
    "admin": os.Getenv("ADMIN_PASSWORD"),
}))
```\n