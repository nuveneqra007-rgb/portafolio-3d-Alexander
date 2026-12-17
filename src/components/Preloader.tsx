import { useEffect, useState } from 'react';
import BrandCubeLogo from './BrandCubeLogo';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Preloader() {
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 100 : 0));
  const [hidden, setHidden] = useState(prefersReducedMotion);
  const [unmounted, setUnmounted] = useState(prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion()) return;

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
      <BrandCubeLogo size="lg" speed="fast" />

      <div className="font-mono text-xs tracking-[0.16em] text-[#2DD4BF]">
        {String(progress).padStart(2, '0')}%
      </div>
    </div>
  );
}
