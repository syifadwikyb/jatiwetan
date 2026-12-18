// Data surat untuk musholla. Ganti sesuai data musholla Anda.
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const MUSHOLA_CONFIG = {
    namaMusholla: 'MUSHOLLA DARUT TAQWA',
    alamat: 'JATI WETAN RT 07 RW 02, JATI, KUDUS',
    sapaan: 'Bapak-Ibu-Saudara .....',
    salamPembuka: 'Assalamu’alaikum Warahmatullahi Wabarakaatuh.',
    kalimat: 'Dengan hormat, kami mengharap kehadiran Bapak/Ibu/Saudara pada:',
    imbauan: 'Mengingat pentingnya acara tersebut, kami selaku pengurus musholla sangat mengharapkan Bapak/Ibu/Saudara dapat hadir tepat pada waktunya.',
    penutup: 'Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.',
    salamPenutup: 'Wassalamu’alaikum Warahmatullahi Wabarakaatuh.',
    jabatanKetua: 'Ketua',
    ketua: 'Nur Kholis',
    sekretaris: 'Kuswanto',
    catatan: '',
    jamAwal: 'Ba’da Isya s/d selesai',
    tempatAwal: 'Musholla Darut Taqwa',
    nomorSurat: (no, date) =>
        `${String(no).padStart(3, '0')}/MSL/${ROMAWI[date.getMonth()]}/${date.getFullYear()}`,
};