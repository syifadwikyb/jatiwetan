import { useEffect, useState } from 'react';
import LandingPage from './pages/LandingPage';
import UndanganPage from './pages/UndanganPage';
import NotaPage from './pages/NotaPage';

const getPage = () => {
  if (window.location.hash === '#/surat') return 'surat';
  if (window.location.hash === '#/nota') return 'nota';
  return 'landing';
};

export default function App() {
  const [page, setPage] = useState(getPage);

  useEffect(() => {
    const onHash = () => {
      setPage(getPage());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (page === 'surat' || page === 'nota') {
    return (
      <>
        <a
          href="#/"
          className="fixed left-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-stone-600 shadow-sm backdrop-blur transition hover:text-emerald-700 print:hidden"
        >
          ← Beranda
        </a>
        {page === 'surat' ? <UndanganPage /> : <NotaPage />}
      </>
    );
  }

  return <LandingPage />;
}