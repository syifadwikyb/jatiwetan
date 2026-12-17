import { useEffect, useState } from 'react';
import LandingPage from './pages/LandingPage';
import UndanganPage from './pages/UndanganPage';
import NotaPage from './pages/NotaPage';
import RiwayatPage from './pages/RiwayatPage';

const getPage = () => {
  const path = window.location.pathname;
  if (path === '/surat') return 'surat';
  if (path === '/nota') return 'nota';
  if (path === '/riwayat') return 'riwayat';
  return 'landing';
};

export default function App() {
  const [page, setPage] = useState(getPage);

  useEffect(() => {
    const sync = () => {
      setPage(getPage());
      window.scrollTo(0, 0);
    };

    const onClick = (e) => {
      const a = e.target.closest('a');
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = a.getAttribute('href');
      if (href && href.startsWith('/')) {
        e.preventDefault();
        if (href !== window.location.pathname) {
          window.history.pushState({}, '', href);
          sync();
        }
      }
    };

    window.addEventListener('popstate', sync);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', sync);
      document.removeEventListener('click', onClick);
    };
  }, []);

  if (page === 'surat' || page === 'nota' || page === 'riwayat') {
    return (
      <>
        <a
          href="/"
          className="fixed left-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-stone-600 shadow-sm backdrop-blur transition hover:text-emerald-700 print:hidden"
        >
          ← Beranda
        </a>
        {page === 'surat' ? <UndanganPage /> : page === 'nota' ? <NotaPage /> : <RiwayatPage />}
      </>
    );
  }

  return <LandingPage />;
}
