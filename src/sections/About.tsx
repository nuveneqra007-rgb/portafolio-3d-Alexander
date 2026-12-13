import { useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';

/**
 * Sobre mí — personaje en partículas tiza que se ensambla con el scroll
 * (cabeza → torso → pies) y revela 3 tarjetas sincronizadas.
 * Canvas 2D puro: sin WebGL, sin blur, solo transform/opacity en el DOM,
 * y el loop se detiene cuando la sección no está en pantalla.
 */

interface ChalkParticle {
  nx: number;
  ny: number;
  sx: number;
  sy: number;
  r: number;
  a: number;
  start: number;
  phase: number;
  drift: number;
  tint: boolean;
}

interface DustSpeck {
  x: number;
  y: number;
  r: number;
  a: number;
  speed: number;
  phase: number;
}

const AVATAR_SRC = '/about/alexander_apose.jpg';
const STAGE_DUR = 0.22;
// Cabeza formada → identidad · torso → bio · piernas/pies → skills
const REVEAL_AT = [0.22, 0.54, 0.84] as const;

const SKILLS = [
  'React & Next.js',
  'TypeScript & Node.js',
  'Three.js & WebGL',
  'PostgreSQL & APIs REST',
  'GSAP & Tailwind CSS',
] as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleAvatar(img: HTMLImageElement, gridW: number): ChalkParticle[] {
  const gw = gridW;
  const gh = Math.round((img.naturalHeight / img.naturalWidth) * gw);
  const off = document.createElement('canvas');
  off.width = gw;
  off.height = gh;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return [];
  octx.drawImage(img, 0, 0, gw, gh);
  const data = octx.getImageData(0, 0, gw, gh).data;

  const lumAt = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(gw - 1, x));
    const cy = Math.max(0, Math.min(gh - 1, y));
    const i = (cy * gw + cx) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };

  const rand = mulberry32(5109);
  const out: ChalkParticle[] = [];

  for (let y = 2; y < gh - 2; y += 2) {
    for (let x = 2; x < gw - 2; x += 2) {
      const i = (y * gw + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);

      // Fondo de estudio y sombra del piso fuera
      if (lum > 218 && sat < 15) continue;
      if (y / gh - 0.5 > 0.34 && sat < 12 && lum > 135) continue;

      const edge = Math.min(
        1,
        (Math.abs(lumAt(x + 1, y) - lumAt(x - 1, y)) + Math.abs(lumAt(x, y + 1) - lumAt(x, y - 1))) / 85
      );

      const isSkin = r > g + 12 && g > b + 6;
      const isBright = lum > 178 && sat < 22;
      const isDark = lum < 52;
      const keep = isBright ? 0.98 : isDark ? 0.28 : isSkin ? 0.88 : edge > 0.28 ? 0.92 : 0.62;
      if (rand() > keep) continue;

      const nx = (x + (rand() - 0.5) * 1.25) / gw - 0.5;
      const ny = (y + (rand() - 0.5) * 1.25) / gh - 0.5;

      const angle = rand() * Math.PI * 2;
      const dist = 0.42 + rand() * 1.18;
      const yNorm = clamp01((ny + 0.46) / 0.92);

      out.push({
        nx,
        ny,
        sx: nx + Math.cos(angle) * dist,
        sy: ny + Math.sin(angle) * dist - 0.08,
        r: isBright
          ? 1.45 + rand() * 0.95
          : isSkin
            ? 0.85 + (lum / 255) * 0.95 + rand() * 0.45
            : edge > 0.35
              ? 1.05 + rand() * 0.8
              : 0.72 + rand() * 0.72,
        a: Math.min(
          1,
          isBright ? 0.98 : isDark ? 0.22 : isSkin ? 0.48 + (lum / 255) * 0.52 : 0.34 + (lum / 255) * 0.44 + edge * 0.28
        ),
        start: Math.max(0, yNorm * 0.74 + (rand() - 0.5) * 0.06),
        phase: rand() * Math.PI * 2,
        drift: 0.55 + rand() * 1.25,
        tint: edge > 0.36 || rand() < 0.24,
      });
    }
  }
  return out;
}

function makeDust(count: number): DustSpeck[] {
  const rand = mulberry32(1337);
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    r: 0.7 + rand() * 1.8,
    a: 0.06 + rand() * 0.22,
    speed: 0.25 + rand() * 0.75,
    phase: rand() * Math.PI * 2,
  }));
}

export default function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pedestalRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let particles: ChalkParticle[] = [];
    let dust: DustSpeck[] = [];
    let rafId = 0;
    let lastT = 0;
    let smooth = reduceMotion ? 1 : 0;
    let lastCounter = -1;
    const shown = [false, false, false];

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.5 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dust = makeDust(W < 640 ? 32 : 60);

      // Anclar el aro del piso exactamente debajo de los pies del personaje en TODAS las resoluciones
      if (pedestalRef.current) {
        const isMobile = W < 640;
        const isTablet = W >= 640 && W < 960;
        const cy = isMobile ? H * 0.45 : H * 0.46;
        const figH = isMobile ? Math.min(H * 0.42, 340) : isTablet ? Math.min(H * 0.54, 480) : Math.min(H * 0.63, 548);
        const ringHalfH = isMobile ? 12 : isTablet ? 15 : 18;
        const feetY = cy + figH * 0.435;
        pedestalRef.current.style.top = `${Math.round(feetY - ringHalfH)}px`;
      }
    };

    const readProgress = () => {
      const rect = section.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      return span > 0 ? clamp01(-rect.top / span) : 1;
    };

    const updateUi = (p: number) => {
      const pct = Math.round(p * 100);
      if (pct !== lastCounter && counterRef.current) {
        lastCounter = pct;
        counterRef.current.textContent = String(pct).padStart(3, '0');
      }
      for (let i = 0; i < REVEAL_AT.length; i++) {
        const on = p >= REVEAL_AT[i];
        if (on !== shown[i]) {
          shown[i] = on;
          cardRefs.current[i]?.classList.toggle('is-visible', on);
        }
      }
    };

    const draw = (t: number, p: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';

      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        ctx.globalAlpha = d.a * (0.45 + 0.55 * p);
        const s = d.r * 1.6;
        ctx.fillRect(
          d.x * W + Math.sin(t * d.speed + d.phase) * 14,
          d.y * H + Math.cos(t * d.speed * 0.8 + d.phase) * 10,
          s,
          s
        );
      }

      if (particles.length === 0) {
        ctx.globalAlpha = 1;
        return;
      }

      // Encuadre centrado proporcional: las 3 tarjetas laterales con conector nunca chocan con la figura
      const isMobile = W < 640;
      const isTablet = W >= 640 && W < 960;
      const cx = W * 0.5;
      const cy = isMobile ? H * 0.45 : H * 0.46;
      const figH = isMobile ? Math.min(H * 0.42, 340) : isTablet ? Math.min(H * 0.54, 480) : Math.min(H * 0.63, 548);
      const figW = figH * 0.75;

      // Dibujar en 2 pasadas (blanco frío + acento azul/teal del portafolio) = 0 parseo de color por partícula
      for (let pass = 0; pass < 2; pass++) {
        const wantTint = pass === 1;
        ctx.fillStyle = wantTint ? '#2DD4BF' : '#E6F7FA';
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (pt.tint !== wantTint) continue;
          const e = easeOutCubic(clamp01((p - pt.start) / STAGE_DUR));
          const alpha = pt.a * (0.14 + 0.86 * e);
          if (alpha < 0.02) continue;

          const drift = 0.32 + (1 - e) * 7.2;
          const x = cx + (pt.sx + (pt.nx - pt.sx) * e) * figW + Math.sin(t * pt.drift + pt.phase) * drift;
          const y = cy + (pt.sy + (pt.ny - pt.sy) * e) * figH + Math.cos(t * pt.drift * 0.85 + pt.phase) * drift;
          const s = pt.r * (0.62 + 0.38 * e) * (isMobile ? 1.05 : 1.3);

          ctx.globalAlpha = alpha;
          ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = lastT ? Math.min((now - lastT) / 1000, 0.05) : 1 / 60;
      lastT = now;
      const target = reduceMotion ? 1 : readProgress();
      // Suavizado independiente del framerate (60/120/144 Hz)
      smooth += (target - smooth) * (1 - Math.pow(0.88, dt * 60));
      updateUi(smooth);
      draw(now * 0.001, smooth);
    };

    const start = () => {
      if (rafId) return;
      lastT = 0;
      rafId = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    resize();

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      particles = sampleAvatar(img, window.innerWidth < 640 ? 160 : 210);
    };
    img.src = AVATAR_SRC;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) start();
        else stop();
      },
      { threshold: 0 }
    );
    observer.observe(section);

    const onVisibility = () => {
      if (document.visibilityState !== 'visible') stop();
      else if (section.getBoundingClientRect().bottom > 0 && section.getBoundingClientRect().top < window.innerHeight) start();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      img.onload = null;
    };
  }, []);

  return (
    <section id="about" ref={sectionRef} className="about-track" aria-labelledby="about-title">
      <div className="about-stage">
        <h2 id="about-title" className="sr-only">
          Sobre mí
        </h2>

        <div className="about-floor" aria-hidden="true" />
        <canvas ref={canvasRef} className="about-canvas" aria-hidden="true" />

        <div ref={pedestalRef} className="about-pedestal" aria-hidden="true">
          <div className="about-ring" />
          <span ref={counterRef} className="about-counter font-plex">
            000
          </span>
        </div>

        <article
          ref={(el) => {
            cardRefs.current[0] = el;
          }}
          className="about-card about-card--identity"
        >
          <div className="about-box">
            <h3 className="about-name">Alexander López</h3>
            <p className="about-loc font-plex">
              <MapPin size={13} strokeWidth={2} aria-hidden="true" />
              <span>República Dominicana</span>
            </p>
          </div>
          <span className="about-connector about-connector--right" aria-hidden="true">
            <span className="about-dot" />
          </span>
        </article>

        <article
          ref={(el) => {
            cardRefs.current[1] = el;
          }}
          className="about-card about-card--bio"
        >
          <div className="about-box">
            <p className="about-bio font-plex">
              Construyo aplicaciones web Full-Stack rápidas, responsivas y experiencias 3D interactivas pensadas
              para el rendimiento real.
            </p>
          </div>
          <span className="about-connector about-connector--right" aria-hidden="true">
            <span className="about-dot" />
          </span>
        </article>

        <article
          ref={(el) => {
            cardRefs.current[2] = el;
          }}
          className="about-card about-card--skills"
        >
          <span className="about-connector about-connector--left" aria-hidden="true">
            <span className="about-dot" />
          </span>
          <div className="about-box">
            <h3 className="about-skills-title">Skills</h3>
            <ul className="about-skills font-plex">
              {SKILLS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}
