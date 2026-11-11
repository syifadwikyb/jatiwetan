# Surat RT

Aplikasi web (React + Tailwind CSS, JavaScript) untuk membuat surat undangan RT.
Tanpa database: nomor surat terakhir disimpan di `localStorage` browser.

## Menjalankan

```bash
npm install
npm run dev
```

Buka alamat yang tampil (bisa juga dari HP lewat Wi-Fi yang sama, karena dev server memakai `--host`).

## Mengubah data RT dan isi surat

Edit `src/config.js`: nama perumahan, blok, RT/RW, desa/kecamatan/kabupaten, nama ketua & sekretaris, jam, tempat, perihal, seluruh teks paragraf, catatan (NB), dan format nomor surat.

## Layout kertas

- **A4 penuh**: A4 portrait, 1 surat.
- **A4 dibagi 2**: A4 landscape, 2 surat yang sama berdampingan (masing-masing seukuran A5), potong di garis putus-putus tengah.

## Catatan

- Kolom Acara: satu baris = satu poin. Jika lebih dari satu baris, tampil sebagai daftar bertanda "-".
- Nomor surat tersimpan per browser/perangkat. Ganti HP atau hapus data browser = mulai dari 001 lagi (bisa diisi manual).
- Bulan & tahun di nomor surat diambil dari tanggal hari ini (tanggal pembuatan surat), bukan tanggal acara.
- Tailwind sengaja memakai v3 karena html2canvas (pembuat PDF) belum mendukung warna `oklch` milik Tailwind v4.

## Struktur

```
src/
  config.js                  data RT, teks surat, format nomor
  pages/UndanganPage.jsx     form + preview + unduh
  components/                InvitationLetter, Paper, ScaledPreview, LayoutPicker, Field, Icons
  lib/                       format tanggal/nomor, localStorage, ekspor PDF
```
