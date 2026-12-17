import { useCallback, useEffect, useMemo, useState } from 'react';

const formatRupiah = (n) =>
  `Rp ${new Intl.NumberFormat('id-ID').format(Number.isFinite(n) ? n : 0)}`;

export default function RiwayatPage() {
  const [jenis, setJenis] = useState('pengeluaran');
  const [riwayat, setRiwayat] = useState([]);
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState(null);

  const apiBase = import.meta.env.VITE_API_URL || '';
  const apiSecret = import.meta.env.VITE_API_SECRET || '';
  const authHeaders = useMemo(
    () => (apiSecret ? { 'x-api-key': apiSecret } : undefined),
    [apiSecret],
  );

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const fetchRiwayat = useCallback(
    async (targetJenis) => {
      setLoading(true);
      setRiwayat([]);
      try {
        const res = await fetch(`${apiBase}/api/nota?jenis=${targetJenis}`, {
          headers: authHeaders,
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(body.data)) {
          setRiwayat(body.data);
        } else {
          setNotice({ type: 'err', text: body.message || 'Gagal memuat riwayat dari server.' });
        }
      } catch {
        setNotice({ type: 'err', text: 'Gagal memuat riwayat dari server.' });
      } finally {
        setLoading(false);
      }
    },
    [apiBase, authHeaders],
  );

  useEffect(() => {
    fetchRiwayat(jenis);
  }, [jenis, fetchRiwayat]);

  const handleEdit = (entry) => {
    sessionStorage.setItem('edit_nota_draft', JSON.stringify(entry));
    window.history.pushState({}, '', '/nota');
    window.dispatchEvent(new PopStateEvent('popstate'));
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
    <div className="mx-auto w-full max-w-[640px] space-y-5 px-4 pb-16 pt-14">
      <header className="space-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Riwayat (7 Hari Terakhir)
          </h1>
          <p className="text-base text-stone-600">
            Edit atau hapus data 7 hari terakhir. Data lama tetap aman di Google Sheets.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-stone-200/70 p-1">
          <button
            type="button"
            onClick={() => setJenis('pengeluaran')}
            className={`min-h-[48px] rounded-xl text-base font-bold transition ${
              jenis === 'pengeluaran'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setJenis('pemasukan')}
            className={`min-h-[48px] rounded-xl text-base font-bold transition ${
              jenis === 'pemasukan'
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
          className={`rounded-2xl border px-4 py-3 text-base font-semibold ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => fetchRiwayat(jenis)}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          Muat ulang
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-stone-500">Memuat riwayat...</p>
      ) : riwayat.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 text-sm text-stone-500">
          Belum ada data dalam 7 hari terakhir.
        </div>
      ) : (
        <div className="space-y-3">
          {riwayat.map((entry) => (
            <div
              key={entry.idNota}
              className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-stone-900">{entry.idNota}</div>
                  <div className="text-xs text-stone-500">{entry.tanggal}</div>
                </div>
                <div className="text-base font-extrabold text-emerald-700">
                  {formatRupiah(entry.jenis === 'pemasukan' ? entry.jumlah : entry.total)}
                </div>
              </div>

              {entry.jenis === 'pemasukan' ? (
                <p className="text-sm text-stone-700">{entry.keterangan}</p>
              ) : (
                <ul className="space-y-0.5 text-sm text-stone-700">
                  {(entry.items || []).map((it, idx) => (
                    <li key={idx}>
                      • {it.nama} ({it.jumlah} × {formatRupiah(it.harga)})
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-2">
                <button
                  type="button"
                  onClick={() => handleEdit(entry)}
                  className="min-h-[40px] rounded-xl border border-stone-300 px-3.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete({
                      idNota: entry.idNota,
                      label:
                        entry.jenis === 'pemasukan'
                          ? entry.keterangan
                          : `${entry.idNota} (${formatRupiah(entry.total)})`,
                    })
                  }
                  className="min-h-[40px] rounded-xl border border-red-200 bg-red-50 px-3.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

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
