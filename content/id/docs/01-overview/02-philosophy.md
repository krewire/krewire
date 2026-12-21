---
title: "Filosofi Inti"
description: "Filosofi dasar, tiga pilar, dan tujuh prinsip rekayasa yang mendasari desain Krewire serta ekosistem SDLC digitalnya."
date: "2026-12-02"
---

# Filosofi Inti

Krewire dipandu oleh sebuah keyakinan fundamental — dirumuskan sebagai [misinya](/overview/why-krewire): **membuatnya mendekati gratis — baik dalam biaya finansial, beban operasional, maupun beban kognitif — bagi siapa pun untuk membangun, memiliki, dan mengoperasikan produk digital yang aman, berkelanjutan, dan berskala besar.**

Perangkat lunak seharusnya mengubah pembangun menjadi produsen yang berdaulat, bukan penyewa abadi di atas platform kepemilikan tertutup (proprietary). Krewire dihadirkan sebagai **Pustaka Modular**: paket Go independen dengan satu tujuan yang Anda padukan di balik satu CLI terpadu (`krew`) dan konvensi zero-configuration (dengan konvensi *zero-configuration* tersedia khusus untuk override opsional).

---

## 1. Tiga Pilar

Setiap keputusan arsitektur, paket pustaka, dan kapabilitas dalam ekosistem Krewire harus memenuhi tiga pilar tanpa kompromi:

| Pilar | Prinsip | Penerapan Nyata di Krewire |
| :--- | :--- | :--- |
| **Secure** | Keamanan adalah standar bawaan, bukan fitur berbayar tambahan. | Mengutamakan pustaka standar Go, grafik dependensi menurun (downward-only), penjaga traversal `SafePath`, primitif HTTP aman secara default, kepatuhan OWASP/CWE, runtime terisolasi, dan rahasia via `${env:NAME}` tanpa disimpan di kode. |
| **Sustainable** | Perangkat lunak yang masih dapat dibaca, dijalankan, dan dibiayai pengembang puluhan tahun kemudian. | Binary statis tunggal `CGO_ENABLED=0` dengan template dan aset tersemat, bebas lock-in runtime, baterai opsional tanpa beban saat tak terpakai, dan fondasi open-core berlisensi MIT permanen. |
| **Scalable** | Pertumbuhan bertahap dan aditif, bukan perombakan arsitektur total. | Kontrak provider yang dapat dibalikkan (`hub/*`), tipe workload terstandarisasi, kopling lateral nol antar-peer, dan alur progresif yang memungkinkan aplikasi tumbuh dari VPS $5 hingga hyperscale tanpa penulisan ulang logika bisnis. |

---

## 2. Tujuh Prinsip Rekayasa Mendasar

Tiga pilar di atas adalah hasil akhir (outcomes); tujuh prinsip berikut adalah cara rekayasa teknis untuk mencapainya:

### 1. Kepemilikan Penuh adalah Kedaulatan (Ownership is Power)

Perangkat lunak yang Anda sewa pada akhirnya akan mendikte Anda. Ketika platform pihak ketiga mengendalikan alur build, runtime, atau target deployment, mereka dapat menentukan margin harga, biaya, dan aturannya.

Krewire merancang alat yang hasilnya dimiliki sepenuhnya oleh pembuatnya:

- **Deployment Binary Tunggal:** Aplikasi dikompilasi menjadi kode mesin mandiri yang terhubung secara statis dan bebas CGO (`CGO_ENABLED=0`).
- **Aset Tersemat:** Template, migrasi database, dan aset web berada di dalam binary via paket `embed` Go.
- **Data Berdaulat Sendiri:** Database, penyimpanan objek, dan penyedia cache dipisahkan di balik antarmuka `krewire/*` dan adapter `hub/*`, terbebas dari vendor lock-in.
- **Nol Dependensi Runtime:** Tidak memerlukan interpreter bahasa asing, runtime container berat, atau cloud engine tertutup.

### 2. Biaya adalah Keputusan Desain (Cost is a Design Decision)

Biaya mendekati nol dirancang secara sadar, bukan dari potongan diskon sementara. Setiap dependensi yang tidak perlu, lapisan indireksi rumit, dan trik pemrograman yang berlebihan akan membebankan bunga selamanya — berupa tagihan hosting, beban pemeliharaan, audit keamanan, dan waktu onboarding.

Krewire menolak tumpukan teknologi yang secara diam-diam membebani pengembang dengan biaya operasional tinggi:

- **Pustaka Standar Pertama (Stdlib First):** Modul fondasi `krewire/*` dibangun di atas pustaka standar Go (`net/http`, `html/template`, `log/slog`, `context`, `flag`), dan driver basis data serta frontend berada di `hub/*`. Pengecualian saat ini: `krewire/web` memakai pustaka pihak ketiga untuk gambar dan minifikasi (`chai2010/webp`, `disintegration/imaging`, `tdewolff/minify`, `golang.org/x/net`).
- **Kemasan Modular:** Setiap repositori adalah monorepo multi-modul murni tanpa `go.mod` di root. Proyek hanya mengimpor apa yang digunakan.
- **Komputasi Efisien:** Binary tunggal yang kecil dirancang untuk pemakaian memori yang hemat dan start yang cepat sehingga workload kecil muat di VPS murah. Angka 10–30 MB adalah target desain, bukan benchmark yang dipublikasikan (klaim `C-MEMORY` di register klaim dokumentasi).
- **Open Core Permanen:** Lapisan inti (Layer 0 hingga Layer 3) tetap berlisensi MIT selamanya. Tidak ada lisensi berbayar yang menjadi prasyarat wajib untuk membangun, men-deploy, atau mengoperasikan sistem lengkap.

### 3. Satu Jalur yang Jelas Melampaui Banyak Pilihan (One Path Beats Many Choices)

Fragmentasi membebani paling berat mereka yang memiliki sumber daya terbatas — tim pemula, pelajar, dan pengembang independen. Pilihan yang tak terbatas menciptakan kelelahan dalam mengambil keputusan (decision fatigue).

Berkomitmen pada satu toolchain yang koheren mengubah eksplorasi yang terpecah menjadi penguasaan yang terakumulasi:

- **Zero-Configuration Pertama:** `krew` menyimpulkan identitas proyek, bentuk workload, mount hybrid `/docs`, pohon i18n `content/<locale>/docs`, dan output `.krewire/build` secara otomatis dari konvensi direktori. konvensi *zero-configuration* sepenuhnya opsional.
- **Satu CLI:** `krew` menangani pembuatan proyek, pengembangan lokal, pengujian, gerbang mutu, kompilasi, alur agen AI, dan deployment di seluruh tipe workload.
- **Satu Bahasa:** Go mentenagai seluruh tumpukan — dari layanan backend, komponen `.kiw`, kompilasi KrewireCSS/KrewireTS, dan antrean worker hingga runtime WebAssembly client-side.
- **Model Mental Universal:** Delapan jenis workload berbagi semantik direktori dan fase siklus hidup yang identik.

### 4. Cukup Sederhana untuk Diajarkan, Cukup Kokoh untuk Dipercaya

Keamanan, keberlanjutan, dan keandalan adalah hasil dari disiplin arsitektural, bukan fitur yang ditambahkan belakangan. Keamanan berasal dari permukaan serangan yang minimal dan pengaturan bawaan yang waras; keberlanjutan lahir dari komponen yang teruji; skalabilitas tercipta dari kejujuran rekayasa tanpa abstraksi spekulatif.

- **Eksplisit Melampaui Magis:** Tidak ada trik reflection tersembunyi, metaprogramming yang sulit dibaca, atau state global implisit.
- **Arsitektur yang Terbaca:** Setiap unit dan paket menerapkan tanggung jawab tunggal (SRP) dan batas kohesi yang terang.
- **Kemudahan Audit:** Basis kode yang dibangun bersama Krewire dapat dibaca, dipahami, dan diaudit oleh insinyur junior maupun peninjau keamanan pihak ketiga tanpa perlu pelatihan platform tertutup.

### 5. Belajar Sambil Merilis, Merilis Sambil Belajar (Learn by Shipping, Ship by Learning)

Kemampuan rekayasa yang sesungguhnya dibentuk di atas sistem produksi nyata, bukan lewat latihan sintetis semata. Pembelajar harus membangun perangkat lunak yang benar-benar dijalankan oleh bisnis nyata, dan bisnis selayaknya mengoperasikan perangkat lunak yang dapat dibedah dan dipahami oleh pembelajar.

- **Scaffolding Kelas Produksi:** Perintah `krew new` langsung menyediakan fondasi arsitektur nyata dengan penanganan error terstruktur, health check, dan logging sejak menit pertama.
- **Dokumentasi sebagai Produk Kelas Utama (Docs-as-Code):** Panduan komprehensif berversi, dokumen keputusan arsitektur (ADR), dan contoh yang dapat dieksekusi hidup berdampingan dengan kode sumber.
- **SDLC Berbasis Komunitas:** Membangun ekosistem pengembang inklusif tempat kolaborasi terbuka menjembatani dunia pendidikan dan industri nyata.

### 6. Keterbukaan adalah Cara Bekerja, Bukan Sekadar Lisensi

Kepercayaan dibangun di ruang terbuka. Krewire berkomitmen pada transparansi penuh di seluruh basis kode, peta jalan (roadmap), dan standar rekayasanya.

- **Evolusi Transparan:** Setiap keputusan, kompromi arsitektural, dan pilihan desain dicatat secara publik dalam catatan yang terkontrol versinya.
- **Jenjang Open-Core yang Jujur:** Tangga lisensi (`free` → `pro` → `team` → `enterprise`) bersifat aditif secara ketat. Platform enterprise (`auth`, `cloud`, `dash`) menambahkan tata kelola multi-tenant dan otomasi kepatuhan, sementara modul open-core tidak pernah dipotong fiturnya.
- **Standar yang Sama:** Seluruh pengujian, linter, dan gerbang kesesuaian (`gofmt`, `go vet`, `go test`, `CGO_ENABLED=0 go build`) berjalan identik di laptop pengembang lokal maupun pada pipeline CI/CD terpusat.

### 7. Pustaka Modular Melampaui Framework Monolitik

Framework memaksakan konvensi kaku, jebakan siklus hidup, dan hierarki kelas yang mengikat ke dalam aplikasi Anda. Saat kebutuhan bisnis berkembang, tim sering kali terjebak dalam perombakan kode besar-besaran.

Krewire mendekati arsitektur melalui pustaka modular yang dapat dikomposisikan:

- **Kendali Kontrol Tetap di Tangan Anda:** Anda merangkai paket-paket Krewire ke dalam `main.go` aplikasi Anda sendiri, bukan mewarisi wadah runtime beropini kaku.
- **Evolusi Progresif:** Mulai dari situs dokumentasi statis atau landing page (`site`/`book`), tambahkan rute server dan model database (`app`), ekstrak komputasi berat ke worker latar belakang (`worker`), dan pecah menjadi microservices otonom (`service`) hanya ketika skala organisasi membutuhkannya.
- **Nol Biaya Penulisan Ulang:** Seluruh komponen, logika domain, dan konvensi dapat digunakan kembali secara utuh di setiap tahapan ekspansi sistem.

---

## 3. Pemetaan Prinsip ke Tiga Pilar

Ketujuh prinsip di atas secara langsung menopang dan memperkuat tiga pilar utama:

| Prinsip Dasar | Secure | Sustainable | Scalable |
| :--- | :---: | :---: | :---: |
| **1. Kepemilikan Penuh adalah Kedaulatan** | ✓ | ✓ | |
| **2. Biaya adalah Keputusan Desain** | | ✓ | ✓ |
| **3. Satu Jalur yang Jelas Melampaui Banyak Pilihan** | ✓ | ✓ | |
| **4. Cukup Sederhana untuk Diajarkan, Cukup Kokoh untuk Dipercaya** | ✓ | ✓ | |
| **5. Belajar Sambil Merilis, Merilis Sambil Belajar** | | ✓ | |
| **6. Keterbukaan adalah Cara Bekerja** | | ✓ | |
| **7. Pustaka Modular Melampaui Framework Monolitik** | | ✓ | ✓ |

- **Security** berakar pada kepemilikan penuh atas stack (Anda mengendalikan siklus patch), satu jalur terpadu (permukaan dependensi jauh lebih kecil), dan komponen yang teruji.
- **Sustainability** dijaga melalui biaya infrastruktur mendekati nol, umur panjang open-source, kode yang mudah dipelajari, dan lisensi MIT permanen.
- **Scalability** dihadirkan melalui modul yang dapat dikomposisikan dan alur progresif, memungkinkan tim berkembang dari server hobi hingga distribusi global tanpa menulis ulang kode.

---

## 4. Langkah Selanjutnya

Setelah memahami landasan filosofi Krewire, lanjutkan penjelajahan arsitektur:

- Lanjutkan ke [**1.3 Workload Krewire →**](/overview/krewire-workloads) untuk menelaah 8 model eksekusi resmi.
- Tinjau kembali [**1.1 Mengapa Krewire? ←**](/overview/why-krewire) untuk melihat bagaimana Krewire menuntaskan fragmentasi toolchain.
- Atau langsung menuju [**2. Memulai (Getting Started) →**](/getting-started).
