import { useMemo, useState } from 'react';

const formatRupiah = (n) =>
  `Rp ${new Intl.NumberFormat('id-ID').format(Number.isFinite(n) ? n : 0)}`;

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const emptyItem = () => ({
  id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
  nama: '',
  jumlah: '1',
  harga: '',
});

/** Kompres gambar di sisi klien agar ukurannya di bawah 1 MB. */
async function compressImage(file, maxBytes = 950 * 1024) {
  if (!file || file.size <= maxBytes) return file;

  const bitmap = await createImageBitmap(file);
  const maxDim = 1600;
  let { width, height } = bitmap;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.82;
  let blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  while (blob && blob.size > maxBytes && quality > 0.35) {
    quality -= 0.12;
    blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  }

  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
}

export default function NotaPage() {
  const [tanggal, setTanggal] = useState(todayISO);
  const [items, setItems] = useState([emptyItem()]);
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const parsedItems = useMemo(
    () =>
      items.map((it) => {
        const jumlah = parseInt(it.jumlah, 10) || 0;
        const harga = parseInt(it.harga.replace(/\D/g, ''), 10) || 0;
        return { ...it, jumlahNum: jumlah, hargaNum: harga, subtotal: jumlah * harga };
      }),
    [items],
  );

  const totalNota = useMemo(
    () => parsedItems.reduce((sum, it) => sum + it.subtotal, 0),
    [parsedItems],
  );

  const updateItem = (id, field, value) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const addItem = () => setItems((prev) => [...prev, emptyItem()]);

  const removeItem = (id) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((it) => it.id !== id)));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice(null);
    setCompressing(true);
    try {
      const compressed = await compressImage(file);
      if (fotoPreview) URL.revokeObjectURL(fotoPreview);
      setFotoFile(compressed);
      setFotoPreview(URL.createObjectURL(compressed));
    } catch {
      setNotice({ type: 'err', text: 'Gagal memproses foto nota. Coba pilih foto lain.' });
    } finally {
      setCompressing(false);
    }
  };

  const clearFoto = () => {
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoFile(null);
    setFotoPreview('');
  };

  const validate = () => {
    if (!tanggal) return 'Tanggal nota belum diisi.';
    for (let i = 0; i < parsedItems.length; i += 1) {
      const it = parsedItems[i];
      const no = i + 1;
      if (!it.nama.trim()) return `Nama barang ke-${no} belum diisi.`;
      if (it.jumlahNum < 1) return `Jumlah barang ke-${no} minimal 1.`;
      if (it.hargaNum <= 0) return `Harga satuan barang ke-${no} belum diisi.`;
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errMsg = validate();
    if (errMsg) {
      setNotice({ type: 'err', text: errMsg });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      const apiSecret = import.meta.env.VITE_API_SECRET || '';
      const fd = new FormData();
      fd.append('tanggal', tanggal);
      fd.append(
        'items',
        JSON.stringify(
          parsedItems.map((it) => ({
            nama: it.nama.trim(),
            jumlah: it.jumlahNum,
            harga: it.hargaNum,
            subtotal: it.subtotal,
          })),
        ),
      );
      if (fotoFile) fd.append('foto', fotoFile);

      const res = await fetch(`${apiBase}/api/nota`, {
        method: 'POST',
        headers: apiSecret ? { 'x-api-key': apiSecret } : undefined,
        body: fd,
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || body.error || 'Gagal menyimpan nota ke server.');
      }

      setNotice({
        type: 'ok',
        text: `Nota berhasil disimpan${body.idNota ? ` (${body.idNota})` : ''}.`,
      });
      setItems([emptyItem()]);
      clearFoto();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err.message || 'Gagal menyimpan nota. Periksa koneksi internet lalu coba lagi.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[640px] space-y-5 px-4 pb-44 pt-14">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">Catat Nota Baru</h1>
        <p className="text-base text-stone-600">
          Catat banyak barang dalam satu nota, total dihitung otomatis.
        </p>
      </header>

      {notice && (
        <div
          role="alert"
          className={`rounded-2xl border px-4 py-3 text-base font-semibold ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <div>
          <label htmlFor="nota-tanggal" className="mb-1.5 block text-base font-bold text-stone-800">
            Tanggal
          </label>
          <input
            id="nota-tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-base font-bold text-stone-800">Foto Nota</span>
          {!fotoPreview ? (
            <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-base font-semibold text-stone-700 transition hover:border-emerald-500 hover:bg-emerald-50/40">
              <span>{compressing ? 'Memproses foto...' : 'Ambil / Pilih Foto Nota'}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
                disabled={compressing}
              />
            </label>
          ) : (
            <div className="space-y-2">
              <img
                src={fotoPreview}
                alt="Pratinjau foto nota"
                className="max-h-64 w-full rounded-xl border border-stone-200 object-contain bg-stone-50"
              />
              <div className="flex items-center justify-between text-sm text-stone-500">
                <span>
                  Ukuran: {fotoFile ? `${(fotoFile.size / 1024).toFixed(0)} KB` : '-'}
                </span>
                <button
                  type="button"
                  onClick={clearFoto}
                  className="min-h-[48px] px-3 text-base font-semibold text-red-600 hover:underline"
                >
                  Hapus Foto
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-3">
        {parsedItems.map((item, idx) => (
          <div
            key={item.id}
            className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-stone-800">Barang {idx + 1}</span>
              {parsedItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Hapus barang ${idx + 1}`}
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-base font-bold text-red-600 hover:bg-red-50"
                >
                  ✕
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor={`nama-${item.id}`}
                className="mb-1 block text-base font-semibold text-stone-700"
              >
                Nama barang
              </label>
              <input
                id={`nama-${item.id}`}
                type="text"
                placeholder="Contoh: Beras 5 kg"
                value={item.nama}
                onChange={(e) => updateItem(item.id, 'nama', e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-stone-300 px-3.5 text-base text-stone-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`jumlah-${item.id}`}
                  className="mb-1 block text-base font-semibold text-stone-700"
                >
                  Jumlah
                </label>
                <input
                  id={`jumlah-${item.id}`}
                  type="text"
                  inputMode="numeric"
                  value={item.jumlah}
                  onChange={(e) =>
                    updateItem(item.id, 'jumlah', e.target.value.replace(/\D/g, ''))
                  }
                  className="min-h-[48px] w-full rounded-xl border border-stone-300 px-3.5 text-base text-stone-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`harga-${item.id}`}
                  className="mb-1 block text-base font-semibold text-stone-700"
                >
                  Harga satuan (Rp)
                </label>
                <input
                  id={`harga-${item.id}`}
                  type="text"
                  inputMode="numeric"
                  placeholder="65000"
                  value={item.harga}
                  onChange={(e) =>
                    updateItem(item.id, 'harga', e.target.value.replace(/\D/g, ''))
                  }
                  className="min-h-[48px] w-full rounded-xl border border-stone-300 px-3.5 text-base text-stone-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-stone-100 pt-2.5 text-base">
              <span className="font-medium text-stone-600">Subtotal</span>
              <span className="font-bold text-stone-900">{formatRupiah(item.subtotal)}</span>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addItem}
          className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border-2 border-emerald-600 bg-white px-4 text-base font-bold text-emerald-700 transition hover:bg-emerald-50"
        >
          + Tambah Barang
        </button>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-[640px] space-y-2.5">
          <div className="flex items-center justify-between text-lg font-extrabold text-stone-900">
            <span>Total Nota</span>
            <span className="text-emerald-700">{formatRupiah(totalNota)}</span>
          </div>
          <button
            type="submit"
            disabled={busy || compressing}
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? 'MENYIMPAN...' : 'SIMPAN NOTA'}
          </button>
        </div>
      </div>
    </form>
  );
}
