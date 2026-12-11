// Menyusun satu surat (dari template) menjadi 2 atau 4 surat dalam satu lembar.
// Satuan ukuran Word: twip (1440 twip = 1 inci).

export const LAYOUTS = {
    full: { label: '1 surat', kertas: 'A4 portrait', w: 794, h: 1123 },
    half: { label: 'Bagi 2', kertas: 'A4 landscape', w: 1123, h: 794 },
    quarter: { label: 'Bagi 4', kertas: 'F4 portrait', w: 813, h: 1247 },
};

// skala: pengecilan huruf. 1 = tetap 12 pt, 0.75 = 9 pt (agar muat di bagi 4)
// Bagi 4 memakai kertas F4 (215 x 330 mm)
const GRID = {
    half: { pageW: 16838, pageH: 11906, rows: 1, padX: 567, padY: 340, skala: 1 },
    quarter: { pageW: 12189, pageH: 18709, rows: 2, padX: 340, padY: 227, skala: 0.75 },
};

const skalakan = (xml, f) =>
    xml
        .replace(/(<w:szC?s? w:val=")(\d+)/g, (_, a, n) => a + Math.round(n * f))
        .replace(/<w:spacing [^>]*>/g, (tag) =>
            tag.replace(/(w:(?:before|after)=")(\d+)/g, (_, a, n) => a + Math.round(n * f)))
        .replace(/(w:firstLine=")(\d+)/g, (_, a, n) => a + Math.round(n * f));

// Menyesuaikan lebar tabel di dalam surat dengan lebar kolom yang baru
function pasTabel(tbl, lebar, f) {
    const lama = [...tbl.matchAll(/<w:gridCol w:w="(\d+)"/g)].map((m) => Number(m[1]));
    const indent = Math.round(Number(tbl.match(/<w:tblInd [^>]*w:w="(\d+)"/)?.[1] || 0) * f);
    const sisa = lebar - indent;
    let baru;
    if (lama.length > 2) {
        // kolom label dan ":" mengikuti ukuran huruf, kolom isian mengambil sisanya
        baru = lama.slice(0, -1).map((n) => Math.max(300, Math.round(n * f)));
        baru.push(sisa - baru.reduce((a, b) => a + b, 0));
    } else {
        baru = lama.map(() => Math.floor(sisa / lama.length));
    }
    let g = 0;
    let c = 0;
    return tbl
        .replace(/(<w:gridCol w:w=")\d+/g, (_, a) => a + baru[g++])
        .replace(/(<w:tcW [^>]*w:w=")\d+/g, (_, a) => a + baru[c++ % baru.length])
        .replace(/(<w:tblW [^>]*w:w=")\d+/, (_, a) => a + sisa)
        .replace(/(<w:tblInd [^>]*w:w=")\d+/, (_, a) => a + indent);
}

export function susunLembar(zip, layout) {
    const grid = GRID[layout];
    if (!grid) return zip;
    const { pageW, pageH, rows, padX, padY, skala } = grid;

    const colW = Math.floor(pageW / 2);
    const rowH = Math.floor((pageH - 300) / rows);

    const xml = zip.file('word/document.xml').asText();
    const mulai = xml.indexOf('<w:body>') + '<w:body>'.length;
    const akhir = xml.lastIndexOf('<w:sectPr');

    let surat = xml.slice(mulai, akhir).replace(/<w:bookmark(Start|End)[^>]*\/>/g, '');
    surat = skalakan(surat, skala).replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, (t) =>
        pasTabel(t, colW - 2 * padX, skala));

    let id = 1;
    const sel = () =>
        `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/></w:tcPr>` +
        surat.replace(/(<wp:docPr [^>]*id=")\d+/g, (_, a) => a + id++) +
        '<w:p/></w:tc>';
    const baris = () =>
        `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${rowH}"/></w:trPr>${sel()}${sel()}</w:tr>`;

    const garis = (sisi, jenis) => `<w:${sisi} w:val="${jenis}" w:sz="4" w:space="0" w:color="999999"/>`;
    const mar = (sisi, n) => `<w:${sisi} w:w="${n}" w:type="dxa"/>`;

    const tabel =
        `<w:tbl><w:tblPr><w:tblW w:w="${colW * 2}" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/>` +
        '<w:tblBorders>' +
        garis('top', 'nil') + garis('left', 'nil') + garis('bottom', 'nil') + garis('right', 'nil') +
        garis('insideH', 'dashed') + garis('insideV', 'dashed') + // garis potong
        '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar>' +
        mar('top', padY) + mar('left', padX) + mar('bottom', 0) + mar('right', padX) +
        `</w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${colW}"/><w:gridCol w:w="${colW}"/></w:tblGrid>` +
        Array.from({ length: rows }, baris).join('') +
        '</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';

    const sectPr = xml
        .slice(akhir)
        .replace(/<w:pgSz [^>]*\/>/,
            `<w:pgSz w:w="${pageW}" w:h="${pageH}"${pageW > pageH ? ' w:orient="landscape"' : ''}/>`)
        .replace(/<w:pgMar [^>]*\/>/,
            '<w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/>');

    zip.file('word/document.xml', xml.slice(0, mulai) + tabel + sectPr);
    const styles = zip.file('word/styles.xml');
    if (styles) zip.file('word/styles.xml', skalakan(styles.asText(), skala));
    return zip;
}