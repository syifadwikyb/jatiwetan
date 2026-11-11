export const inputClass =
  'w-full rounded-2xl border border-stone-200 bg-stone-50/60 px-4 py-3.5 text-base outline-none transition placeholder:text-stone-400 hover:border-stone-300 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/15';

export default function Field({ label, hint, htmlFor, children }) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-stone-600">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-relaxed text-stone-500">{hint}</p>}
    </div>
  );
}

// Input dengan ikon di kiri
export function IconWrap({ icon: Icon, top = false, children }) {
  return (
    <div className="relative">
      <Icon
        className={`pointer-events-none absolute left-4 h-[18px] w-[18px] text-stone-400 ${
          top ? 'top-4' : 'top-1/2 -translate-y-1/2'
        }`}
      />
      {children}
    </div>
  );
}
