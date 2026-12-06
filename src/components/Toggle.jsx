// src/components/Toggle.jsx
// Accessible on/off switch (role="switch"). Controlled: pass `checked` and `onChange`.
export default function Toggle({ checked, onChange, disabled = false, label, size = 'sm', title }) {
  const big = size === 'md';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`relative inline-flex flex-shrink-0 items-center rounded-full transition-colors
        focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60
        disabled:cursor-not-allowed disabled:opacity-50
        ${big ? 'h-6 w-11' : 'h-5 w-9'}
        ${checked ? 'bg-emerald-600' : 'bg-slate-600'}`}
    >
      <span
        className={`inline-block rounded-full bg-white shadow transition-transform
          ${big ? 'h-4.5 w-4.5' : 'h-3.5 w-3.5'}
          ${checked ? (big ? 'translate-x-[22px]' : 'translate-x-4') : 'translate-x-1'}`}
      />
    </button>
  );
}
