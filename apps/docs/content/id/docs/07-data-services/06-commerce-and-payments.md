---
title: "Commerce & Gateway Pembayaran Indonesia"
description: "Panduan integrasi untuk Midtrans QRIS, Virtual Account (BCA, Mandiri, BRI, BNI), dan kartu kredit menggunakan commerce."
date: "2026-10-24"
---

# Commerce & Gateway Pembayaran Indonesia (`commerce`)

`commerce` memberdayakan aplikasi Krewire dan Krewire Cloud untuk menerima metode pembayaran lokal Indonesia secara bawaan melalui Midtrans.

## Jalur Pembayaran yang Didukung

- **Dynamic QRIS**: Pembuatan kode QR instan yang kompatibel dengan GoPay, OVO, DANA, ShopeePay, BCA Mobile, serta seluruh aplikasi perbankan nasional.
- **Bank Virtual Account (VA)**: Rekonsiliasi otomatis real-time untuk Bank Central Asia (BCA), Bank Mandiri, Bank Rakyat Indonesia (BRI), Bank Negara Indonesia (BNI), dan PermataBank.
- **Kartu Kredit**: Deteksi fraud berbasis 3D-Secure 2.0 dan penagihan kartu berulang (recurring billing).

## Contoh Checkout

```go
package main

import (
    "context"
    "fmt"
    "os"

    "example.com/your-app/commerce" // implementasikan atau pasang modul adaptor pembayaran Anda
)

func main() {
    provider, err := commerce.NewMidtransProvider(commerce.MidtransConfig{
        ServerKey:    os.Getenv("MIDTRANS_SERVER_KEY"),
        ClientKey:    os.Getenv("MIDTRANS_CLIENT_KEY"),
        IsProduction: false, // true untuk transaksi live
    })
    if err != nil {
        panic(err)
    }

    // Menagih pelanggan via QRIS
    payment, err := provider.CreatePayment(context.Background(), commerce.PaymentRequest{
        OrderID:     "ORDER-2026-9021",
        GrossAmount: 150000, // IDR 150.000
        Currency:    "IDR",
        Method:      commerce.PaymentMethodQRIS,
        Customer:    commerce.CustomerDetail{FirstName: "Alice", Email: "alice@example.id"},
    })
    if err != nil {
        panic(err)
    }

    fmt.Printf("Selesaikan pembayaran QRIS di: %s\n", payment.PaymentURL)
}
```
