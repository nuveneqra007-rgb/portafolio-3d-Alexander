import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Hero from './sections/Hero';
import Navigation from './components/Navigation';
import GrainOverlay from './components/GrainOverlay';
import Preloader from './components/Preloader';
import ProjectDetailView from './components/ProjectDetailView';
import {
  buildProjectPath,
  getProjectBySlug,
  parseProjectSlugFromPath,
} from './utils/projectRouting';

// Lazy load below-fold sections for faster initial paint
const About = lazy(() => import('./sections/About'));
const Projects = lazy(() => import('./sections/Projects'));
const Contact = lazy(() => import('./sections/Contact'));
const Footer = lazy(() => import('./sections/Footer'));

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const DEFAULT_DOCUMENT_TITLE = 'Alexander | Full-Stack Developer Portfolio 2026';

function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const savedScrollYRef = useRef<number | null>(null);
  const pendingScrollTargetRef = useRef<'restore' | 'contact' | 'projects' | null>(null);

  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(() =>
    parseProjectSlugFromPath(window.location.pathname),
  );
  const [skipPreloader] = useState<boolean>(
    () => parseProjectSlugFromPath(window.location.pathname) !== null,
  );
  const activeProjectSlugRef = useRef<string | null>(activeProjectSlug);
  useEffect(() => {
    activeProjectSlugRef.current = activeProjectSlug;
  }, [activeProjectSlug]);

  const activeProject = getProjectBySlug(activeProjectSlug);

  // Initialize Lenis smooth scroll (crisp natural wheel glide on desktop; native 60/120Hz touch inertia on mobile)
  useEffect(() => {
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !isCoarsePointer,
      wheelMultiplier: 0.95,
      syncTouch: false,
      prevent: (node) => Boolean(node.closest?.('[data-lenis-prevent]')),
    });

    lenisRef.current = lenis;

    if (activeProjectSlugRef.current !== null) {
      lenis.stop();
    }

    // Sync Lenis with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);

    const tickerUpdate = (time: number) => {
      if (document.hidden || activeProjectSlugRef.current !== null) return;
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tickerUpdate);

    // lagSmoothing(0) handles high refresh rates gracefully
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.destroy();
      lenisRef.current = null;
      gsap.ticker.remove(tickerUpdate);
    };
  }, []);

  const handleSelectProject = useCallback((slug: string) => {
    if (activeProjectSlugRef.current === null) {
      savedScrollYRef.current = window.scrollY;
    }

    const nextPath = buildProjectPath(slug);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ project: slug }, '', nextPath);
    }

    setActiveProjectSlug(slug);
  }, []);

  const handleCloseProject = useCallback(() => {
    pendingScrollTargetRef.current =
      savedScrollYRef.current !== null ? 'restore' : 'projects';

    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }

    setActiveProjectSlug(null);
  }, []);

  const handleContactFromProject = useCallback(() => {
    pendingScrollTargetRef.current = 'contact';

    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }

    setActiveProjectSlug(null);
  }, []);

  // Browser Back / Forward navigation (popstate)
  useEffect(() => {
    const onPopState = () => {
      const slug = parseProjectSlugFromPath(window.location.pathname);
      if (slug === null) {
        pendingScrollTargetRef.current =
          savedScrollYRef.current !== null ? 'restore' : 'projects';
      } else if (activeProjectSlugRef.current === null) {
        savedScrollYRef.current = window.scrollY;
      }
      setActiveProjectSlug(slug);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync Lenis pause/resume, body scroll lock, Escape key, document title, and scroll restore
  useEffect(() => {
    const project = getProjectBySlug(activeProjectSlug);
    document.title = project
      ? `${project.title} | Alexander — Full-Stack Developer`
      : DEFAULT_DOCUMENT_TITLE;

    if (project) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          handleCloseProject();
        }
      };

      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    document.body.style.overflow = '';
    lenisRef.current?.start();

    const target = pendingScrollTargetRef.current;
    if (!target) return;
    pendingScrollTargetRef.current = null;

    let cancelled = false;
    let timerId = 0;

    const runScroll = () => {
      if (cancelled) return;

      if (target === 'restore') {
        const y = savedScrollYRef.current ?? 0;
        if (lenisRef.current) {
          lenisRef.current.scrollTo(y, { immediate: true });
        } else {
          window.scrollTo(0, y);
        }
        return;
      }

      const sectionId = target === 'contact' ? 'contact' : 'projects';
      const tryScrollToSection = (attempt: number) => {
        if (cancelled) return;
        const el = document.getElementById(sectionId);
        if (el) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(
              el,
              target === 'contact' ? { duration: 1.2 } : { immediate: true },
            );
          } else {
            el.scrollIntoView({
              behavior: target === 'contact' ? 'smooth' : 'auto',
            });
          }
        } else if (attempt < 12) {
          timerId = window.setTimeout(() => tryScrollToSection(attempt + 1), 60);
        }
      };

      tryScrollToSection(0);
    };

    const rafId = requestAnimationFrame(runScroll);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [activeProjectSlug, handleCloseProject]);

  return (
    <>
      {/* Aesthetic Preloader (skipped on direct /proyecto/:slug deep links) */}
      {!skipPreloader && <Preloader />}

      {/* Grain overlay */}
      <GrainOverlay />

      {/* Home kept mounted so 3D scenes are never destroyed; hidden while project view is active to rest GPU */}
      <div
        aria-hidden={activeProject ? true : undefined}
        style={
          activeProject
            ? { visibility: 'hidden', pointerEvents: 'none' }
            : undefined
        }
      >
        {/* Skip to content - accessibility */}
        <a
          href="#about"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-black focus:text-white focus:border focus:border-[#B0E0E6] focus:rounded"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          Saltar al contenido
        </a>

        {/* Navigation */}
        <Navigation lenisRef={lenisRef} />

        {/* Main content */}
        <main>
          <Hero lenisRef={lenisRef} />
          <Suspense fallback={null}>
            <About />
            <Projects onSelectProject={handleSelectProject} />
            <Contact lenisRef={lenisRef} />
            <Footer lenisRef={lenisRef} />
          </Suspense>
        </main>
      </div>

      {/* Dedicated full-page SPA view for /proyecto/:slug */}
      {activeProject && (
        <ProjectDetailView
          project={activeProject}
          onBack={handleCloseProject}
          onContact={handleContactFromProject}
          onSelectProject={handleSelectProject}
        />
      )}
    </>
  );
}

export default App;
