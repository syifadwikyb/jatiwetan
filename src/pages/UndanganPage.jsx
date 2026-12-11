import { useMemo, useState } from 'react';
import { RT_CONFIG as C } from '../config';
import { MUSHOLA_CONFIG as M } from '../mushollaConfig';
import { buildNomorSurat, pad, parseISO, slugify } from '../lib/format';
import { getLastNomor, saveLastNomor } from '../lib/storage';
import { buatWord } from '../lib/buatWord';
import PreviewWord from '../components/PreviewWord';
import { LAYOUTS } from '../lib/susunLembar';
import ScaledPreview from '../components/ScaledPreview';
import Field, { IconWrap, inputClass } from '../components/Field';
import {
  AlertIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  HashIcon,
  ListIcon,
  MailIcon,
  PinIcon,
  Spinner,
} from '../components/Icons';

function Section({ n, title, aside, delay = 0, children }) {
  return (
    <section className="animate-fade-up space-y-3" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2.5 px-1">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-xs font-bold text-white">
          {n}
        </span>
        <h2 className="text-[15px] font-bold tracking-tight">{title}</h2>
        {aside && <span className="ml-auto text-xs font-medium text-stone-400">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

const JENIS = { desa: 'Pemerintahan Desa', musholla: 'Musholla' };

// Nomor surat musholla dihitung terpisah dari nomor surat desa
const KEY_MUSHOLLA = 'nomor-terakhir-musholla';
const bacaNomor = (jenis) => {
  if (jenis === 'desa') return getLastNomor();
  try {
    return Number(localStorage.getItem(KEY_MUSHOLLA)) || 0;
  } catch {
    return 0;
  }
};
const simpanNomor = (jenis, no) => {
  if (jenis === 'desa') return saveLastNomor(no);
  try {
    localStorage.setItem(KEY_MUSHOLLA, String(no));
  } catch {
    // penyimpanan browser tidak tersedia
  }
};

const card =
  'rounded-3xl border border-stone-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_8px_24px_-12px_rgba(28,25,23,0.10)]';

export default function UndanganPage() {
  const [jenis, setJenis] = useState('desa');
  const isMusholla = jenis === 'musholla';
  const [lastNomor, setLastNomor] = useState(() => getLastNomor());
  const [nomor, setNomor] = useState(() => String(getLastNomor() + 1));
  const [acara, setAcara] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [jam, setJam] = useState(C.jamAwal);
  const [tempat, setTempat] = useState(C.tempatAwal);
  const kalimat = isMusholla ? M.kalimat : C.paragraf2.replaceAll('{rt}', C.rt);
  const [layout, setLayout] = useState('full');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const today = useMemo(() => new Date(), []);
  const nomorInt = parseInt(nomor, 10);
  const nomorValid = Number.isFinite(nomorInt) && nomorInt > 0;

  let nomorSurat = '';
  if (nomorValid) {
    nomorSurat = isMusholla
      ? M.nomorSurat(nomorInt, today)
      : buildNomorSurat(C.formatNomor, {
        no: nomorInt,
        digits: C.digitNomor,
        rt: C.rt,
        rw: C.rw,
        date: today,
      });
  }

  const gantiJenis = (id) => {
    if (id === jenis) return;
    const terakhir = bacaNomor(id);
    setJenis(id);
    setLastNomor(terakhir);
    setNomor(String(terakhir + 1));
    setJam(id === 'musholla' ? M.jamAwal : C.jamAwal);
    setTempat(id === 'musholla' ? M.tempatAwal : C.tempatAwal);
    setNotice(null);
  };

  const data = {
    nomorSurat,
    acara,
    tanggalAcara: tanggal ? parseISO(tanggal) : null,
    tanggalSurat: today,
    jam,
    tempat,
    kalimat,
  };

  const hasAcara = acara.trim() !== '';
  const hasJam = jam.trim() !== '';
  const hasTempat = tempat.trim() !== '';
  const canDownload = nomorValid && hasAcara && tanggal !== '' && hasJam && hasTempat && !busy;

  const step = (delta) => {
    const next = Math.max(1, (nomorValid ? nomorInt : lastNomor) + delta);
    setNomor(String(next));
  };

  const handleDownload = async () => {
    if (!canDownload) return;
    setBusy(true);
    setNotice(null);
    try {
      const firstLine = acara.split('\n').find((l) => l.trim()) || '';
      const filename = `Undangan-${slugify(firstLine)}-${pad(nomorInt, C.digitNomor)}.docx`;
      await buatWord(data, filename, layout, jenis);
      simpanNomor(jenis, nomorInt);
      setLastNomor(nomorInt);
      setNomor(String(nomorInt + 1));
      setNotice({ type: 'ok', text: `Word diunduh · nomor berikutnya ${pad(nomorInt + 1, C.digitNomor)}` });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Gagal membuat file Word. Coba lagi.' });
    } finally {
      setBusy(false);
    }
  };

  const missing = !hasAcara
    ? 'acara'
    : !tanggal
      ? 'tanggal'
      : !hasJam
        ? 'jam'
        : !hasTempat
          ? 'tempat'
          : null;

  return (
    <>
      <main className="mx-auto w-full max-w-xl space-y-7 px-4 pb-44 pt-8">
        <header className="animate-fade-up space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
              <MailIcon className="h-5 w-5" />
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {isMusholla ? 'Musholla' : `RT ${C.rt} · RW ${C.rw}`}
            </span>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">
              Surat Undangan
            </h1>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-2">
          {Object.entries(JENIS).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => gantiJenis(id)}
              aria-pressed={jenis === id}
              className={`rounded-2xl border py-3.5 text-sm font-bold transition ${jenis === id
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-stone-200 bg-white text-stone-500'
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Section n="1" title="Detail surat" delay={60}>
          <div className={`${card} space-y-5`}>
            <Field
              label="Nomor surat"
              htmlFor="nomor"
            >
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Kurangi nomor"
                  className="w-14 rounded-2xl border border-stone-200 bg-white text-2xl text-stone-500 transition hover:border-stone-300 active:scale-95 active:bg-stone-100"
                >
                  −
                </button>
                <input
                  id="nomor"
                  inputMode="numeric"
                  autoComplete="off"
                  value={nomor}
                  onChange={(e) => setNomor(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  className={`${inputClass} text-center text-xl font-bold tabular-nums`}
                />
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Tambah nomor"
                  className="w-14 rounded-2xl border border-stone-200 bg-white text-2xl text-stone-500 transition hover:border-stone-300 active:scale-95 active:bg-stone-100"
                >
                  +
                </button>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-stone-100/80 px-3.5 py-2.5">
                <HashIcon className="h-4 w-4 shrink-0 text-stone-400" />
                <span className="break-all font-mono text-[13px] font-medium text-stone-700">
                  {nomorSurat || '—'}
                </span>
              </div>
            </Field>

            <Field label="Acara" htmlFor="acara">
              <IconWrap icon={ListIcon} top>
                <textarea
                  id="acara"
                  rows={3}
                  value={acara}
                  onChange={(e) => setAcara(e.target.value)}
                  placeholder={'Contoh:\nPenyampaian susunan pengurus baru\nInformasi iuran bulanan'}
                  className={`${inputClass} resize-none pl-11 leading-relaxed`}
                />
              </IconWrap>
            </Field>

            <Field label="Tanggal acara" htmlFor="tanggal">
              <IconWrap icon={CalendarIcon}>
                <input
                  id="tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className={`${inputClass} pl-11`}
                />
              </IconWrap>
            </Field>

            <Field label="Jam" htmlFor="jam">
              <IconWrap icon={ClockIcon}>
                <input
                  id="jam"
                  value={jam}
                  onChange={(e) => setJam(e.target.value)}
                  placeholder="Ba'da Maghrib s/d selesai"
                  className={`${inputClass} pl-11`}
                />
              </IconWrap>
            </Field>

            <Field label="Tempat" htmlFor="tempat">
              <IconWrap icon={PinIcon}>
                <input
                  id="tempat"
                  value={tempat}
                  onChange={(e) => setTempat(e.target.value)}
                  placeholder="Contoh: Rumah Pak RT"
                  className={`${inputClass} pl-11`}
                />
              </IconWrap>
            </Field>
          </div>
        </Section>

        <Section n="2" title="Ukuran kertas" delay={120}>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(LAYOUTS).map(([id, item]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLayout(id)}
                aria-pressed={layout === id}
                className={`rounded-2xl border py-3 text-sm font-bold transition ${layout === id
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                  : 'border-stone-200 bg-white text-stone-500'
                  }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </Section>

        <Section n="3" title="Pratinjau" aside={LAYOUTS[layout].kertas} delay={165}>
          <div className="rounded-3xl bg-gradient-to-b from-stone-200/80 to-stone-100 p-3 sm:p-5">
            <ScaledPreview width={LAYOUTS[layout].w} height={LAYOUTS[layout].h}>
              <PreviewWord data={data} layout={layout} jenis={jenis} />
            </ScaledPreview>
          </div>
        </Section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10">
        <div className="mx-auto max-w-xl px-3">
          <div
            className="rounded-t-3xl border border-b-0 border-stone-200/80 bg-white/85 px-4 pt-3 shadow-[0_-12px_32px_-16px_rgba(28,25,23,0.25)] backdrop-blur-xl"
            style={{ paddingBottom: 'max(0.9rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-2.5 flex min-h-[28px] items-center justify-center">
              {notice ? (
                <p
                  key={notice.text}
                  className={`animate-pop-in flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${notice.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-600'
                    }`}
                >
                  {notice.type === 'ok' ? (
                    <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.6} />
                  ) : (
                    <AlertIcon className="h-3.5 w-3.5" />
                  )}
                  {notice.text}
                </p>
              ) : (
                <p className="text-xs text-stone-500">
                  {missing ? `Isi ${missing} dulu untuk mengunduh` : 'Siap diunduh'}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!canDownload}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-4 text-base font-bold text-white shadow-lg shadow-emerald-600/25 transition active:scale-[0.99] enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:from-stone-200 disabled:to-stone-200 disabled:text-stone-400 disabled:shadow-none"
            >
              {busy ? (
                <>
                  <Spinner className="h-5 w-5" /> Membuat Word…
                </>
              ) : (
                <>
                  <DownloadIcon className="h-5 w-5" /> Unduh Word
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}