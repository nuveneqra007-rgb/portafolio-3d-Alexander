import { ArrowRight } from 'lucide-react';
import { PROJECTS } from '../data/projects';
import { buildProjectPath } from '../utils/projectRouting';

interface ProjectsProps {
  onSelectProject: (slug: string) => void;
}

export default function Projects({ onSelectProject }: ProjectsProps) {
  return (
    <section id="projects" className="relative w-full bg-[#050505] text-white" style={{ contain: 'layout style paint' }}>
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-14 py-24 sm:py-32">
        {/* Encabezado limpio */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5 mb-12 sm:mb-14">
          <h2
            className="font-display font-bold tracking-[-0.04em] leading-[1.02] text-white"
            style={{ fontSize: 'clamp(36px, 4.8vw, 60px)' }}
          >
            Proyectos
          </h2>

          <p className="font-plex text-xs sm:text-[13px] text-[#94A3B8] max-w-[440px] leading-relaxed">
            Cuatro sistemas en producción: negocio Full-Stack, ciberseguridad, IA multi-modelo y desarrollo de videojuegos 2D.
          </p>
        </header>

        {/* Grilla Editorial 2x2 — solo previews .webp (0 KB de video en Home) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {PROJECTS.map((project) => (
            <article key={project.slug} className="min-w-0">
              <a
                href={buildProjectPath(project.slug)}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onSelectProject(project.slug);
                  }
                }}
                className="group block h-full bg-[#0B1116]/85 border border-white/[0.1] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#2DD4BF]/45"
              >
                {/* Preview 16:9 limpia sin etiquetas superpuestas */}
                <div className="aspect-video overflow-hidden bg-[#070B0E] border-b border-white/[0.08]">
                  <img
                    src={project.preview}
                    alt={project.title}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover block transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                {/* Título + descripción de 1 línea + flecha sutil */}
                <div className="px-5 py-5 sm:px-6 sm:py-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl sm:text-[22px] font-semibold tracking-[-0.02em] text-white group-hover:text-[#2DD4BF] transition-colors truncate">
                      {project.title}
                    </h3>
                    <p className="mt-1 font-body text-[13.5px] sm:text-sm text-[#94A3B8] truncate">
                      {project.shortDescription}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="w-9 h-9 rounded-full border border-white/10 bg-white/[0.03] text-white/55 group-hover:border-[#2DD4BF]/45 group-hover:bg-[#2DD4BF]/10 group-hover:text-[#2DD4BF] transition-all duration-200 flex items-center justify-center shrink-0"
                  >
                    <ArrowRight
                      size={16}
                      strokeWidth={2}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </a>
            </article>
          ))}
        </div>

        {/* Pie discreto */}
        <div className="mt-12 text-center">
          <a
            href="https://github.com/nuveneqra007-rgb?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block font-plex text-xs text-[#94A3B8] hover:text-[#2DD4BF] transition-colors"
          >
            Ver más proyectos en GitHub →
          </a>
        </div>
      </div>
    </section>
  );
}
