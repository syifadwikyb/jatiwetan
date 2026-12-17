import { useCallback, useEffect, useMemo, useState } from 'react';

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
  const [jenis, setJenis] = useState('pengeluaran'); // 'pengeluaran' | 'pemasukan'
  const [tanggal, setTanggal] = useState(todayISO);

  // State Pengeluaran
  const [items, setItems] = useState([emptyItem()]);

  // State Pemasukan
  const [keterangan, setKeterangan] = useState('');
  const [jumlahMasuk, setJumlahMasuk] = useState('');

  // Foto
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState('');
  const [linkNotaLama, setLinkNotaLama] = useState('');
  const [compressing, setCompressing] = useState(false);

  // Edit & Riwayat
  const [editingId, setEditingId] = useState(null);
  const [riwayat, setRiwayat] = useState([]);
  const [loadingRiwayat, setLoadingRiwayat] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { idNota, label }
  const [deleting, setDeleting] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const apiBase = import.meta.env.VITE_API_URL || '';
  const apiSecret = import.meta.env.VITE_API_SECRET || '';
  const authHeaders = useMemo(
    () => (apiSecret ? { 'x-api-key': apiSecret } : undefined),
    [apiSecret],
  );

  // Hilangkan notifikasi otomatis setelah 4 detik
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const fetchRiwayat = useCallback(
    async (targetJenis) => {
      setLoadingRiwayat(true);
      try {
        const res = await fetch(`${apiBase}/api/nota?jenis=${targetJenis}`, {
          headers: authHeaders,
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(body.data)) {
          setRiwayat(body.data);
        }
      } catch {
        // Abaikan jika offline
      } finally {
        setLoadingRiwayat(false);
      }
    },
    [apiBase, authHeaders],
  );

  // Muat draft edit jika datang dari halaman Riwayat
  useEffect(() => {
    const raw = sessionStorage.getItem('edit_nota_draft');
    if (!raw) return;
    sessionStorage.removeItem('edit_nota_draft');
    try {
      const entry = JSON.parse(raw);
      setJenis(entry.jenis === 'pemasukan' ? 'pemasukan' : 'pengeluaran');
      setEditingId(entry.idNota || null);
      setTanggal(entry.tanggal || todayISO());
      setLinkNotaLama(entry.linkNota || '');
      if (entry.jenis === 'pemasukan') {
        setKeterangan(entry.keterangan || '');
        setJumlahMasuk(String(entry.jumlah || ''));
      } else if (Array.isArray(entry.items) && entry.items.length > 0) {
        setItems(
          entry.items.map((it) => ({
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
            nama: it.nama,
            jumlah: String(it.jumlah),
            harga: String(it.harga),
          })),
        );
      }
    } catch {
      // Abaikan jika draft rusak
    }
  }, []);

  const parsedItems = useMemo(
    () =>
      items.map((it) => {
        const jumlah = parseInt(it.jumlah, 10) || 0;
        const harga = parseInt(it.harga.replace(/\D/g, ''), 10) || 0;
        return { ...it, jumlahNum: jumlah, hargaNum: harga, subtotal: jumlah * harga };
      }),
    [items],
  );

  const totalPengeluaran = useMemo(
    () => parsedItems.reduce((sum, it) => sum + it.subtotal, 0),
    [parsedItems],
  );

  const totalPemasukan = useMemo(
    () => parseInt(jumlahMasuk.replace(/\D/g, ''), 10) || 0,
    [jumlahMasuk],
  );

  const totalTampil = jenis === 'pemasukan' ? totalPemasukan : totalPengeluaran;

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
      setNotice({ type: 'err', text: 'Gagal memproses foto. Coba pilih foto lain.' });
    } finally {
      setCompressing(false);
    }
  };

  const clearFoto = () => {
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoFile(null);
    setFotoPreview('');
    setLinkNotaLama('');
  };

  const resetForm = () => {
    setTanggal(todayISO());
    setItems([emptyItem()]);
    setKeterangan('');
    setJumlahMasuk('');
    setEditingId(null);
    clearFoto();
  };

  const switchJenis = (nextJenis) => {
    if (nextJenis === jenis) return;
    resetForm();
    setNotice(null);
    setJenis(nextJenis);
  };

  const validate = () => {
    if (!tanggal) return 'Tanggal belum diisi.';
    if (jenis === 'pemasukan') {
      if (!keterangan.trim()) return 'Keterangan pemasukan belum diisi.';
      if (totalPemasukan <= 0) return 'Jumlah pemasukan harus lebih dari 0.';
      return null;
    }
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
      const fd = new FormData();
      fd.append('jenis', jenis);
      fd.append('tanggal', tanggal);
      if (linkNotaLama) fd.append('linkNotaLama', linkNotaLama);

      if (jenis === 'pemasukan') {
        fd.append('keterangan', keterangan.trim());
        fd.append('jumlah', String(totalPemasukan));
      } else {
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
      }
      if (fotoFile) fd.append('foto', fotoFile);

      const url = editingId ? `${apiBase}/api/nota/${editingId}` : `${apiBase}/api/nota`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders,
        body: fd,
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || body.error || 'Gagal menyimpan data ke server.');
      }

      setNotice({
        type: 'ok',
        text: editingId
          ? `Perubahan berhasil disimpan (${body.idNota}).`
          : `Data berhasil disimpan${body.idNota ? ` (${body.idNota})` : ''}.`,
      });
      resetForm();
      fetchRiwayat(jenis);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err.message || 'Gagal menyimpan data. Periksa koneksi internet lalu coba lagi.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = (entry) => {
    setNotice(null);
    setEditingId(entry.idNota);
    setTanggal(entry.tanggal || todayISO());
    setLinkNotaLama(entry.linkNota || '');
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoFile(null);
    setFotoPreview('');

    if (entry.jenis === 'pemasukan') {
      setKeterangan(entry.keterangan || '');
      setJumlahMasuk(String(entry.jumlah || ''));
    } else {
      setItems(
        (entry.items || []).length > 0
          ? entry.items.map((it) => ({
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
            nama: it.nama,
            jumlah: String(it.jumlah),
            harga: String(it.harga),
          }))
          : [emptyItem()],
      );
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `${apiBase}/api/nota/${confirmDelete.idNota}?jenis=${jenis}`,
        { method: 'DELETE', headers: authHeaders },
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || 'Gagal menghapus data.');
      }
      if (editingId === confirmDelete.idNota) resetForm();
      setNotice({ type: 'ok', text: `Data ${confirmDelete.idNota} berhasil dihapus.` });
      setConfirmDelete(null);
      fetchRiwayat(jenis);
    } catch (err) {
      setNotice({ type: 'err', text: err.message || 'Gagal menghapus data.' });
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[640px] space-y-6 px-4 pb-44 pt-14">
      <header className="space-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Pemasukan & Pengeluaran
          </h1>
          <p className="text-base text-stone-600">
            Catat pengeluaran nota barang atau uang masuk langsung ke Google Sheets.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-stone-200/70 p-1">
          <button
            type="button"
            onClick={() => switchJenis('pengeluaran')}
            className={`min-h-[48px] rounded-xl text-base font-bold transition ${jenis === 'pengeluaran'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
              }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => switchJenis('pemasukan')}
            className={`min-h-[48px] rounded-xl text-base font-bold transition ${jenis === 'pemasukan'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
              }`}
          >
            Pemasukan
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="alert"
          className={`rounded-2xl border px-4 py-3 text-base font-semibold ${notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
            }`}
        >
          {notice.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {editingId && (
          <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
            <span>Sedang mengedit: {editingId}</span>
            <button
              type="button"
              onClick={resetForm}
              className="text-amber-800 underline hover:text-amber-950"
            >
              Batal Edit
            </button>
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
            <span className="mb-1.5 block text-base font-bold text-stone-800">
              {jenis === 'pemasukan' ? 'Foto Bukti (Opsional)' : 'Foto Nota'}
            </span>
            {!fotoPreview ? (
              <div className="space-y-2">
                {linkNotaLama && (
                  <p className="text-sm text-stone-600">
                    Foto lama tersimpan. Pilih foto baru jika ingin mengganti.
                  </p>
                )}
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-base font-semibold text-stone-700 transition hover:border-emerald-500 hover:bg-emerald-50/40">
                  <span>{compressing ? 'Memproses foto...' : 'Ambil / Pilih Foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={compressing}
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-2">
                <img
                  src={fotoPreview}
                  alt="Pratinjau foto"
                  className="max-h-64 w-full rounded-xl border border-stone-200 bg-stone-50 object-contain"
                />
                <div className="flex items-center justify-between text-sm text-stone-500">
                  <span>Ukuran: {fotoFile ? `${(fotoFile.size / 1024).toFixed(0)} KB` : '-'}</span>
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

        {jenis === 'pemasukan' ? (
          <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
            <div>
              <label
                htmlFor="ket-masuk"
                className="mb-1.5 block text-base font-semibold text-stone-700"
              >
                Keterangan / Sumber Dana
              </label>
              <input
                id="ket-masuk"
                type="text"
                placeholder="Contoh: Iuran warga bulan Desember"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-stone-300 px-3.5 text-base text-stone-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="jml-masuk"
                className="mb-1.5 block text-base font-semibold text-stone-700"
              >
                Jumlah Uang Masuk (Rp)
              </label>
              <input
                id="jml-masuk"
                type="text"
                inputMode="numeric"
                placeholder="150000"
                value={jumlahMasuk}
                onChange={(e) => setJumlahMasuk(e.target.value.replace(/\D/g, ''))}
                className="min-h-[48px] w-full rounded-xl border border-stone-300 px-3.5 text-base text-stone-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </section>
        ) : (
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
        )}

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto max-w-[640px] space-y-2.5">
            <div className="flex items-center justify-between text-lg font-extrabold text-stone-900">
              <span>{jenis === 'pemasukan' ? 'Total Pemasukan' : 'Total Nota'}</span>
              <span className="text-emerald-700">{formatRupiah(totalTampil)}</span>
            </div>
            <button
              type="submit"
              disabled={busy || compressing}
              className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {busy ? 'MENYIMPAN...' : editingId ? 'SIMPAN PERUBAHAN' : 'SIMPAN'}
            </button>
          </div>
        </div>
      </form>

      {/* Modal konfirmasi hapus */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
        >
          <div className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-extrabold text-stone-900">Konfirmasi Hapus</h3>
            <p className="text-sm text-stone-600">
              Yakin ingin menghapus <strong>{confirmDelete.label}</strong>? Data di Google Sheets
              juga akan ikut terhapus.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[44px] rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
