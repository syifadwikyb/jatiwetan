import { google } from "googleapis";

let sheetsClient = null;

function getSheets() {
    if (sheetsClient) return sheetsClient;

    const auth = new google.auth.JWT({
        email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        // di .env tanda \n tertulis sebagai teks, ubah jadi baris baru sungguhan
        key: (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });

    sheetsClient = google.sheets({ version: "v4", auth });
    return sheetsClient;
}

const namaSheet = () => process.env.GOOGLE_SHEET_NAME || "Nota";

// Boleh diisi ID saja atau link lengkap spreadsheet
const spreadsheetId = () => {
    const raw = (process.env.GOOGLE_SPREADSHEET_ID || "").trim();
    const match = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : raw;
};

// Waktu sekarang dalam WIB, format "2026-12-15 10:02:00"
function waktuSekarangWIB() {
    return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" });
}

// Mencegah teks yang diawali = + - @ dianggap rumus oleh Google Sheets
function aman(teks) {
    return /^[=+\-@]/.test(teks) ? `'${teks}` : teks;
}

// Membuat ID Nota berurutan per tanggal, contoh: NOTA-20261215-001
export async function buatIdNota(tanggal) {
    const prefix = `NOTA-${tanggal.replaceAll("-", "")}-`;

    const res = await getSheets().spreadsheets.values.get({
        spreadsheetId: spreadsheetId(),
        range: `'${namaSheet()}'!C:C`, // kolom C = ID Nota
    });

    const semuaId = (res.data.values || []).flat();
    let terbesar = 0;
    for (const id of semuaId) {
        if (typeof id === "string" && id.startsWith(prefix)) {
            const nomor = parseInt(id.slice(prefix.length), 10);
            if (nomor > terbesar) terbesar = nomor;
        }
    }
    return prefix + String(terbesar + 1).padStart(3, "0");
}

// ---------- Merge sel (khusus tampilan) ----------
let cachedSheetId = null;

// Mengambil sheetId (angka) dari nama sheet, dibutuhkan untuk merge
async function ambilSheetId() {
    if (cachedSheetId !== null) return cachedSheetId;

    const res = await getSheets().spreadsheets.get({
        spreadsheetId: spreadsheetId(),
        fields: "sheets.properties(sheetId,title)",
    });
    const sheet = res.data.sheets.find((s) => s.properties.title === namaSheet());
    if (!sheet) throw new Error(`Sheet "${namaSheet()}" tidak ditemukan`);

    cachedSheetId = sheet.properties.sheetId;
    return cachedSheetId;
}

// Kolom yang digabung per nota: A, B, C, H, I (nomor mulai dari 0)
const KOLOM_GABUNG = [0, 1, 2, 7, 8];

async function rapikanTampilan(updatedRange, jumlahBarang) {
    // updatedRange contohnya "Nota!A12:I14"
    const m = updatedRange.match(/!([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
    if (!m) return;

    const awal = parseInt(m[2], 10) - 1; // nomor baris mulai dari 0
    const akhir = parseInt(m[4], 10); // batas akhir (tidak termasuk)
    const sheetId = await ambilSheetId();

    const rentang = (c1, c2) => ({
        sheetId,
        startRowIndex: awal,
        endRowIndex: akhir,
        startColumnIndex: c1,
        endColumnIndex: c2,
    });

    const requests = [];

    // Gabungkan sel hanya jika barangnya lebih dari satu
    if (jumlahBarang > 1) {
        for (const c of KOLOM_GABUNG) {
            requests.push({
                mergeCells: { range: rentang(c, c + 1), mergeType: "MERGE_ALL" },
            });
        }
    }

    // Isi sel rata tengah secara vertikal
    requests.push({
        repeatCell: {
            range: rentang(0, 9),
            cell: { userEnteredFormat: { verticalAlignment: "MIDDLE" } },
            fields: "userEnteredFormat.verticalAlignment",
        },
    });

    // Garis pemisah di bawah setiap nota
    requests.push({
        updateBorders: {
            range: rentang(0, 9),
            bottom: {
                style: "SOLID",
                width: 1,
                color: { red: 0.6, green: 0.6, blue: 0.6 },
            },
        },
    });

    await getSheets().spreadsheets.batchUpdate({
        spreadsheetId: spreadsheetId(),
        requestBody: { requests },
    });
}

// ---------- Menambahkan nota ----------
// Satu baris per barang
export async function tambahNota({ tanggal, idNota, items, total, linkNota }) {
    const waktuInput = waktuSekarangWIB();

    const baris = items.map((item, i) => [
        waktuInput,
        tanggal,
        idNota,
        aman(item.nama),
        item.jumlah,
        item.harga,
        item.jumlah * item.harga,
        i === 0 ? total : "",
        i === 0 ? linkNota || "" : "",
    ]);

    const res = await getSheets().spreadsheets.values.append({
        spreadsheetId: spreadsheetId(),
        range: `'${namaSheet()}'!A:I`,
        valueInputOption: "USER_ENTERED",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: baris },
    });

    // Merge hanya urusan tampilan. Kalau gagal, data tetap sudah tersimpan.
    try {
        await rapikanTampilan(res.data.updates.updatedRange, items.length);
    } catch (err) {
        console.error("Gagal merapikan tampilan sheet:", err.message);
    }
}


// ---------- Pemasukan & Riwayat (Edit / Hapus 7 hari terakhir) ----------
const sheetPemasukan = () => process.env.GOOGLE_SHEET_PEMASUKAN || "pemasukan";
const sheetUntuk = (jenis) => (jenis === "pemasukan" ? sheetPemasukan() : namaSheet());

async function ambilSheetIdByName(title) {
    const res = await getSheets().spreadsheets.get({
        spreadsheetId: spreadsheetId(),
        fields: "sheets.properties(sheetId,title)",
    });
    const sheet = res.data.sheets.find((s) => s.properties.title === title);
    if (!sheet) throw new Error(`Sheet "${title}" tidak ditemukan`);
    return sheet.properties.sheetId;
}

export async function buatIdPemasukan(tanggal) {
    const prefix = `MASUK-${tanggal.replaceAll("-", "")}-`;
    const res = await getSheets().spreadsheets.values.get({
        spreadsheetId: spreadsheetId(),
        range: `'${sheetPemasukan()}'!C:C`,
    });

    const semuaId = (res.data.values || []).flat();
    let terbesar = 0;
    for (const id of semuaId) {
        if (typeof id === "string" && id.startsWith(prefix)) {
            const nomor = parseInt(id.slice(prefix.length), 10);
            if (nomor > terbesar) terbesar = nomor;
        }
    }
    return prefix + String(terbesar + 1).padStart(3, "0");
}

export async function tambahPemasukan({ tanggal, idNota, keterangan, jumlah, linkNota }) {
    const waktuInput = waktuSekarangWIB();
    const baris = [[waktuInput, tanggal, idNota, aman(keterangan), jumlah, linkNota || ""]];

    await getSheets().spreadsheets.values.append({
        spreadsheetId: spreadsheetId(),
        range: `'${sheetPemasukan()}'!A:F`,
        valueInputOption: "USER_ENTERED",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: baris },
    });
}

function parseTanggalFlex(str) {
    const s = String(str || "").trim();
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slash) {
        const a = Number(slash[1]);
        const b = Number(slash[2]);
        const y = Number(slash[3]);
        // Jika angka kedua > 12, berarti format MM/DD/YYYY
        const [month, day] = b > 12 ? [a, b] : [b, a];
        return Date.UTC(y, month - 1, day);
    }
    return null;
}

function dalamBatasHari(tanggalStr, waktuInputStr, hari = 7) {
    const tgl = parseTanggalFlex(waktuInputStr) ?? parseTanggalFlex(tanggalStr);
    if (tgl === null) return false;
    const now = new Date();
    const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const selisihHari = (todayUTC - tgl) / (1000 * 60 * 60 * 24);
    return selisihHari >= -1 && selisihHari <= hari;
}

export async function ambilRiwayat(jenis = "pengeluaran", hari = 7) {
    const targetSheet = sheetUntuk(jenis);
    const range = jenis === "pemasukan" ? `'${targetSheet}'!A:F` : `'${targetSheet}'!A:I`;
    const res = await getSheets().spreadsheets.values.get({
        spreadsheetId: spreadsheetId(),
        range,
    });

    const rows = res.data.values || [];
    if (rows.length === 0) return [];

    const map = new Map();
    for (let i = 0; i < rows.length; i += 1) {
        const r = rows[i];
        const waktuInput = r[0] || "";
        const tanggal = r[1] || "";
        const idNota = r[2] || "";
        if (!idNota || idNota === "ID" || idNota === "ID Nota") continue;

        if (jenis === "pemasukan") {
            if (!dalamBatasHari(tanggal, waktuInput, hari)) continue;
            map.set(idNota, {
                idNota,
                jenis: "pemasukan",
                waktuInput,
                tanggal,
                keterangan: r[3] || "",
                jumlah: Number(String(r[4] || "0").replace(/\D/g, "")) || 0,
                linkNota: r[5] || "",
            });
        } else {
            if (!map.has(idNota)) {
                if (!dalamBatasHari(tanggal, waktuInput, hari)) continue;
                map.set(idNota, {
                    idNota,
                    jenis: "pengeluaran",
                    waktuInput,
                    tanggal,
                    items: [],
                    total: 0,
                    linkNota: r[8] || "",
                });
            }
            const entry = map.get(idNota);
            const nama = r[3] || "";
            const jumlah = Number(String(r[4] || "0").replace(/\D/g, "")) || 0;
            const harga = Number(String(r[5] || "0").replace(/\D/g, "")) || 0;
            if (nama) {
                entry.items.push({ nama, jumlah, harga });
                entry.total += jumlah * harga;
            }
        }
    }

    return Array.from(map.values()).reverse();
}

export async function hapusById(jenis, idNota) {
    const targetSheet = sheetUntuk(jenis);
    const res = await getSheets().spreadsheets.values.get({
        spreadsheetId: spreadsheetId(),
        range: `'${targetSheet}'!C:C`,
    });

    const colC = res.data.values || [];
    const indices = [];
    for (let i = 0; i < colC.length; i += 1) {
        if (colC[i]?.[0] === idNota) indices.push(i);
    }
    if (indices.length === 0) return false;

    const sheetId = await ambilSheetIdByName(targetSheet);
    // Hapus dari baris paling bawah ke atas agar indeks tidak bergeser
    const requests = indices
        .sort((a, b) => b - a)
        .map((rowIdx) => ({
            deleteDimension: {
                range: {
                    sheetId,
                    dimension: "ROWS",
                    startIndex: rowIdx,
                    endIndex: rowIdx + 1,
                },
            },
        }));

    await getSheets().spreadsheets.batchUpdate({
        spreadsheetId: spreadsheetId(),
        requestBody: { requests },
    });
    return true;
}

export async function updateNota({ idNota, tanggal, items, total, linkNota }) {
    const dihapus = await hapusById("pengeluaran", idNota);
    if (!dihapus) return false;
    await tambahNota({ tanggal, idNota, items, total, linkNota });
    return true;
}

export async function updatePemasukan({ idNota, tanggal, keterangan, jumlah, linkNota }) {
    const dihapus = await hapusById("pemasukan", idNota);
    if (!dihapus) return false;
    await tambahPemasukan({ tanggal, idNota, keterangan, jumlah, linkNota });
    return true;
}
