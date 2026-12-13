import { useId } from 'react';

/**
 * Range slider with Red Hat Mono tabular-nums readout for Studio and Light UIs.
 */
export default function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  theme = 'dark',
  onChange,
  disabled = false,
  className = '',
  id: providedId,
}) {
  const generatedId = useId();
  const sliderId = providedId || generatedId;
  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col gap-gutter-xs w-full ${className}`}>
      <div className="flex items-center justify-between gap-gutter-sm">
        <label
          htmlFor={sliderId}
          className={`font-label text-label-md ${isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface'}`}
        >
          {label}
        </label>
        <span
          className={`font-mono text-mono-sm tabular-nums ${isDark ? 'text-dark-on-surface' : 'text-light-on-surface'}`}
        >
          {value}
          {unit}
        </span>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(Number(e.target.value))}
        className={`w-full h-1.5 rounded-full appearance-none cursor-pointer accent-electric-violet disabled:opacity-50 disabled:cursor-not-allowed ${
          isDark ? 'bg-dark-surface-container-high' : 'bg-light-surface-container-high'
        }`}
      />
    </div>
  );
}
