---
title: "Validasi Struct Deklaratif"
description: "Validasi struct dan skalar berbasis refleksi menggunakan tag validate di Go dalam validation."
date: "2026-12-26"
---

# Validasi Struct Deklaratif (`validation`)

Jalur impor: `pkg.krewire.com/go/security/validation` (juga di-re-export dari `pkg.krewire.com/go/security`)

Paket `validation` memvalidasi struct, map, dan field skalar Go menggunakan tag struct `validate`. Pustaka ini bebas framework dan menggunakan pustaka standar Go, memungkinkan handler HTTP, perintah CLI, DTO, dan entitas domain berbagi satu mesin validasi terpadu.

---

## 1. Aturan yang Didukung

- **`required`**: Nilai tidak boleh nol, kosong, atau `nil`.
- **`omitempty`**: Melewati aturan berikutnya ketika nilai bernilai nol.
- **`min=N`** / **`max=N`**: Nilai numerik minimum/maksimum, jumlah rune Unicode (untuk string), atau panjang koleksi (slice, array, map).
- **`len=N`**: Jumlah rune Unicode atau panjang koleksi eksak.
- **`gt=N`** / **`gte=N`** / **`lt=N`** / **`lte=N`**: Perbandingan numerik ketat atau inklusif.
- **`email`**: Format alamat email yang valid sesuai RFC 5322.
- **`url`**: URL `http` atau `https` yang valid dengan host tidak kosong.
- **`uuid`**: UUID heksadesimal kanonikal `8-4-4-4-12`.
- **`slug`**: Kata alfanumerik huruf kecil yang dipisahkan tanda hubung tunggal.
- **`alpha`** / **`alphanum`**: Hanya huruf ASCII, atau huruf dan angka ASCII.
- **`numeric`**: String numerik yang valid atau tipe numerik Go.
- **`ip`**: Alamat IPv4 atau IPv6 yang valid.
- **`oneof=a b c`**: Nilai harus cocok dengan salah satu pilihan yang tersedia.
- **`pattern=regex`**: Nilai harus cocok dengan ekspresi reguler yang di-anchor penuh.

---

## 2. Referensi API Utama

- **`validation.Struct(v any) error`**: Memvalidasi struct atau pointer ke struct. Mengembalikan `nil` jika semua aturan lolos, atau `*validation.ValidationError` yang merinci setiap field yang gagal.
- **`validation.Field(value any, tag string) error`**: Memvalidasi satu nilai skalar terhadap string aturan.
- **`validation.Map(data map[string]any, rules map[string]string) error`**: Memvalidasi map dinamis terhadap aturan per field.
- **`validation.RegisterRule(name string, fn rules.Evaluator)`**: Mendaftarkan atau mengganti aturan validasi kustom secara aman untuk penggunaan konkuren.
- **`(*validation.ValidationError).Map() map[string]string`**: Mengembalikan map nama field ke pesan error untuk respons JSON API.

Struct request DTO hasil scaffold (`krew make dto`, `krew make model`, `krew make resource`, `krew make module`) menyertakan metode `Validate() error` yang langsung memanggil `validation.Struct(r)`.

---

## 3. Contoh Penggunaan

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

## 4. Keselarasan Tiga Pilar (3S)

- **Secure (S1)**: Invarian divalidasi langsung di batas terluar sebelum input pengguna yang tidak dipercaya menyentuh query basis data, eksekutor shell, atau penyimpanan berkas.
- **Sustainable (S2)**: Refleksi pustaka standar Go-first; bebas CGO.
- **Scalable (S3)**: Skema validasi terpadu yang dapat digunakan berulang kali pada handler web, DTO, argumen CLI, dan muatan pekerjaan worker.
