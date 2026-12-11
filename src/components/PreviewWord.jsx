import { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import { isiTemplate } from '../lib/buatWord';
import { LAYOUTS } from '../lib/susunLembar';

/** Pratinjau hasil template Word, seukuran kertasnya. */
export default function PreviewWord({ data, layout = 'full', jenis = 'desa' }) {
    const { w, h } = LAYOUTS[layout];
    const ref = useRef(null);
    const [error, setError] = useState('');
    const key = JSON.stringify([data, layout, jenis]);

    useEffect(() => {
        let batal = false;
        // Tunggu sebentar agar tidak merender ulang di setiap ketikan
        const timer = setTimeout(async () => {
            try {
                const blob = await isiTemplate(data, layout, jenis);
                const hasil = document.createElement('div');
                await renderAsync(blob, hasil, hasil, { inWrapper: false });
                if (batal) return;
                ref.current.replaceChildren(...hasil.childNodes);
                setError('');
            } catch (err) {
                console.error(err);
                if (!batal) setError(`Pratinjau gagal dimuat: ${err.message}`);
            }
        }, 300);

        return () => {
            batal = true;
            clearTimeout(timer);
        };
    }, [key]);

    return (
        <div style={{ width: w, height: h, overflow: 'hidden', background: '#fff', color: '#000', textAlign: 'left' }}>
            {error && <p style={{ padding: 40 }}>{error}</p>}
            <div ref={ref} />
        </div>
    );
}