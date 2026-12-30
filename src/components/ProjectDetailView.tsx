import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, Github, Play } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import { buildProjectPath, getNextProject } from '../utils/projectRouting';
import { parseVideoSource } from '../utils/videoUrl';

interface ProjectDetailViewProps {
  project: ProjectItem;
  onBack: () => void;
  onContact: () => void;
  onSelectProject: (slug: string) => void;
}

export default function ProjectDetailView({
  project,
  onBack,
  onContact,
  onSelectProject,
}: ProjectDetailViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playingSlug, setPlayingSlug] = useState<string | null>(null);
  const isPlayingYouTube = playingSlug === project.slug;
  const nextProject = getNextProject(project.slug);
  const videoSource = parseVideoSource(project.video);

  // Reset detail scroll to top, focus for keyboard scroll, and trigger silent autoplay for local MP4
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
      containerRef.current.focus({ preventScroll: true });
    }

    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.currentTime = 0;
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay may be deferred by browser policy; poster remains visible
        });
      }
    }
  }, [project.slug]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      data-testid="project-detail-view"
      data-lenis-prevent
      data-lenis-prevent-wheel
      data-lenis-prevent-touch
      className="fixed inset-0 z-[120] overflow-y-auto overflow-x-hidden overscroll-contain bg-[#050505] text-white outline-none"
    >
      {/* Topbar sticky */}
      <header className="sticky top-0 z-20 bg-[#050505]/85 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver a proyectos"
            className="w-10 h-10 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF] hover:bg-[#2DD4BF] hover:text-[#050505] transition-colors flex items-center justify-center shrink-0"
          >
            <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onContact}
            className="rounded-full bg-[#2DD4BF] text-[#050505] font-semibold text-xs uppercase tracking-wider px-5 py-2.5 hover:brightness-110 transition-all whitespace-nowrap shrink-0"
          >
            Contactar
          </button>
        </div>
      </header>

      {/* Bloque Hero 2 Columnas */}
      <section className="max-w-[1140px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-12 sm:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-5">
          <h1
            className="font-display font-bold tracking-[-0.035em] leading-[1.04] text-white"
            style={{ fontSize: 'clamp(36px, 5vw, 56px)' }}
          >
            {project.title}
          </h1>

          <div className="mt-5 flex flex-wrap gap-2">
            {project.tech.map((item) => (
              <span
                key={item}
                className="font-plex text-[11.5px] px-3 py-1 rounded-full bg-[#2DD4BF]/10 border border-[#2DD4BF]/25 text-[#A7F3D0]"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] text-[#050505] font-bold text-xs uppercase tracking-wider px-6 py-3 hover:brightness-110 transition-all whitespace-nowrap"
            >
              <span>Live View</span>
              <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden="true" />
            </a>

            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 text-white hover:border-[#2DD4BF] hover:text-[#2DD4BF] text-xs font-semibold uppercase tracking-wider px-5 py-3 transition-colors whitespace-nowrap"
            >
              <Github size={15} aria-hidden="true" />
              <span>GitHub</span>
            </a>

            {videoSource.kind === 'youtube' && (
              <a
                href={videoSource.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 text-white hover:border-[#2DD4BF] hover:text-[#2DD4BF] text-xs font-semibold uppercase tracking-wider px-5 py-3 transition-colors whitespace-nowrap"
              >
                <Play size={14} aria-hidden="true" />
                <span>YouTube</span>
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 text-[#CBD5E1] text-[15px] sm:text-[16px] leading-relaxed space-y-4 lg:pt-2">
          {project.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </section>

      {/* Panel Showcase Redondeado */}
      <div className="w-full sm:px-5">
        <section
          aria-label={`Showcase visual de ${project.title}`}
          className="w-full max-w-[1260px] mx-auto bg-[#0B1116] border-t border-x border-[#2DD4BF]/15 rounded-t-[28px] sm:rounded-t-[36px] px-4 sm:px-8 py-10 sm:py-14"
        >
          <div className="max-w-[960px] mx-auto flex flex-col gap-7 sm:gap-9">
            {/* Video Demo Principal (soporta YouTube con facade de 0 KB o MP4/CDN directo) */}
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#070B0E] border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
              {videoSource.kind === 'youtube' ? (
                isPlayingYouTube ? (
                  <iframe
                    key={videoSource.embedUrl}
                    src={videoSource.embedUrl}
                    title={`Demo en YouTube — ${project.title}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="w-full h-full border-0 block"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayingSlug(project.slug)}
                    aria-label={`Reproducir demo en YouTube de ${project.title}`}
                    className="group relative w-full h-full block text-left cursor-pointer"
                  >
                    <img
                      src={project.preview}
                      alt={`Vista previa del video demo de ${project.title}`}
                      decoding="async"
                      className="w-full h-full object-cover block transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent transition-opacity duration-300 group-hover:opacity-90"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#2DD4BF] text-[#050505] flex items-center justify-center shadow-[0_14px_40px_rgba(45,212,191,0.35)] transition-transform duration-200 group-hover:scale-110">
                        <Play size={28} fill="currentColor" className="translate-x-0.5" />
                      </span>
                    </span>
                  </button>
                )
              ) : (
                <video
                  key={videoSource.src}
                  ref={videoRef}
                  src={videoSource.src}
                  poster={project.preview}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover block"
                />
              )}
            </div>

            {/* Capturas .webp limpias (respetan proporción natural sin recortar bordes) */}
            {project.screenshots.map((shot) => (
              <div
                key={shot.src}
                className="relative w-full rounded-2xl overflow-hidden bg-[#070B0E] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
              >
                <img
                  src={shot.src}
                  alt={shot.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto block"
                />
              </div>
            ))}

            {/* Tarjeta inferior "Siguiente proyecto →" */}
            <div className="pt-4 sm:pt-6 border-t border-white/10">
              <a
                href={buildProjectPath(nextProject.slug)}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onSelectProject(nextProject.slug);
                  }
                }}
                aria-label={`Siguiente proyecto: ${nextProject.title}`}
                className="group flex items-center justify-between gap-4 sm:gap-6 p-4 sm:p-5 rounded-2xl bg-[#050505]/70 border border-white/10 hover:border-[#2DD4BF]/45 transition-all duration-200"
              >
                <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                  <div className="w-28 sm:w-36 aspect-video rounded-lg overflow-hidden bg-[#070B0E] border border-white/10 shrink-0">
                    <img
                      src={nextProject.preview}
                      alt={nextProject.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </div>

                  <div className="min-w-0">
                    <span className="block font-plex text-[11px] uppercase tracking-[0.14em] text-[#2DD4BF] mb-1">
                      Siguiente proyecto
                    </span>
                    <span className="block font-display text-lg sm:text-2xl font-bold tracking-[-0.025em] text-white group-hover:text-[#2DD4BF] transition-colors truncate">
                      {nextProject.title}
                    </span>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF] group-hover:bg-[#2DD4BF] group-hover:text-[#050505] transition-all duration-200 flex items-center justify-center shrink-0"
                >
                  <ArrowRight
                    size={18}
                    strokeWidth={2.2}
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
