import { useEffect, useRef, useState } from 'react';

// Menampilkan konten berukuran tetap (mis. A4 794x1123) agar pas selebar layar.
export default function ScaledPreview({ width, height, children }) {
  const ref = useRef(null);
  const [scale, setScale] = useState(0.4);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / width);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden rounded-md bg-white shadow-[0_10px_30px_-10px_rgba(28,25,23,0.35)] ring-1 ring-stone-900/5 transition-[height] duration-300"
      style={{ height: height * scale }}
    >
      <div
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}
