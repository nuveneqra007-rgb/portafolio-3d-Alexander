import { useEffect, useState } from 'react';
import { ExternalLink, Github, X } from 'lucide-react';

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
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!selectedProject) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProject]);

  return (
    <section id="projects" className="relative w-full bg-[#050505] text-white">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-14 py-24 sm:py-32">
        {/* Encabezado limpio */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5 mb-12 sm:mb-14">
          <h2
            className="font-display font-bold tracking-[-0.04em] leading-[1.02] text-white"
            style={{ fontSize: 'clamp(36px, 4.8vw, 60px)' }}
          >
            Proyectos seleccionados.
          </h2>

          <p className="font-plex text-xs sm:text-[13px] text-[#94A3B8] max-w-[420px] leading-relaxed">
            Aplicaciones Full-Stack, herramientas de seguridad y experiencias interactivas en producción.
          </p>
        </header>

        {/* Grilla Editorial de 2 Columnas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
          {PROJECTS.map((project) => (
            <article
              key={project.title}
              onClick={() => setSelectedProject(project)}
              className="group bg-[rgba(10,12,14,0.88)] border border-white/[0.12] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:border-[#2DD4BF]/45"
            >
              {/* Captura 16:10 */}
              <div className="aspect-[16/10] overflow-hidden bg-[#090c10] border-b border-white/[0.08]">
                <img
                  src={project.image}
                  alt={project.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover block transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                />
              </div>

              {/* Cuerpo de tarjeta */}
              <div className="p-5 sm:p-6 flex flex-col flex-1">
                <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2.5">
                  <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(project);
                      }}
                      className="text-left hover:text-[#2DD4BF] transition-colors focus-visible:outline-none focus-visible:text-[#2DD4BF]"
                    >
                      {project.title}
                    </button>
                  </h3>
                  <span className="font-plex text-[11px] text-[#2DD4BF]">{project.category}</span>
                </div>

                <p className="font-plex text-xs leading-relaxed text-[#94A3B8] line-clamp-2 mb-4">
                  {project.description}
                </p>

                {/* Footer: hasta 3 pills de stack + Demo y Código */}
                <div className="mt-auto pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {project.tech.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="font-plex text-[10.5px] text-white/80 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3.5">
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Abrir demo de ${project.title}`}
                      className="inline-flex items-center gap-1.5 font-plex text-xs text-white/85 hover:text-[#2DD4BF] transition-colors"
                    >
                      <span>Demo</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>

                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Ver código de ${project.title} en GitHub`}
                      className="inline-flex items-center gap-1.5 font-plex text-xs text-white/65 hover:text-[#2DD4BF] transition-colors"
                    >
                      <Github size={13} aria-hidden="true" />
                      <span>Código</span>
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Modal de Detalle (Case Study) */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-[100] bg-[#050505]/85 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[760px] w-full bg-[#0a0c0e] border border-white/[0.16] rounded-2xl overflow-hidden my-auto shadow-[0_28px_80px_rgba(0,0,0,0.75)]"
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Cerrar detalle del proyecto"
              className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-[#050505]/85 border border-white/[0.16] text-white/85 flex items-center justify-center transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>

            {/* Captura 16:9 */}
            <div className="aspect-video overflow-hidden bg-[#090c10] border-b border-white/[0.08]">
              <img
                src={selectedProject.image}
                alt={selectedProject.title}
                decoding="async"
                className="w-full h-full object-cover block"
              />
            </div>

            <div className="p-6 sm:p-8">
              <p className="font-plex text-xs text-[#2DD4BF] mb-2">{selectedProject.category}</p>

              <h3
                id="project-modal-title"
                className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white mb-3.5"
              >
                {selectedProject.title}
              </h3>

              <p className="font-plex text-xs sm:text-[13px] leading-relaxed text-[#94A3B8] mb-5">
                {selectedProject.description}
              </p>

              <div className="flex items-center gap-2 flex-wrap mb-7">
                {selectedProject.tech.map((tag) => (
                  <span
                    key={tag}
                    className="font-plex text-[11px] text-white/85 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#2DD4BF] text-[#031512] font-plex text-xs sm:text-[13px] font-medium transition-all duration-150 hover:brightness-110"
                >
                  <span>Abrir Demo en vivo</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>

                <a
                  href={selectedProject.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/[0.03] border border-white/[0.16] text-white/90 font-plex text-xs sm:text-[13px] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                >
                  <Github size={14} aria-hidden="true" />
                  <span>Ver código en GitHub</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
