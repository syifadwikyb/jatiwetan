import crypto from "crypto";

// Memeriksa header "x-api-key" sama dengan API_SECRET di .env
export function cekApiKey(req, res, next) {
    const secret = process.env.API_SECRET;
    if (!secret) {
        console.error("API_SECRET belum diatur di .env");
        return res.status(500).json({ ok: false, message: "Server belum dikonfigurasi" });
    }

    const dikirim = String(req.get("x-api-key") || "");
    const a = Buffer.from(dikirim);
    const b = Buffer.from(secret);

    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ ok: false, message: "Tidak diizinkan" });
    }
    next();
}