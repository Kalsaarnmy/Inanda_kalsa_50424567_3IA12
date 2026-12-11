
# SplitMate

**Bahasa Indonesia** | [Read in English](README.en.md)

> Bagi tagihan secara adil dan transparan, berdasarkan pesanan setiap orang.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-18.18+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)

SplitMate adalah aplikasi web pembagi tagihan. Aplikasi ini **hanya menghitung dan menampilkan** pembagian, tanpa memproses atau memverifikasi pembayaran.

## Fitur

- CRUD bill, peserta, dan item
- Item bisa ditanggung satu orang atau dibagi rata
- Pajak, service charge, dan diskon (persen atau nominal) dibagi proporsional
- Pembulatan largest remainder, total peserta selalu sama dengan grand total
- Riwayat bill dengan pencarian judul dan filter tanggal
- Salin, bagikan, dan unduh ringkasan sebagai PDF

## Memulai

### Prasyarat

- Node.js 18.18 atau lebih baru
- PostgreSQL yang sedang berjalan

### Instalasi

```bash
git clone https://github.com/<username>/splitmate.git
cd splitmate
npm install
```

Buat file `.env` di root proyek:

```env
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/splitmate"
```

Siapkan database, lalu jalankan aplikasi:

```bash
npx prisma migrate dev --name init
npm run dev
```

| Layanan | Alamat |
| --- | --- |
| Aplikasi web | http://localhost:5173 |
| REST API | http://localhost:3001 |

## Cara Pakai

1. Isi judul dan tanggal bill.
2. Tambahkan peserta.
3. Masukkan item, harga, dan jumlah, lalu pilih siapa yang menikmatinya.
4. Isi pajak, service, atau diskon jika ada.
5. Klik **Hitung split**, lalu **Simpan bill**.

## Contoh Perhitungan

| Peserta | Item sendiri | Item bersama | Pajak 10% | Service 5% | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 40.000 | 15.000 | 5.500 | 2.750 | **63.250** |
| B | 50.000 | 15.000 | 6.500 | 3.250 | **74.750** |

Grand total: **Rp138.000**. Persentase dihitung dari subtotal.

## API

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/bills?q=&from=&to=` | Daftar dan cari bill |
| `GET` | `/api/bills/:id` | Detail bill |
| `POST` | `/api/bills` | Buat bill |
| `PUT` | `/api/bills/:id` | Ubah bill, peserta, dan item |
| `DELETE` | `/api/bills/:id` | Hapus bill |
| `POST` | `/api/calculate` | Hitung pembagian |

## Struktur Proyek

```text
splitmate/
├── prisma/
│   └── schema.prisma    # Model database
├── server/
│   ├── index.js         # REST API
│   ├── calc.js          # Logika pembagian
│   └── calc.test.js     # Unit tests
├── src/
│   ├── App.jsx          # Antarmuka utama
│   ├── main.jsx
│   └── style.css
├── index.html
├── vite.config.js
└── package.json
```

## Pengujian

```bash
npm test
```

## Roadmap

- [ ] Register dan login (JWT + bcrypt)
- [ ] Kepemilikan bill per pengguna
- [ ] Deployment

> **Catatan:** autentikasi belum tersedia, sehingga semua bill dapat diakses siapa pun. Jangan gunakan data sensitif pada deployment publik.

## Author

**Inanda Kalsa**
=======
# Inanda_kalsa_50424567_3IA12
Web app pembagi tagihan berbasis item dengan perhitungan pajak, service, dan diskon proporsional. Dibangun dengan React, Express, PostgreSQL, dan Prisma.

