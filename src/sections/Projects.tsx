import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Github, X } from 'lucide-react';

interface Project {
  title: string;
  category: string;
  description: string;
  image: string;
  tech: string[];
  liveUrl: string;
  githubUrl: string;
}

const PROJECTS: Project[] = [
  {
    title: 'TuFarmacia',
    category: 'E-Commerce B2C + ERP/POS',
    description:
      'Monorepo Full-Stack que integra tienda farmacéutica y consola ERP/POS con control de inventario por lotes FEFO, facturación PDF y API REST de 30 endpoints sobre 21 tablas en Supabase/PostgreSQL endurecida con RLS, JWT y CSP/HSTS.',
    image: '/assets/projects/tufarmacia.png',
    tech: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Supabase RLS'],
    liveUrl: 'https://tufarmacia-01.vercel.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/tufarmacia',
  },
  {
    title: 'SecScanner',
    category: 'Threat Intelligence · AppSec',
    description:
      'Plataforma de análisis y detección de anomalías maliciosas para URLs, IPs, hashes y APKs con reportes Bento Forense, guía de mitigación y fondo WebGL1 Halftone.',
    image: '/assets/projects/secscanner.png',
    tech: ['Next.js 16', 'TypeScript', 'Tailwind CSS', 'WebGL1'],
    liveUrl: 'https://secscanner.dpdns.org/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/secscanner0.1',
  },
  {
    title: 'Apex Motors',
    category: 'Dealer SaaS · Storefront Estático',
    description:
      'Plataforma comercial estática para concesionarios: Hero con Doble Órbita Contra-Rotatoria, fondo WebGL1 Silk Milk, filtros instantáneos, galerías multi-ángulo y calculadora financiera RD$/US$.',
    image: '/assets/projects/apex-motors.png',
    tech: ['HTML5', 'CSS3', 'ES Modules', 'WebGL1 GLSL'],
    liveUrl: 'https://apexmotors-01.vercel.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/apex-motors',
  },
  {
    title: 'Vekthor AI',
    category: 'Asistente IA Multi-LLM + RAG',
    description:
      'Asistente de inteligencia artificial con enrutamiento multi-proveedor (Gemini, Groq y OpenRouter), failover automático, memoria semántica RAG en Turso, interfaz Vórtice Vekthor y chat Editorial Flotante.',
    image: '/assets/projects/vekthor-ai.png',
    tech: ['TypeScript', 'Node.js', 'Turso (libSQL)', 'Streaming AI'],
    liveUrl: 'https://vekthorai.vercel.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/Vekthor.ai',
  },
  {
    title: 'SuperN',
    category: 'Juego 2D · PC y Móvil',
    description:
      'Juego de combate y plataformas 2D con física a 60Hz, 13 armas, bots con IA táctica y controles adaptados para PC y teléfono.',
    image: '/assets/projects/supern.png',
    tech: ['TypeScript', 'React', 'Canvas', 'Game Engine'],
    liveUrl: 'https://supern01.vercel.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb',
  },
  {
    title: 'CokeLab',
    category: 'Landing Comercial Interactiva',
    description:
      'Landing promocional dinámica con animaciones fluidas y diseño de producto de alto impacto.',
    image: '/assets/projects/cokelab.png',
    tech: ['React', 'CSS3', 'JavaScript'],
    liveUrl: 'https://cokelab.vercel.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb',
  },
  {
    title: 'Eco Motors',
    category: 'Movilidad Eléctrica',
    description:
      'Sitio web enfocado en movilidad sustentable y vehículos eléctricos de nueva generación.',
    image: '/assets/projects/eco-motors.png',
    tech: ['HTML5', 'CSS3', 'JavaScript'],
    liveUrl: 'https://eco-motors.vercel.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/eco-motors',
  },
  {
    title: 'Playa Paraíso',
    category: 'Turismo & Hospitalidad',
    description:
      'Plataforma web promocional para destino turístico exclusivo con diseño inmersivo.',
    image: '/assets/projects/playa-paraiso.png',
    tech: ['HTML5', 'CSS3', 'JavaScript'],
    liveUrl: 'https://playa-paraiizo.netlify.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb',
  },
  {
    title: 'Electro Maxx',
    category: 'E-Commerce Tecnología',
    description:
      'Tienda en línea de productos electrónicos con catálogo moderno e interfaz ágil.',
    image: '/assets/projects/electro-maxx.png',
    tech: ['React', 'CSS3'],
    liveUrl: 'https://electro-maxx.netlify.app/',
    githubUrl: 'https://github.com/nuveneqra007-rgb',
  },
];

export default function Projects() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [viewMode, setViewMode] = useState<'spiral' | 'list'>('spiral');
  const [activeIdx, setActiveIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // List-view cursor preview state
  const previewRef = useRef<HTMLDivElement>(null);
  const [listHoverImg, setListHoverImg] = useState<string | null>(null);

  // Physics refs (zero React re-renders per frame!)
  const targetProgRef = useRef(0);
  const currentProgRef = useRef(0);
  const activeIdxRef = useRef(0);
  const hoveredIdxRef = useRef<number | null>(null);
  const selectedOpenRef = useRef(false);
  const mouseRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });
  const touchXRef = useRef<number | null>(null);

  useEffect(() => {
    hoveredIdxRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    selectedOpenRef.current = Boolean(selectedProject);
  }, [selectedProject]);

  // Close modal on Escape
  useEffect(() => {
    if (!selectedProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProject]);

  // Pure CSS 3D Spiral Loop (pauses automatically when section is off-screen!)
  useEffect(() => {
    if (viewMode !== 'spiral') return;
    const section = sectionRef.current;
    const world = worldRef.current;
    if (!section || !world) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isVisible = false;
    let rafId = 0;

    const renderFrame = () => {
      rafId = 0;
      if (!isVisible) return;

      if (!prefersReducedMotion && hoveredIdxRef.current === null && !selectedOpenRef.current) {
        targetProgRef.current += 0.0014;
      }

      currentProgRef.current += (targetProgRef.current - currentProgRef.current) * 0.085;
      const m = mouseRef.current;
      m.cx += (m.tx - m.cx) * 0.06;
      m.cy += (m.ty - m.cy) * 0.06;

      const vel = Math.abs(targetProgRef.current - currentProgRef.current);
      const isCompact = window.innerWidth < 768;
      const N = PROJECTS.length;
      const R = isCompact ? 320 : 555;
      const pitchY = isCompact ? 128 : 172;
      const stepAngle = isCompact ? 0.85 : 0.81;

      const tiltZ = (isCompact ? -14 : -24) + m.cx * 2.0;
      const tiltX = 8 - m.cy * 3.0;
      world.style.transform = `rotateZ(${tiltZ.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg)`;

      let closestIdx = 0;
      let closestDist = Infinity;

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        let d = (((i - currentProgRef.current) % N) + N) % N;
        if (d > N / 2) d -= N;

        if (Math.abs(d) < closestDist) {
          closestDist = Math.abs(d);
          closestIdx = i;
        }

        const theta = d * stepAngle;
        const x = Math.sin(theta) * R;
        const z = Math.cos(theta) * R - R;
        const y = d * pitchY;
        const rotY = (theta * 180) / Math.PI;
        const front = Math.max(0, (Math.cos(theta) + 1) / 2);
        const scale = 0.62 + front * 0.42;
        const opacity = Math.max(0, 1 - Math.abs(d) * 0.24) * (0.28 + front * 0.72);
        const bright = 0.42 + front * 0.58;
        const blur = Math.max(0, (1 - front) * 2.4 + Math.min(3.0, vel * 9 * (1 - front * 0.6)));

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(front * 100));
        el.style.filter = `brightness(${bright.toFixed(2)})${blur > 0.25 ? ` blur(${blur.toFixed(1)}px)` : ''}`;
        el.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
      }

      if (closestIdx !== activeIdxRef.current) {
        activeIdxRef.current = closestIdx;
        setActiveIdx(closestIdx);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? false;
        if (isVisible && rafId === 0) {
          rafId = requestAnimationFrame(renderFrame);
        } else if (!isVisible && rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, [viewMode]);

  const stepSpiral = (dir: number) => {
    targetProgRef.current = Math.round(targetProgRef.current) + dir;
  };

  const handleCardClick = (index: number) => {
    if (index === activeIdxRef.current) {
      setSelectedProject(PROJECTS[index]);
      return;
    }
    const N = PROJECTS.length;
    let diff = (((index - Math.round(targetProgRef.current)) % N) + N) % N;
    if (diff > N / 2) diff -= N;
    targetProgRef.current = Math.round(targetProgRef.current) + diff;
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    mouseRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchXRef.current === null) return;
    const x = e.touches[0]?.clientX ?? touchXRef.current;
    const dx = touchXRef.current - x;
    touchXRef.current = x;
    targetProgRef.current += dx * 0.012;
  };

  const handleTouchEnd = () => {
    touchXRef.current = null;
  };

  const displayedProject = PROJECTS[hoveredIdx !== null ? hoveredIdx : activeIdx] || PROJECTS[0];

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative py-20 sm:py-24 overflow-hidden bg-[#0A0A0A] text-white"
    >
      {/* Subtle 50x50 architectural grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(10,10,10,0) 28%, rgba(10,10,10,0.92) 100%)',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
        {/* Top Section Header + Espiral/Lista Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="font-mono text-xs uppercase tracking-[0.28em] text-[#6EE858]">
                02
              </span>
              <span className="h-px w-12 bg-white/20" />
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-white/55">
                Proyectos Seleccionados ({String(PROJECTS.length).padStart(2, '0')})
              </span>
            </div>
            <h2
              className="font-display font-bold leading-tight text-white"
              style={{ fontSize: 'clamp(2rem, 4.2vw, 3.4rem)', letterSpacing: '-0.03em' }}
            >
              Proyectos
            </h2>
          </div>

          {/* Pacome-inspired Spiral / List Toggle */}
          <div
            className="inline-flex items-center gap-3 self-start sm:self-auto px-4 py-2 rounded-full border border-white/15 bg-black/50 backdrop-blur-md"
            role="tablist"
            aria-label="Modo de visualización de proyectos"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'spiral'}
              onClick={() => setViewMode('spiral')}
              className={`font-display text-sm font-semibold transition-colors ${
                viewMode === 'spiral' ? 'text-white' : 'text-white/40 hover:text-white/75'
              }`}
            >
              Espiral
            </button>
            <span className="w-1 h-1 rounded-full bg-white/35" />
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`font-display text-sm font-semibold transition-colors ${
                viewMode === 'list' ? 'text-white' : 'text-white/40 hover:text-white/75'
              }`}
            >
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================
          MODE 1: 3D SPIRAL CAROUSEL (PURE CSS 3D + RAF)
         ============================================================ */}
      {viewMode === 'spiral' ? (
        <div className="relative z-10">
          <div
            ref={stageRef}
            onMouseMove={handleStageMouseMove}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="relative w-full h-[540px] sm:h-[620px] overflow-hidden select-none"
            style={{ perspective: '1150px' }}
          >
            <div
              ref={worldRef}
              className="absolute left-1/2 top-1/2 w-[1px] h-[1px]"
              style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
            >
              {PROJECTS.map((project, idx) => (
                <div
                  key={project.title}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => handleCardClick(idx)}
                  className="absolute left-0 top-0 w-[270px] sm:w-[395px] aspect-[16/10] rounded-2xl overflow-hidden bg-[#141416] border border-white/15 hover:border-white/55 shadow-[0_32px_70px_-20px_rgba(0,0,0,0.85)] cursor-pointer transition-[border-color] duration-200"
                  style={{ backfaceVisibility: 'hidden', willChange: 'transform, opacity, filter' }}
                >
                  <img
                    src={project.image}
                    alt={project.title}
                    loading="lazy"
                    draggable={false}
                    className="w-full h-full object-cover block"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Floating Bottom-Center White Pill + Arrows */}
          <div className="relative z-20 flex items-center justify-center gap-2.5 sm:gap-3 px-4 -mt-4">
            <button
              type="button"
              onClick={() => stepSpiral(-1)}
              aria-label="Proyecto anterior"
              className="w-11 h-11 rounded-full border border-white/15 bg-black/70 text-white flex items-center justify-center hover:bg-white/15 transition-colors shrink-0"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setSelectedProject(displayedProject)}
              className="flex items-center gap-3.5 bg-white text-[#0A0A0A] pl-2 pr-4 py-1.5 rounded-full shadow-[0_22px_50px_-12px_rgba(0,0,0,0.75)] hover:-translate-y-0.5 transition-transform min-w-0 max-w-[360px] w-full sm:w-auto sm:min-w-[330px] text-left"
            >
              <span className="w-14 h-9 rounded-full overflow-hidden bg-[#141414] shrink-0 block">
                <img
                  src={displayedProject.image}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </span>
              <span className="flex flex-col flex-1 min-w-0">
                <span className="font-display text-sm sm:text-[15px] font-bold tracking-tight truncate">
                  {displayedProject.title}
                </span>
                <span className="text-[11px] text-[#5C5C58] truncate">
                  {displayedProject.category}
                </span>
              </span>
              <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F0F0EC] text-[#0A0A0A] shrink-0">
                Ver →
              </span>
            </button>

            <button
              type="button"
              onClick={() => stepSpiral(1)}
              aria-label="Siguiente proyecto"
              className="w-11 h-11 rounded-full border border-white/15 bg-black/70 text-white flex items-center justify-center hover:bg-white/15 transition-colors shrink-0"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      ) : (
        /* ============================================================
           MODE 2: EDITORIAL LIST VIEW (FOR FAST RECRUITER SCANNING)
           ============================================================ */
        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-2 pb-10">
          <div className="group/list flex flex-col">
            {PROJECTS.map((project, idx) => (
              <button
                key={project.title}
                type="button"
                onClick={() => setSelectedProject(project)}
                onMouseEnter={() => setListHoverImg(project.image)}
                onMouseLeave={() => setListHoverImg(null)}
                onMouseMove={(e) => {
                  if (previewRef.current) {
                    previewRef.current.style.transform = `translate3d(${e.clientX + 24}px, ${e.clientY - 84}px, 0)`;
                  }
                }}
                className="flex items-center justify-between gap-4 py-5 px-2 border-b border-white/10 text-left transition-all duration-200 group-hover/list:opacity-35 hover:!opacity-100 hover:pl-4"
              >
                <span className="flex items-baseline gap-4 min-w-0">
                  <span className="font-mono text-xs text-[#6EE858] shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display text-xl sm:text-3xl font-bold tracking-tight text-white truncate">
                    {project.title}
                  </span>
                </span>
                <span className="font-mono text-[11px] sm:text-xs text-white/50 shrink-0 hidden sm:inline">
                  {project.category}
                </span>
              </button>
            ))}
          </div>

          {/* Cursor-following thumbnail on desktop */}
          <div
            ref={previewRef}
            aria-hidden="true"
            className={`hidden md:block fixed top-0 left-0 w-[260px] aspect-[16/10] rounded-xl overflow-hidden border border-white/25 shadow-2xl pointer-events-none z-50 transition-opacity duration-150 ${
              listHoverImg ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transform: 'translate3d(-999px, -999px, 0)' }}
          >
            {listHoverImg && (
              <img src={listHoverImg} alt="" className="w-full h-full object-cover" />
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          CASE-STUDY DETAIL MODAL
         ============================================================ */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detalles de ${selectedProject.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProject(null);
          }}
          className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
        >
          <div className="relative w-full max-w-2xl rounded-2xl overflow-hidden bg-white text-[#0D0D0E] shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Cerrar ficha del proyecto"
              className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-black transition-colors"
            >
              <X size={16} />
            </button>

            <div className="w-full aspect-[16/9.2] bg-[#141414] overflow-hidden">
              <img
                src={selectedProject.image}
                alt={selectedProject.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-7">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C5C58] mb-1.5">
                {selectedProject.category}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-2.5">
                {selectedProject.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#4A4A46] mb-5">
                {selectedProject.description}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-6">
                {selectedProject.tech.map((t) => (
                  <span
                    key={t}
                    className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#F2F2EE] text-[#141414]"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#0D0D0E] text-white text-sm font-semibold hover:bg-[#262628] transition-colors"
                >
                  Abrir Demo en Vivo
                  <ExternalLink size={14} />
                </a>
                <a
                  href={selectedProject.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-[#D4D4CE] bg-white text-[#0D0D0E] text-sm font-semibold hover:border-[#0D0D0E] transition-colors"
                >
                  <Github size={14} />
                  Ver en GitHub
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
