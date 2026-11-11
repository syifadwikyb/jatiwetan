import { RT_CONFIG as C } from '../config';
import { formatHari, formatTanggalPanjang } from '../lib/format';

const BLANK = '……………………………';

// Ukuran A4 pada 96 dpi (px). Dipakai untuk skala preview & ekspor PDF.
export const PORTRAIT = { w: 794, h: 1123 };
export const LANDSCAPE = { w: 1123, h: 794 };
export const pageSize = (layout) => (layout === 'half' ? LANDSCAPE : PORTRAIT);

// Times New Roman 12 pt (= 16 px pada 96 dpi)
const FONT = '"Times New Roman", Times, "Liberation Serif", serif';
const fill = (text) => text.replaceAll('{rt}', C.rt);

function Row({ label, children }) {
  return (
    <div style={{ display: 'flex' }}>
      <div style={{ width: 118, flexShrink: 0 }}>{label}</div>
      <div style={{ width: 18, flexShrink: 0 }}>:</div>
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  );
}

function AcaraList({ text }) {
  const items = text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  if (items.length === 0) return BLANK;
  if (items.length === 1) return items[0];

  return items.map((item, i) => (
    <div key={i} style={{ display: 'flex' }}>
      <span style={{ width: 14, flexShrink: 0 }}>-</span>
      <span>{item}</span>
    </div>
  ));
}

/** Satu surat undangan, selalu berukuran A4 portrait (794 x 1123 px). */
export default function InvitationLetter({ data }) {
  const { nomorSurat, acara, tanggalAcara, tanggalSurat, jam, tempat, kalimat } = data;

  const kopBaris2 = [C.blok, `RT ${C.rt}`, `RW ${C.rw}`].filter(Boolean).join(' ');
  const hariTanggal = tanggalAcara
    ? `${formatHari(tanggalAcara)}, ${formatTanggalPanjang(tanggalAcara)}`
    : BLANK;

  const justify = { textAlign: 'justify', textIndent: 40 };

  return (
    <div
      style={{
        width: PORTRAIT.w,
        height: PORTRAIT.h,
        boxSizing: 'border-box',
        padding: '42px 60px 34px',
        background: '#fff',
        color: '#111',
        fontFamily: FONT,
        fontSize: 16,
        lineHeight: 1.4,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Kop */}
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: 1,
            lineHeight: 1.15,
          }}
        >
          {C.perumahan}
        </div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 30,
            lineHeight: 1.2,
          }}
        >
          {kopBaris2}
        </div>
        <div style={{ fontSize: 16, marginTop: 4, display: 'flex', justifyContent: 'center', gap: 22 }}>
          <span>Desa {C.desa}</span>
          <span>Kecamatan {C.kecamatan}</span>
          <span>Kabupaten {C.kabupaten}</span>
        </div>
        <div style={{ marginTop: 8, borderTop: '4px solid #111' }} />
        <div style={{ marginTop: 2, borderTop: '1.5px solid #111' }} />
      </div>

      {/* Nomor, lampiran, tanggal surat */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
        <div>
          <div style={{ display: 'flex' }}>
            <div style={{ width: 82 }}>No</div>
            <div style={{ width: 18 }}>:</div>
            <div>{nomorSurat || BLANK}</div>
          </div>
          <div style={{ display: 'flex' }}>
            <div style={{ width: 82 }}>Lampiran</div>
            <div style={{ width: 18 }}>:</div>
            <div>-</div>
          </div>
        </div>
        <div style={{ whiteSpace: 'nowrap' }}>
          {C.kotaSurat}, {formatTanggalPanjang(tanggalSurat)}
        </div>
      </div>

      {/* Tujuan */}
      <div style={{ marginTop: 18 }}>
        <div>Kepada Yth,</div>
        <div>
          {C.sapaan} RT {C.rt}
        </div>
        <div>di Tempat</div>
      </div>

      {/* Isi */}
      <div style={{ marginTop: 18, fontStyle: 'italic', fontWeight: 600 }}>{C.salamPembuka}</div>

      <div style={{ ...justify, marginTop: 14 }}>{fill(C.paragraf1)}</div>
      {kalimat.trim() !== '' && (
        <div style={{ ...justify, marginTop: 14, whiteSpace: 'pre-line' }}>{kalimat.trim()}</div>
      )}

      <div style={{ marginTop: 14 }}>
        <Row label="Hari / Tanggal">{hariTanggal}</Row>
        <Row label="Jam">{jam.trim() || BLANK}</Row>
        <Row label="Tempat">{tempat.trim() || BLANK}</Row>
        <Row label="Acara">
          <AcaraList text={acara} />
        </Row>
      </div>

      <div style={{ textAlign: 'justify', marginTop: 12 }}>{fill(C.imbauan)}</div>
      <div style={{ textAlign: 'justify', marginTop: 14 }}>{fill(C.penutup)}</div>

      <div style={{ marginTop: 14, fontStyle: 'italic', fontWeight: 600 }}>{C.salamPenutup}</div>

      {/* Tanda tangan */}
      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          justifyContent: 'space-between',
          textAlign: 'center',
          padding: '0 28px',
        }}
      >
        <div style={{ minWidth: 190 }}>
          <div>Ketua RT {C.rt}</div>
          <div style={{ height: 84 }} />
          <div style={{ fontWeight: 700, textDecoration: 'underline' }}>( {C.ketuaRT} )</div>
        </div>
        <div style={{ minWidth: 190 }}>
          <div>Sekretaris</div>
          <div style={{ height: 84 }} />
          <div style={{ fontWeight: 700, textDecoration: 'underline' }}>( {C.sekretaris} )</div>
        </div>
      </div>

      {C.catatan && (
        <div style={{ marginTop: 16, fontStyle: 'italic', fontSize: 14 }}>{C.catatan}</div>
      )}
    </div>
  );
}
