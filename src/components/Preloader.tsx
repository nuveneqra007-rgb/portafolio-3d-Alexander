import { useEffect, useState } from 'react';

export default function Preloader() {
  const [progress, setProgress] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setProgress(100);
      setHidden(true);
      setUnmounted(true);
      return;
    }

    let current = 0;
    const interval = window.setInterval(() => {
      current = Math.min(100, current + Math.floor(Math.random() * 14 + 10));
      setProgress(current);
      if (current >= 100) {
        window.clearInterval(interval);
        window.setTimeout(() => setHidden(true), 180);
        window.setTimeout(() => setUnmounted(true), 760);
      }
    }, 42);

    return () => window.clearInterval(interval);
  }, []);

  if (unmounted) return null;

  return (
    <div
      aria-hidden={hidden}
      className="fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-[#080909] transition-opacity duration-500 ease-out"
      style={{
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
          maskImage: 'radial-gradient(circle at 50% 50%, #000 18%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 18%, transparent 72%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-4">
        <div
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
          style={{ letterSpacing: '-0.03em' }}
        >
          Alexander López
        </div>

        <div className="w-56 h-[2px] rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-[#6EE858] transition-[width] duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="font-mono text-xs tracking-[0.16em] text-white/50">
          {String(progress).padStart(2, '0')}%
        </div>
      </div>
    </div>
  );
}
