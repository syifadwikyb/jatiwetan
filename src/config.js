// Data tetap RT. Ubah sekali di sini, otomatis dipakai di semua surat.
// Teks yang memakai {rt} akan diganti otomatis dengan nomor RT.
export const RT_CONFIG = {
  // Kop surat
  perumahan: 'DESA JATI WETAN',
  // blok: 'BLOK "A"', // kosongkan ('') jika tidak ada blok
  rt: '07',
  rw: '02',
  desa: 'Jati Wetan',
  kecamatan: 'Jati',
  kabupaten: 'Kudus',
  kotaSurat: 'Kudus', // "Kota, 9 November 2026" di kanan atas

  // Penanda tangan
  ketuaRT: 'Nama Ketua RT',
  sekretaris: 'Nama Sekretaris',

  // Nilai awal kolom Jam & Tempat di form (tetap bisa diubah saat membuat surat)
  jamAwal: `Ba'da Maghrib s/d selesai`,
  tempatAwal: '', // contoh: 'Lapangan Badminton Blok A'
  sapaan: 'Bpk-bpk. Warga', // jadi "Bpk-bpk. Warga RT 05"

  salamPembuka: 'Assalamualaikum Wr.Wb.',
  salamPenutup: 'Wassalamualaikum Wr.Wb.',
  paragraf1:
    'Alhamdulillah puji syukur kami panjatkan kehadirat Allah SWT, atas rahmat dan nikmat yang telah dilimpahkan kepada kita semua. Shalawat dan salam semoga tercurah kepada Nabi Besar Muhammad SAW serta keluarga dan sahabatnya yang telah berjuang di jalan Allah SWT sampai kepada kita semua sebagai umatnya.',
  // Nilai awal kolom "Kalimat undangan" di form (bisa diubah per surat)
  paragraf2:
    'Dalam rangka meningkatkan tali silaturahim dan tali persaudaraan antar warga serta pentingnya informasi tentang perkembangan lingkungan, kami selaku pengurus RT {rt} mengundang bapak-bapak untuk hadir pada :',
  imbauan:
    'Mengingat pentingnya acara tersebut, kami selaku pengurus RT {rt} sangat mengharapkan kehadiran bapak-bapak tepat pada waktunya.',
  penutup:
    'Demikian surat undangan ini kami sampaikan, atas perhatian dan kehadirannya kami ucapkan terima kasih.',

  // Format nomor surat. Token: {no} {rt} {rw} {bulan} (romawi) {tahun}
  formatNomor: '{no}/VII-2/{bulan}/{tahun}', // contoh hasil: 001/VII-2/XI/2026
  digitNomor: 3, // 12 -> 012
};
