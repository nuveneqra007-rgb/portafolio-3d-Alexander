import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import type Lenis from 'lenis';

const HeroWorkstationCanvas = lazy(() => import('../components/HeroWorkstationCanvas'));

interface HeroProps {
  lenisRef: React.RefObject<Lenis | null>;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export default function Hero({ lenisRef }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  // Entrada del texto
  useEffect(() => {
    const el = leftRef.current;
    if (!el) return;

    const anim = gsap.fromTo(
      el,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.75, delay: 0.35, ease: 'power3.out' }
    );

    return () => {
      anim.kill();
    };
  }, []);

  // Transición "Zoom 3D al monitor": el hero queda fijo mientras la cámara entra
  // a la estación y la pantalla se funde a negro para dar paso a "Sobre mí".
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let ticking = false;
    let sectionTop = 0;
    let scrollSpan = 1;

    const measure = () => {
      const rect = section.getBoundingClientRect();
      sectionTop = rect.top + window.scrollY;
      scrollSpan = Math.max(1, rect.height - window.innerHeight);
    };

    const update = () => {
      ticking = false;
      const p = clamp01((window.scrollY - sectionTop) / scrollSpan);
      progressRef.current = p;

      if (fadeRef.current) {
        fadeRef.current.style.opacity = clamp01(1 - p * 2.2).toFixed(3);
        fadeRef.current.style.transform = `translate3d(0, ${(-p * 52).toFixed(1)}px, 0)`;
      }
      if (flashRef.current) {
        const peak = Math.sin(clamp01((p - 0.3) / 0.7) * Math.PI);
        flashRef.current.style.opacity = (peak * 0.72).toFixed(3);
      }
      if (coverRef.current) {
        coverRef.current.style.opacity = clamp01((p - 0.62) / 0.38).toFixed(3);
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleExploreProjects = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo('#projects', { duration: 1.4 });
    } else {
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="hero" ref={sectionRef} className="relative w-full" style={{ height: '190vh' }}>
      <div
        className="sticky top-0 w-full h-svh min-h-[620px] overflow-hidden flex flex-col"
        style={{
          background:
            'radial-gradient(ellipse 64% 64% at 68% 55%, rgba(45, 212, 191, 0.10) 0%, rgba(5, 5, 5, 0) 70%), #050505',
        }}
      >
        {/* Real 3D Workstation (Blender IK .GLB + Three.js + GSAP) */}
        <Suspense fallback={null}>
          <HeroWorkstationCanvas progressRef={progressRef} />
        </Suspense>

        {/* Mobile/Tablet top legibility scrim so text never fights the 3D scene */}
        <div
          aria-hidden="true"
          className="lg:hidden absolute inset-x-0 top-0 h-[44%] pointer-events-none z-[5]"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,5,0.92) 0%, rgba(5,5,5,0.62) 60%, rgba(5,5,5,0) 100%)',
          }}
        />

        {/* Responsive Split Hero Content */}
        <div
          ref={fadeRef}
          className="relative z-[15] flex-1 max-w-[1340px] w-full mx-auto px-4 sm:px-6 lg:px-12 pt-20 sm:pt-24 lg:pt-0 lg:pb-12 flex items-start lg:items-center justify-center lg:justify-start pointer-events-none"
          style={{ willChange: 'transform, opacity' }}
        >
          <div
            ref={leftRef}
            className="max-w-[520px] lg:max-w-[460px] text-center lg:text-left pointer-events-auto"
            style={{ opacity: 0 }}
          >
            <p className="font-mono text-[10px] sm:text-[11px] lg:text-xs uppercase tracking-[0.14em] text-[#2DD4BF] mb-2.5 sm:mb-3 lg:mb-4">
              Full-Stack Developer
            </p>

            <h1
              className="font-display font-bold text-white leading-[0.98] mb-4 sm:mb-5 lg:mb-7"
              style={{
                fontSize: 'clamp(32px, 5.4vw, 72px)',
                letterSpacing: '-0.048em',
              }}
            >
              Alexander <br className="hidden lg:inline" />
              López
            </h1>

            <div className="flex items-center justify-center lg:justify-start gap-2.5 sm:gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleExploreProjects}
                className="h-10 sm:h-[45px] px-4 sm:px-6 rounded-full border-0 bg-[#2DD4BF] text-[#031512] font-sans text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-all duration-150 hover:-translate-y-0.5 hover:brightness-110"
                style={{ boxShadow: '0 0 32px rgba(45, 212, 191, 0.28)' }}
              >
                Explorar proyectos ↓
              </button>

              <a
                href="/MiguelLopez_CV.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 sm:h-[45px] px-4 sm:px-[22px] rounded-full border border-white/15 bg-[#080a0c]/90 text-white/90 font-sans text-xs sm:text-sm font-medium inline-flex items-center gap-2 no-underline transition-colors duration-150 hover:border-[#2DD4BF]/50 hover:bg-[#10201f]"
              >
                Ver / Descargar CV
              </a>
            </div>
          </div>
        </div>

        {/* Zoom transition overlays (solo opacity → compositor) */}
        <div
          ref={flashRef}
          aria-hidden="true"
          className="absolute inset-0 z-[20] pointer-events-none"
          style={{
            opacity: 0,
            background:
              'radial-gradient(circle at 60% 48%, rgba(45, 212, 191, 0.28) 0%, rgba(5, 5, 5, 0.92) 62%)',
          }}
        />
        <div
          ref={coverRef}
          aria-hidden="true"
          className="absolute inset-0 z-[25] pointer-events-none bg-[#050505]"
          style={{ opacity: 0 }}
        />
      </div>
    </section>
  );
}
