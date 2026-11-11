import { CheckIcon } from './Icons';

const OPTIONS = [
  { value: 'full', title: 'A4 penuh', desc: 'Portrait · 1 surat' },
  { value: 'half', title: 'A4 dibagi 2', desc: 'Landscape · 2 surat' },
];

const line = (stroke, x1, y1, x2, y2) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
);

function PortraitIcon({ c }) {
  return (
    <svg width="44" height="58" viewBox="0 0 44 58" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="42" height="56" rx="4" fill="#fff" stroke={c} strokeWidth="1.6" />
      {line(c, 9, 12, 35, 12)}
      {line(c, 9, 19, 35, 19)}
      {line(c, 9, 26, 27, 26)}
      {line(c, 9, 33, 35, 33)}
      {line(c, 9, 40, 22, 40)}
    </svg>
  );
}

function LandscapeIcon({ c }) {
  return (
    <svg width="64" height="46" viewBox="0 0 64 46" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="62" height="44" rx="4" fill="#fff" stroke={c} strokeWidth="1.6" />
      <line x1="32" y1="4" x2="32" y2="42" stroke={c} strokeWidth="1.3" strokeDasharray="3 2.5" />
      {line(c, 8, 12, 25, 12)}
      {line(c, 8, 19, 25, 19)}
      {line(c, 8, 26, 19, 26)}
      {line(c, 8, 33, 25, 33)}
      {line(c, 39, 12, 56, 12)}
      {line(c, 39, 19, 56, 19)}
      {line(c, 39, 26, 50, 26)}
      {line(c, 39, 33, 56, 33)}
    </svg>
  );
}

export default function LayoutPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Ukuran kertas" className="grid grid-cols-2 gap-3">
      {OPTIONS.map((o) => {
        const active = value === o.value;
        const c = active ? '#059669' : '#a8a29e';
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`relative flex flex-col items-center gap-3 rounded-2xl border px-3 pb-3.5 pt-5 text-center transition active:scale-[0.98] ${
              active
                ? 'border-emerald-500 bg-emerald-50/70 ring-4 ring-emerald-500/15'
                : 'border-stone-200 bg-white hover:border-stone-300'
            }`}
          >
            {active && (
              <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                <CheckIcon className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
            <span className="flex h-[58px] items-center">
              {o.value === 'half' ? <LandscapeIcon c={c} /> : <PortraitIcon c={c} />}
            </span>
            <span>
              <span className="block text-sm font-semibold">{o.title}</span>
              <span className="block text-xs text-stone-500">{o.desc}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
