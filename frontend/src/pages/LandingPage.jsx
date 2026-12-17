import { RT_CONFIG as C } from '../config';
import { ListIcon, MailIcon, TextIcon } from '../components/Icons';

const SPREADSHEETS = [
    {
        title: 'Lihat Semua Data',
        desc: 'Lihat data selengkapnya',
        href: 'https://docs.google.com/spreadsheets/d/1IeHUHWN2EwpS52F0snzfVCdWN7aVoi2lmN7YYY-un5Y/edit?usp=sharing',
    },
];

const FORMS = [
    { title: 'Pemasukan dan Pengeluaran', desc: 'Catat uang masuk & nota barang', href: '/nota', internal: true },
    { title: 'Riwayat Nota', desc: 'Edit atau hapus data 7 hari terakhir', href: '/riwayat', internal: true },
];

const SURAT = [
    { title: 'Surat Undangan', desc: 'Buat dan unduh surat undangan', href: '/surat', internal: true },
];

const SECTIONS = [
    { label: 'Tambah Barang', icon: TextIcon, items: FORMS },
    { label: 'Spreadsheet', icon: ListIcon, items: SPREADSHEETS },
    { label: 'Surat', icon: MailIcon, items: SURAT },
];

const ArrowIcon = ({ className = '' }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

function Row({ item, icon: Icon, delay }) {
    const { title, desc, href, internal } = item;
    const active = Boolean(href);

    const base =
        'group flex items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_8px_24px_-12px_rgba(28,25,23,0.10)] transition';
    const state = active
        ? 'hover:-translate-y-0.5 hover:border-emerald-300 active:scale-[0.99]'
        : 'cursor-not-allowed opacity-60';

    const content = (
        <>
            <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition ${active
                    ? 'bg-emerald-50 text-emerald-700 group-hover:bg-gradient-to-br group-hover:from-emerald-500 group-hover:to-teal-600 group-hover:text-white'
                    : 'bg-stone-100 text-stone-400'
                    }`}
            >
                <Icon className="h-5 w-5" />
            </span>

            <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold tracking-tight">{title}</span>
                <span className="block truncate text-sm text-stone-500">
                    {active ? desc : 'Segera hadir'}
                </span>
            </span>

            {active && (
                <ArrowIcon className="h-5 w-5 shrink-0 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
            )}
        </>
    );

    const style = { animationDelay: `${delay}ms` };

    if (!active) {
        return (
            <div className={`animate-fade-up ${base} ${state}`} style={style} aria-disabled="true">
                {content}
            </div>
        );
    }

    return (
        <a
            href={href}
            {...(internal ? {} : { target: '_blank', rel: 'noreferrer' })}
            className={`animate-fade-up ${base} ${state}`}
            style={style}
        >
            {content}
        </a>
    );
}

export default function LandingPage() {
    let n = 0;

    return (
        <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 pb-10 pt-12">
            <header className="animate-fade-up space-y-4">
                <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
                        <MailIcon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        RT {C.rt} · RW {C.rw}
                    </span>
                </div>
                <div className="space-y-1.5">
                    <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">
                        Jati Wetan
                    </h1>
                    <p className="text-sm text-stone-500">Pilih menu di bawah untuk melanjutkan.</p>
                </div>
            </header>

            <div className="mt-8 space-y-7">
                {SECTIONS.map((sec) => (
                    <section key={sec.label} className="space-y-3" aria-label={sec.label}>
                        <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-stone-400">
                            {sec.label}
                        </h2>
                        <div className="space-y-3">
                            {sec.items.map((item) => (
                                <Row key={item.title + item.href} item={item} icon={sec.icon} delay={60 + n++ * 55} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <footer className="mt-auto pt-12 text-center text-xs text-stone-400">
                © {new Date().getFullYear()} RT {C.rt} · RW {C.rw}
            </footer>
        </main>
    );
}