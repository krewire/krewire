---
title: "Commerce & Indonesian Payment Gateway"
description: "Integration guide for Midtrans QRIS, Virtual Accounts (BCA, Mandiri, BRI, BNI), and credit cards using commerce."
date: "2026-10-24"
---

# Commerce & Indonesian Payment Gateway (`commerce`)

`commerce` empowers Krewire applications and Krewire Cloud to accept Indonesian local payment methods natively through Midtrans.

## Supported Payment Rails

- **Dynamic QRIS**: Instant QR code generation compatible with GoPay, OVO, DANA, ShopeePay, BCA Mobile, and all national banking apps.
- **Bank Virtual Accounts (VA)**: Real-time automated reconciliation for Bank Central Asia (BCA), Bank Mandiri, Bank Rakyat Indonesia (BRI), Bank Negara Indonesia (BNI), and PermataBank.
- **Credit Cards**: 3D-Secure 2.0 fraud detection and recurring card charging.

## Checkout Example

```go
package main

import (
    "context"
    "fmt"
    "os"

    "example.com/your-app/commerce" // implement or install your payment adapter module
)

func main() {
    provider, err := commerce.NewMidtransProvider(commerce.MidtransConfig{
        ServerKey:    os.Getenv("MIDTRANS_SERVER_KEY"),
        ClientKey:    os.Getenv("MIDTRANS_CLIENT_KEY"),
        IsProduction: false, // true for live transactions
    })
    if err != nil {
        panic(err)
    }

    // Charge the customer via QRIS
    payment, err := provider.CreatePayment(context.Background(), commerce.PaymentRequest{
        OrderID:     "ORDER-2026-9021",
        GrossAmount: 150000, // IDR 150,000
        Currency:    "IDR",
        Method:      commerce.PaymentMethodQRIS,
        Customer:    commerce.CustomerDetail{FirstName: "Alice", Email: "alice@example.id"},
    })
    if err != nil {
        panic(err)
    }

    fmt.Printf("Complete the QRIS payment at: %s\n", payment.PaymentURL)
}
```
