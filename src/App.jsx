import { useEffect, useState } from 'react';
import LandingPage from './pages/LandingPage';
import UndanganPage from './pages/UndanganPage';

const getPage = () => (window.location.hash === '#/surat' ? 'surat' : 'landing');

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

  if (page === 'surat') {
    return (
      <>
        <a
          href="#/"
          className="fixed left-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-stone-600 shadow-sm backdrop-blur transition hover:text-emerald-700 print:hidden"
        >
          ← Beranda
        </a>
        <UndanganPage />
      </>
    );
  }

  return <LandingPage />;
}