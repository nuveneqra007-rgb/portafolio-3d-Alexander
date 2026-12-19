import { useRef } from 'react';
import type { RefObject } from 'react';
import type Lenis from 'lenis';
import { ArrowUp } from 'lucide-react';
import { FaGithub, FaLinkedinIn, FaWhatsapp } from 'react-icons/fa';
import { SiGmail } from 'react-icons/si';
import ContactCharacterCanvas from '../components/ContactCharacterCanvas';

interface ContactProps {
  lenisRef?: RefObject<Lenis | null>;
}

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    href: 'https://github.com/nuveneqra007-rgb',
    icon: FaGithub,
    external: true,
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/alexander-lopez-315673401/',
    icon: FaLinkedinIn,
    external: true,
  },
  {
    name: 'Gmail',
    href: 'mailto:miguelalexanderlopezmendosa23@gmail.com',
    icon: SiGmail,
    external: false,
  },
  {
    name: 'WhatsApp',
    href: 'https://wa.me/18096314386',
    icon: FaWhatsapp,
    external: true,
  },
] as const;

export default function Contact({ lenisRef }: ContactProps) {
  const sectionRef = useRef<HTMLElement>(null);

  const handleBackToTop = () => {
    if (lenisRef?.current) {
      lenisRef.current.scrollTo(0, { duration: 1.5 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative w-full min-h-screen flex items-center overflow-hidden bg-[#050505] pt-32 pb-20 sm:pt-36 sm:pb-24 lg:py-28"
      style={{ contain: 'layout style paint' }}
    >
      <span className="absolute top-20 sm:top-24 left-5 sm:left-8 lg:left-12 z-20 font-plex text-xs uppercase tracking-[0.2em] text-white/55">
        Contactos
      </span>

      {/* Brillo radial muy sutil en sintonía con el portafolio */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 52% 56% at 72% 54%, rgba(45, 212, 191, 0.08) 0%, rgba(5, 5, 5, 0) 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-10 items-center">
          {/* Columna Izquierda: Copy limpio + 4 redes + Volver arriba */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
            <h2
              className="font-display font-bold text-white tracking-[-0.04em] leading-[1.02] mb-5"
              style={{ fontSize: 'clamp(40px, 5.2vw, 72px)' }}
            >
              Trabajemos juntos.
            </h2>

            <p className="font-plex text-sm sm:text-[15px] text-[#94A3B8] tracking-[0.01em] mb-9">
              Contáctame en mis redes
            </p>

            {/* Fila de 4 iconos sociales limpios */}
            <div className="flex items-center justify-center lg:justify-start gap-3.5 sm:gap-4 mb-9">
              {SOCIAL_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noreferrer' : undefined}
                    aria-label={item.name}
                    title={item.name}
                    className="group w-[54px] h-[54px] rounded-[14px] bg-[rgba(10,12,14,0.88)] border border-[rgba(255,255,255,0.14)] text-white/85 flex items-center justify-center transition-all duration-200 ease-out hover:-translate-y-[3px] hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:border-[#2DD4BF] focus-visible:text-[#2DD4BF]"
                  >
                    <Icon size={21} aria-hidden="true" />
                    <span className="sr-only">{item.name}</span>
                  </a>
                );
              })}
            </div>

            {/* Botón Volver arriba */}
            <button
              type="button"
              onClick={handleBackToTop}
              className="group inline-flex items-center gap-2.5 h-11 px-5 rounded-full bg-[rgba(10,12,14,0.88)] border border-[rgba(255,255,255,0.16)] font-plex text-xs sm:text-[13px] tracking-[0.04em] text-white/80 transition-all duration-200 ease-out hover:-translate-y-[2px] hover:border-[#2DD4BF] hover:text-[#2DD4BF] cursor-pointer"
            >
              <ArrowUp
                size={15}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:-translate-y-0.5"
              />
              <span>Volver arriba</span>
            </button>
          </div>

          {/* Columna Derecha: Personaje 3D de pie (sleep -> wave -> awake) */}
          <div className="lg:col-span-6 w-full max-w-[460px] lg:max-w-none mx-auto">
            <ContactCharacterCanvas sectionRef={sectionRef} />
          </div>
        </div>
      </div>
    </section>
  );
}
