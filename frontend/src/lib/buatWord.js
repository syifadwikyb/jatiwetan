import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { saveAs } from 'file-saver';
import { RT_CONFIG as C } from '../config';
import { MUSHOLA_CONFIG as M } from '../mushollaConfig';
import { formatHari, formatTanggalPanjang } from './format';
import { susunLembar } from './susunLembar';

const BLANK = '……………………………';
const isi = (text) => (text || '').trim() || BLANK;

const TEMPLATE = { desa: 'template-undangan.docx', musholla: 'template-musholla.docx' };

/** Mengisi template Word (folder public) dengan data formulir. Hasilnya berupa Blob. */
export async function isiTemplate(data, layout = 'full', jenis = 'desa') {
    const res = await fetch(`${import.meta.env.BASE_URL}${TEMPLATE[jenis]}`);
    const isiFile = await res.arrayBuffer();
    // File .docx selalu diawali "PK". Jika tidak ada, server Vite mengirim halaman HTML.
    if (!res.ok || new Uint8Array(isiFile)[0] !== 0x50) {
        throw new Error(`public/${TEMPLATE[jenis]} tidak ditemukan`);
    }

    const doc = new Docxtemplater(new PizZip(isiFile), {
        paragraphLoop: true,
        linebreaks: true,
    });

    const acara = (data.acara || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const fill = (text) => (text || '').replaceAll('{rt}', C.rt);

    const isiDesa = {
        perumahan: C.perumahan,
        kopBaris2: [C.blok, `RT ${C.rt}`, `RW ${C.rw}`].filter(Boolean).join(' '),
        nomorSurat: isi(data.nomorSurat),
        sapaan: C.sapaan,
        salamPembuka: C.salamPembuka,
        kalimat: (data.kalimat || '').trim(),
        hariTanggal: data.tanggalAcara
            ? `${formatHari(data.tanggalAcara)}, ${formatTanggalPanjang(data.tanggalAcara)}`
            : BLANK,
        jam: isi(data.jam),
        tempat: isi(data.tempat),
        acara: acara.length > 1 ? acara.map((a) => `- ${a}`).join('\n') : acara[0] || BLANK,
        imbauan: fill(C.imbauan),
        penutup: fill(C.penutup),
        salamPenutup: C.salamPenutup,
        rt: C.rt,
        rw: C.rw,
        ketuaRT: C.ketuaRT,
        sekretaris: C.sekretaris,
        catatan: C.catatan || '',
    };

    // Musholla: isian acara sama, tetapi kop, kalimat, dan pengurusnya berbeda
    const isiMusholla = {
        ...isiDesa,
        namaMusholla: M.namaMusholla,
        alamat: M.alamat,
        sapaan: M.sapaan,
        salamPembuka: M.salamPembuka,
        imbauan: M.imbauan,
        penutup: M.penutup,
        salamPenutup: M.salamPenutup,
        jabatanKetua: M.jabatanKetua,
        ketuaRT: M.ketua,
        sekretaris: M.sekretaris,
        catatan: M.catatan,
    };

    doc.render(jenis === 'musholla' ? isiMusholla : isiDesa);

    const zip = susunLembar(doc.getZip(), layout);
    // Entri folder di dalam ZIP kadang membuat Word menolak membuka file
    Object.keys(zip.files).filter((n) => n.endsWith('/')).forEach((n) => delete zip.files[n]);

    return zip.generate({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
}

export async function buatWord(data, filename = 'Undangan.docx', layout = 'full', jenis = 'desa') {
    saveAs(await isiTemplate(data, layout, jenis), filename);
}