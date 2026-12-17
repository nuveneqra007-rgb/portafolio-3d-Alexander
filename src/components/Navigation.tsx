import { useEffect, useState, useCallback } from 'react';
import type Lenis from 'lenis';
import BrandCubeLogo from './BrandCubeLogo';

interface NavigationProps {
  lenisRef: React.RefObject<Lenis | null>;
}

/**
 * Logo flotante minimalista (cubo 3D del preloader).
 * - Oculto en el Hero para mantener la escena 3D limpia y directa.
 * - Visible flotando en Sobre mí, Proyectos y Contacto, sin barra de navegación.
 */
export default function Navigation({ lenisRef }: NavigationProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const updateVisibility = () => {
      rafId = 0;
      const vh = window.innerHeight;
      setVisible(window.scrollY > vh * 0.78);
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(updateVisibility);
    };

    updateVisibility();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo('#hero', { duration: 1.4 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [lenisRef]);

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Alexander López — Volver al inicio"
      title="Volver al inicio"
      className="fixed top-5 left-5 sm:top-6 sm:left-8 z-50 p-2 rounded-xl transition-all duration-500 ease-out cursor-pointer hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/70"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0) scale(1)' : 'translateY(-12px) scale(0.85)',
        pointerEvents: visible ? 'auto' : 'none',
        filter: 'drop-shadow(0 6px 18px rgba(45, 212, 191, 0.22))',
      }}
    >
      <BrandCubeLogo size="sm" speed="slow" />
    </button>
  );
}
