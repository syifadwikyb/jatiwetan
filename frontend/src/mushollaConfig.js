// Data surat untuk musholla. Ganti sesuai data musholla Anda.
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const MUSHOLA_CONFIG = {
    namaMusholla: 'MUSHOLLA DARUT TAQWA',
    alamat: 'JATI WETAN RT 07 RW 02, JATI, KUDUS',
    sapaan: 'Bapak-Ibu-Saudara .....',
    salamPembuka: 'Assalamu’alaikum Warahmatullahi Wabarakaatuh.',
    kalimat: 'Dengan hormat, kami mengharap kehadiran Bapak/Ibu/Saudara pada:',
    imbauan: 'Mengingat pentingnya acara tersebut, kami mengharapkan Bapak/Ibu/Saudara dapat hadir tepat waktu.',
    penutup: 'Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.',
    salamPenutup: 'Wassalamu’alaikum Warahmatullahi Wabarakaatuh.',
    jabatanKetua: 'Ketua',
    ketua: '[Nama Ketua]',
    sekretaris: '[Nama Sekretaris]',
    catatan: '',
    jamAwal: 'Ba’da Isya s/d selesai',
    tempatAwal: 'Musholla',
    // Contoh hasil: 001/MSL/XII/2026
    nomorSurat: (no, date) =>
        `${String(no).padStart(3, '0')}/MSL/${ROMAWI[date.getMonth()]}/${date.getFullYear()}`,
};