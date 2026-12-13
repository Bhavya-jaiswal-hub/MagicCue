import { useCallback, useRef, useState } from 'react';

/**
 * Interactive draggable split-line Before/After comparison slider (0%-100%).
 * Shared by Landing Page hero demo and Editor Compare mode (DISC-01).
 */
export default function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Original',
  afterLabel = 'Edited',
  alt = 'Image comparison',
  theme = 'dark',
  initialPosition = 50,
  className = '',
}) {
  const containerRef = useRef(null);
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);

  const updatePositionFromClientX = useCallback((clientX) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(0, Math.min(100, Math.round(rawPct)));
    setPosition(clamped);
  }, []);

  const handlePointerDown = (event) => {
    setIsDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updatePositionFromClientX(event.clientX);
  };

  const handlePointerMove = (event) => {
    if (!isDragging) return;
    updatePositionFromClientX(event.clientX);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setPosition((prev) => Math.max(0, prev - 5));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setPosition((prev) => Math.min(100, prev + 5));
    }
  };

  const checkerboardClass = theme === 'dark' ? 'checkerboard-dark' : 'checkerboard-light';

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative overflow-hidden select-none touch-none rounded-md ${checkerboardClass} ${className}`}
    >
      {/* After (full base layer) */}
      <img
        src={afterSrc}
        alt={`${alt} — ${afterLabel}`}
        draggable={false}
        className="block w-full h-full object-contain pointer-events-none"
      />

      {/* Before (clipped overlay) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeSrc}
          alt={`${alt} — ${beforeLabel}`}
          draggable={false}
          className="block w-full h-full object-contain"
        />
      </div>

      {/* Labels */}
      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-almost-black/75 text-dark-on-surface font-label text-label-sm pointer-events-none">
        {beforeLabel}
      </span>
      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-electric-violet/90 text-dark-on-primary-container font-label text-label-sm pointer-events-none">
        {afterLabel}
      </span>

      {/* Split Line & Handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Before and after comparison slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={position}
        onKeyDown={handleKeyDown}
        style={{ left: `${position}%` }}
        className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)] cursor-ew-resize flex items-center justify-center"
      >
        <div className="w-8 h-8 rounded-full bg-white text-deep-charcoal shadow-md border border-light-outline-variant flex items-center justify-center">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            compare_arrows
          </span>
        </div>
      </div>
    </div>
  );
}
