# Pencatatan Nota Barang

Aplikasi web sederhana untuk mencatat barang dari nota belanja. Data tersimpan langsung ke **Google Sheets**, sehingga mudah dilihat, direkap, dan dicadangkan. Tampilan dirancang **mobile-first** agar nyaman dipakai di HP, termasuk oleh pengguna yang kurang terbiasa dengan teknologi.

---

## Tujuan

- Mengganti Google Form yang hanya bisa mencatat satu barang per pengisian.
- Satu nota dapat berisi banyak barang.
- Total dihitung otomatis, tanpa hitung manual.
- Data langsung masuk ke spreadsheet dengan susunan kolom yang sama seperti di web.

---

## Fitur

### 1. Form input nota

Satu nota memiliki data umum dan daftar barang.

**Data umum nota**

| Field | Keterangan |
|---|---|
| Tanggal | Default hari ini, bisa diubah |
| Upload nota | Foto/gambar nota (kamera atau galeri) |

**Daftar barang (bisa lebih dari satu)**

| Field | Keterangan |
|---|---|
| Nama barang | Teks |
| Jumlah barang | Angka bulat, minimal 1 |
| Harga satuan | Angka dalam Rupiah |
| Subtotal | Otomatis: `jumlah × harga satuan` (tidak bisa diedit) |

### 2. Tombol tambah barang (+)

- Tombol **+ Tambah Barang** menambah satu baris barang baru.
- Setiap baris punya tombol **hapus** (minimal tersisa satu baris).
- Subtotal tiap barang dan **Total Nota** terhitung otomatis saat pengguna mengetik.

### 3. Upload nota

- Menerima gambar (JPG, PNG, HEIC/WebP jika didukung browser).
- Di HP, bisa langsung membuka kamera.
- Ada pratinjau gambar sebelum disimpan.
- Gambar dikompres di sisi klien sebelum diunggah (target di bawah 1 MB) agar hemat kuota dan penyimpanan.
- Gambar disimpan di Google Drive, dan **link-nya dicatat di spreadsheet**.

### 4. Simpan ke spreadsheet

- Tombol **Simpan** mengirim seluruh isi nota sekaligus.
- Setiap barang menjadi **satu baris** di sheet, dengan ID Nota yang sama untuk satu nota.
- Setelah berhasil, tampil pesan sukses dan form dikosongkan.
- Jika gagal (misalnya internet putus), data di form **tidak dihapus** dan pengguna bisa mencoba lagi.

---

## Tampilan (Mobile-First)

Tampilan dibuat untuk layar HP terlebih dahulu, lalu menyesuaikan ke tablet dan desktop.

- Satu kolom, tiap barang ditampilkan sebagai kartu.
- Huruf besar (minimal 16 px) dan tombol besar (tinggi minimal 48 px) agar mudah disentuh.
- Input angka memakai `inputmode="numeric"` agar keyboard angka muncul otomatis.
- Format Rupiah otomatis (contoh: `Rp 15.000`).
- Bar **Total Nota** menempel di bagian bawah layar dan selalu terlihat.
- Tombol **Simpan** besar, di bawah bar total.
- Label jelas, bahasa sederhana, dan pesan error yang mudah dipahami (contoh: "Jumlah barang belum diisi").
- Kontras warna cukup tinggi dan mendukung mode gelap.
- Pada desktop, tampilan dibatasi lebar maksimal sekitar 640 px dan diletakkan di tengah.

### Sketsa tampilan

```
┌──────────────────────────┐
│  Catat Nota Baru         │
│                          │
│  Tanggal                 │
│  [ 15 Des 2026       ]   │
│                          │
│  Foto Nota               │
│  [ 📷 Ambil / Pilih ]    │
│                          │
│  ┌ Barang 1 ───────── ✕┐ │
│  │ Nama barang         │ │
│  │ [ Beras 5 kg      ] │ │
│  │ Jumlah   Harga      │ │
│  │ [ 2 ]    [ 65.000 ] │ │
│  │ Subtotal: Rp130.000 │ │
│  └─────────────────────┘ │
│                          │
│  [ + Tambah Barang ]     │
│                          │
├──────────────────────────┤
│ Total Nota  Rp 130.000   │
│ [      SIMPAN NOTA     ] │
└──────────────────────────┘
```

---

## Struktur Spreadsheet

Nama sheet: **`Nota`** (baris 1 adalah header).

| Kolom | Header | Isi |
|---|---|---|
| A | Waktu Input | Timestamp saat disimpan (otomatis) |
| B | Tanggal Nota | Tanggal dari form |
| C | ID Nota | Dibuat otomatis, contoh `NOTA-20261215-001`. Sama untuk semua barang dalam satu nota |
| D | Nama Barang | Dari form |
| E | Jumlah | Dari form |
| F | Harga Satuan | Dari form |
| G | Subtotal | `Jumlah × Harga Satuan` |
| H | Total Nota | Diisi **hanya di baris pertama** tiap nota, agar tidak terhitung ganda saat dijumlahkan |
| I | Link Nota | Link gambar nota di Google Drive |

### Contoh isi

| Waktu Input | Tanggal Nota | ID Nota | Nama Barang | Jumlah | Harga Satuan | Subtotal | Total Nota | Link Nota |
|---|---|---|---|---|---|---|---|---|
| 2026-12-15 10:02 | 2026-12-15 | NOTA-20261215-001 | Beras 5 kg | 2 | 65000 | 130000 | 155000 | https://drive.google.com/... |
| 2026-12-15 10:02 | 2026-12-15 | NOTA-20261215-001 | Gula 1 kg | 1 | 25000 | 25000 | | https://drive.google.com/... |

> **Catatan:** Kolom angka disimpan sebagai angka murni (tanpa "Rp" dan titik) agar bisa dihitung di spreadsheet. Format Rupiah cukup diatur lewat format sel.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | Next.js (React) + Tailwind CSS |
| Backend | Express.js |
| Penyimpanan data | Google Sheets (Google Sheets API v4) |
| Penyimpanan gambar | Google Drive (Google Drive API v3) |
| Paket utama | `googleapis`, `multer`, `cors`, `dotenv` |

> Jika ingin lebih sederhana, backend Express bisa digabung ke Next.js memakai Route Handlers (`app/api/...`) sehingga hanya ada satu proyek dan satu deploy.

---

## Alur Kerja

```
Pengguna isi form di HP
        │
        ▼
Next.js (hitung subtotal & total di browser)
        │  POST /api/nota  (multipart: data + gambar)
        ▼
Express
  1. Validasi data
  2. Unggah gambar ke Google Drive → dapat link
  3. Buat ID Nota
  4. Tambahkan baris ke Google Sheets
        │
        ▼
Respon sukses → form dikosongkan
```

Perhitungan **diulang di server** (bukan hanya dipercaya dari browser) sebelum ditulis ke sheet, supaya angka di spreadsheet selalu benar.

---

## API

### `POST /api/nota`

Content-Type: `multipart/form-data`

| Field | Tipe | Keterangan |
|---|---|---|
| `tanggal` | string `YYYY-MM-DD` | Wajib |
| `items` | JSON string | Wajib, minimal 1 item |
| `foto` | file gambar | Opsional/wajib sesuai kebutuhan, maksimal 5 MB |

Contoh `items`:

```json
[
  { "nama": "Beras 5 kg", "jumlah": 2, "harga": 65000 },
  { "nama": "Gula 1 kg",  "jumlah": 1, "harga": 25000 }
]
```

Respon sukses:

```json
{ "ok": true, "idNota": "NOTA-20261215-001", "total": 155000 }
```

Respon gagal:

```json
{ "ok": false, "message": "Jumlah barang harus lebih dari 0" }
```

### Validasi

- Nama barang tidak boleh kosong.
- Jumlah: bilangan bulat, minimal 1.
- Harga satuan: angka, minimal 0.
- Tanggal valid.
- Tipe dan ukuran file dibatasi (hanya gambar, maksimal 5 MB).

---

## Persiapan Google (sekali saja)

### A. Google Sheets

1. Buka [Google Cloud Console](https://console.cloud.google.com/), buat proyek baru.
2. Aktifkan **Google Sheets API** dan **Google Drive API**.
3. Buat **Service Account**, lalu unduh kunci **JSON**.
4. Buat Google Sheet baru, beri nama sheet `Nota`, isi header sesuai tabel di atas.
5. Klik **Share** pada Sheet, lalu tambahkan email service account sebagai **Editor**.
6. Salin **Spreadsheet ID** dari URL (`.../spreadsheets/d/<ID>/edit`).

### B. Google Drive (untuk foto nota)

Service account tidak punya kuota penyimpanan sendiri di Drive pribadi, sehingga unggahan file bisa gagal. Pilih salah satu:

- **Disarankan:** pakai **OAuth2 dengan akun Google Anda** (refresh token disimpan di server), lalu unggah ke folder Drive milik Anda.
- Alternatif: simpan gambar di layanan lain (misalnya Cloudinary, ada paket gratis) lalu catat link-nya di Sheet.

Buat folder khusus di Drive (misalnya `Foto Nota`) dan salin **Folder ID** dari URL-nya.

---

## Konfigurasi (`.env`)

**Backend (Express)**

```env
PORT=4000
FRONTEND_URL=http://localhost:3000

# Google Sheets (service account)
GOOGLE_CREDENTIALS={"type":"service_account", ...}   # isi JSON kunci, dalam satu baris
SHEET_ID=isi_spreadsheet_id
SHEET_NAME=Nota

# Google Drive (OAuth2 akun pribadi)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REFRESH_TOKEN=...
DRIVE_FOLDER_ID=isi_folder_id

# Keamanan sederhana
API_SECRET=isi_kunci_rahasia_panjang
```

**Frontend (Next.js)**

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

> **Jangan pernah** meng-commit file `.env` atau kunci JSON ke Git. Tambahkan ke `.gitignore`.

---

## Struktur Proyek (usulan)

```
nota-app/
├── frontend/                 # Next.js
│   ├── app/
│   │   ├── page.tsx          # Halaman form nota
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ItemCard.tsx      # Satu kartu barang
│   │   ├── TotalBar.tsx      # Bar total di bawah
│   │   └── UploadNota.tsx    # Upload + kompres + pratinjau
│   └── lib/
│       ├── format.ts         # Format Rupiah
│       └── api.ts            # Panggilan ke backend
├── backend/                  # Express
│   ├── src/
│   │   ├── index.js
│   │   ├── routes/nota.js
│   │   └── services/
│   │       ├── sheets.js     # Tulis ke Google Sheets
│   │       └── drive.js      # Unggah ke Google Drive
│   └── package.json
├── .gitignore
└── README.md
```

---

## Menjalankan di Komputer Sendiri

```bash
# Backend
cd backend
npm install
npm run dev        # http://localhost:4000

# Frontend (terminal lain)
cd frontend
npm install
npm run dev        # http://localhost:3000
```

---

## Keamanan

- Kunci Google hanya ada di server, tidak pernah dikirim ke browser.
- API dilindungi `API_SECRET` atau login sederhana, supaya orang lain tidak bisa mengirim data sembarangan.
- Batasi CORS hanya ke alamat frontend Anda.
- Batasi jumlah permintaan (rate limit) pada endpoint penyimpanan.
- Bagikan Google Sheet hanya ke orang yang memang perlu.

---

## Catatan Batasan

- Google Sheets cocok untuk pencatatan skala kecil sampai menengah. Jika data mencapai puluhan ribu baris dan sering dibaca, tampilan bisa melambat.
- Google Sheets API punya batas jumlah permintaan per menit. Karena satu nota dikirim dalam satu panggilan, penggunaan normal tetap aman. Cek kuota terbaru di dokumentasi Google.
- Hosting gratis untuk Express umumnya "tertidur" saat lama tidak dipakai, sehingga permintaan pertama bisa lambat.
- Lakukan cadangan rutin dengan mengunduh Sheet ke Excel/CSV.

---

## Rencana Pengembangan (opsional)

- [ ] Dropdown nama barang dari daftar yang pernah diinput
- [ ] Halaman riwayat nota
- [ ] Edit dan hapus nota
- [ ] Rekap per hari atau per bulan
- [ ] Mode offline dan sinkron otomatis saat internet kembali
- [ ] Login pengguna
- [ ] Ekspor laporan ke PDF

---

## Lisensi

Bebas dipakai untuk keperluan pribadi dan usaha sendiri.