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