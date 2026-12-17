import { Router } from "express";
import multer from "multer";
import { uploadNota } from "../services/cloudinary.js";
import {
    ambilRiwayat,
    buatIdNota,
    buatIdPemasukan,
    hapusById,
    tambahNota,
    tambahPemasukan,
    updateNota,
    updatePemasukan,
} from "../services/sheets.js";

const router = Router();

// ---------- Upload foto (disimpan sementara di memori) ----------
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // maksimal 5 MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) return cb(null, true);
        cb(new Error("File harus berupa gambar"));
    },
});

function uploadFoto(req, res, next) {
    upload.single("foto")(req, res, (err) => {
        if (!err) return next();
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Ukuran foto maksimal 5 MB"
                : err.message || "Gagal membaca foto";
        return res.status(400).json({ ok: false, message });
    });
}

// ---------- Validasi ----------
class ValidasiError extends Error { }

function validasiNota(body) {
    const tanggal = String(body.tanggal || "");
    const tanggalValid =
        /^\d{4}-\d{2}-\d{2}$/.test(tanggal) &&
        new Date(`${tanggal}T00:00:00Z`).toISOString().slice(0, 10) === tanggal;
    if (!tanggalValid) throw new ValidasiError("Tanggal tidak valid");

    let items = body.items;
    if (typeof items === "string") {
        try {
            items = JSON.parse(items);
        } catch {
            throw new ValidasiError("Format daftar barang tidak valid");
        }
    }
    if (!Array.isArray(items) || items.length === 0) {
        throw new ValidasiError("Minimal harus ada satu barang");
    }
    if (items.length > 100) {
        throw new ValidasiError("Maksimal 100 barang per nota");
    }

    const bersih = items.map((item, i) => {
        const no = i + 1;
        const nama = String(item?.nama ?? "").trim();
        const jumlah = Number(item?.jumlah);
        const harga = Number(item?.harga);

        if (!nama) throw new ValidasiError(`Nama barang ke-${no} belum diisi`);
        if (nama.length > 100) throw new ValidasiError(`Nama barang ke-${no} terlalu panjang`);
        if (!Number.isInteger(jumlah) || jumlah < 1) {
            throw new ValidasiError(`Jumlah barang ke-${no} harus bilangan bulat minimal 1`);
        }
        if (!Number.isInteger(harga) || harga < 0) {
            throw new ValidasiError(`Harga barang ke-${no} harus bilangan bulat, tidak boleh negatif`);
        }
        if (jumlah > 1_000_000 || harga > 1_000_000_000) {
            throw new ValidasiError(`Angka pada barang ke-${no} terlalu besar`);
        }
        return { nama, jumlah, harga };
    });

    return { tanggal, items: bersih };
}

function validasiPemasukan(body) {
    const tanggal = String(body.tanggal || "");
    const tanggalValid =
        /^\d{4}-\d{2}-\d{2}$/.test(tanggal) &&
        new Date(`${tanggal}T00:00:00Z`).toISOString().slice(0, 10) === tanggal;
    if (!tanggalValid) throw new ValidasiError("Tanggal tidak valid");

    const keterangan = String(body.keterangan ?? "").trim();
    if (!keterangan) throw new ValidasiError("Keterangan pemasukan belum diisi");
    if (keterangan.length > 150) throw new ValidasiError("Keterangan terlalu panjang");

    const jumlah = Number(body.jumlah);
    if (!Number.isInteger(jumlah) || jumlah <= 0) {
        throw new ValidasiError("Jumlah pemasukan harus bilangan bulat lebih dari 0");
    }
    if (jumlah > 1_000_000_000) throw new ValidasiError("Jumlah pemasukan terlalu besar");

    return { tanggal, keterangan, jumlah };
}

// ---------- GET /api/nota (riwayat 7 hari terakhir) ----------
router.get("/", async (req, res) => {
    try {
        const jenis = req.query.jenis === "pemasukan" ? "pemasukan" : "pengeluaran";
        const data = await ambilRiwayat(jenis, 7);
        return res.json({ ok: true, data });
    } catch (err) {
        console.error("Gagal mengambil riwayat:", err);
        return res
            .status(500)
            .json({ ok: false, message: "Gagal mengambil riwayat dari server." });
    }
});

// ---------- POST /api/nota ----------
router.post("/", uploadFoto, async (req, res) => {
    try {
        const jenis = req.body.jenis === "pemasukan" ? "pemasukan" : "pengeluaran";

        if (jenis === "pemasukan") {
            const { tanggal, keterangan, jumlah } = validasiPemasukan(req.body);
            const idNota = await buatIdPemasukan(tanggal);
            const linkNota = req.file ? await uploadNota(req.file.buffer, idNota) : "";
            await tambahPemasukan({ tanggal, idNota, keterangan, jumlah, linkNota });
            return res.json({ ok: true, idNota, total: jumlah, linkNota });
        }

        const { tanggal, items } = validasiNota(req.body);

        // Total dihitung ulang di server (tidak percaya angka dari browser)
        const total = items.reduce((sum, it) => sum + it.jumlah * it.harga, 0);

        const idNota = await buatIdNota(tanggal);

        // Upload foto dulu. Jika gagal, data belum masuk ke Sheet sehingga bisa dicoba lagi.
        const linkNota = req.file ? await uploadNota(req.file.buffer, idNota) : "";

        await tambahNota({ tanggal, idNota, items, total, linkNota });

        return res.json({ ok: true, idNota, total, linkNota });
    } catch (err) {
        if (err instanceof ValidasiError) {
            return res.status(400).json({ ok: false, message: err.message });
        }
        console.error("Gagal menyimpan nota:", err);
        return res
            .status(500)
            .json({ ok: false, message: "Terjadi kesalahan di server. Silakan coba lagi." });
    }
});

// ---------- PUT /api/nota/:idNota ----------
router.put("/:idNota", uploadFoto, async (req, res) => {
    try {
        const { idNota } = req.params;
        const jenis = req.body.jenis === "pemasukan" ? "pemasukan" : "pengeluaran";
        const linkLama = String(req.body.linkNotaLama || "");

        if (jenis === "pemasukan") {
            const { tanggal, keterangan, jumlah } = validasiPemasukan(req.body);
            const linkNota = req.file ? await uploadNota(req.file.buffer, idNota) : linkLama;
            const ok = await updatePemasukan({ idNota, tanggal, keterangan, jumlah, linkNota });
            if (!ok) return res.status(404).json({ ok: false, message: "Data tidak ditemukan" });
            return res.json({ ok: true, idNota, total: jumlah, linkNota });
        }

        const { tanggal, items } = validasiNota(req.body);
        const total = items.reduce((sum, it) => sum + it.jumlah * it.harga, 0);
        const linkNota = req.file ? await uploadNota(req.file.buffer, idNota) : linkLama;
        const ok = await updateNota({ idNota, tanggal, items, total, linkNota });
        if (!ok) return res.status(404).json({ ok: false, message: "Nota tidak ditemukan" });

        return res.json({ ok: true, idNota, total, linkNota });
    } catch (err) {
        if (err instanceof ValidasiError) {
            return res.status(400).json({ ok: false, message: err.message });
        }
        console.error("Gagal mengubah data:", err);
        return res
            .status(500)
            .json({ ok: false, message: "Terjadi kesalahan di server. Silakan coba lagi." });
    }
});

// ---------- DELETE /api/nota/:idNota ----------
router.delete("/:idNota", async (req, res) => {
    try {
        const { idNota } = req.params;
        const jenis = req.query.jenis === "pemasukan" ? "pemasukan" : "pengeluaran";
        const ok = await hapusById(jenis, idNota);
        if (!ok) return res.status(404).json({ ok: false, message: "Data tidak ditemukan" });
        return res.json({ ok: true, idNota });
    } catch (err) {
        console.error("Gagal menghapus data:", err);
        return res
            .status(500)
            .json({ ok: false, message: "Gagal menghapus data di server." });
    }
});

export default router;