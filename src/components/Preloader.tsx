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

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setProgress(100);
      window.setTimeout(() => setHidden(true), 220);
      window.setTimeout(() => setUnmounted(true), 800);
    };

    const onProgress = (e: Event) => {
      const pct = (e as CustomEvent<number>).detail;
      if (typeof pct === 'number') {
        setProgress((prev) => Math.max(prev, pct));
      }
    };
    const onReady = () => finish();

    window.addEventListener('hero3d-progress', onProgress);
    window.addEventListener('hero3d-ready', onReady);

    // Smooth progressive fallback + safety cap so preloader never hangs
    const tick = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 6 : prev));
    }, 80);
    const safety = window.setTimeout(finish, 3500);

    return () => {
      window.removeEventListener('hero3d-progress', onProgress);
      window.removeEventListener('hero3d-ready', onReady);
      window.clearInterval(tick);
      window.clearTimeout(safety);
    };
  }, []);

  if (unmounted) return null;

  return (
    <div
      aria-hidden={hidden}
      className="fixed inset-0 z-[2000] flex flex-col items-center justify-center gap-5 bg-[#050505] transition-opacity duration-500 ease-out"
      style={{
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
      }}
    >
      <style>{`
        @keyframes heroCubeSpin {
          0%   { transform: rotateX(-18deg) rotateY(0deg); }
          50%  { transform: rotateX(18deg) rotateY(180deg); }
          100% { transform: rotateX(-18deg) rotateY(360deg); }
        }
      `}</style>

      <div className="w-14 h-14" style={{ perspective: '260px' }}>
        <div
          className="w-full h-full relative"
          style={{
            transformStyle: 'preserve-3d',
            animation: 'heroCubeSpin 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite',
          }}
        >
          {[
            'translateZ(28px)',
            'rotateY(180deg) translateZ(28px)',
            'rotateY(90deg) translateZ(28px)',
            'rotateY(-90deg) translateZ(28px)',
            'rotateX(90deg) translateZ(28px)',
            'rotateX(-90deg) translateZ(28px)',
          ].map((tr, i) => (
            <div
              key={i}
              className="absolute inset-0 grid place-items-center rounded-lg font-mono text-sm font-medium text-[#2DD4BF]"
              style={{
                border: '1.5px solid rgba(45, 212, 191, 0.55)',
                background: 'rgba(45, 212, 191, 0.06)',
                boxShadow: '0 0 22px rgba(45, 212, 191, 0.14) inset',
                transform: tr,
              }}
            >
              &lt;/&gt;
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-white/50">
        <span>ALEXANDER.DEV</span>
        <span className="text-[#2DD4BF] min-w-[34px] text-right">
          {String(progress).padStart(2, '0')}%
        </span>
      </div>
    </div>
  );
}
