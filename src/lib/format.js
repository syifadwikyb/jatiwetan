const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const pad = (n, digits = 3) => String(n).padStart(digits, '0');

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
}

// "2026-11-09" -> Date lokal (hindari bug zona waktu dari new Date("yyyy-mm-dd"))
export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatTanggalPanjang(date) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatHari(date) {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
}

export function buildNomorSurat(format, { no, digits, rt, rw, date }) {
  return format
    .replace('{no}', pad(no, digits))
    .replace('{rt}', rt)
    .replace('{rw}', rw)
    .replace('{bulan}', ROMAN[date.getMonth()])
    .replace('{tahun}', String(date.getFullYear()));
}

export function slugify(text, max = 30) {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, max) || 'surat'
  );
}
