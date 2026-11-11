// Tanpa database: nomor terakhir disimpan di localStorage browser/perangkat ini.
const KEY = 'rt-surat:nomor-terakhir';

export function getLastNomor() {
  try {
    const v = parseInt(localStorage.getItem(KEY), 10);
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

export function saveLastNomor(n) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    /* mode privat / storage penuh: abaikan, nomor tetap bisa diisi manual */
  }
}
