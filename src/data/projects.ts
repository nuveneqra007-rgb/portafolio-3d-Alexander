export interface ProjectItem {
  slug: string;
  title: string;
  shortDescription: string;
  paragraphs: string[];
  tech: string[];
  liveUrl: string;
  githubUrl: string;
  preview: string;
  /** URL pública de YouTube (watch, youtu.be, shorts o embed) o archivo MP4/CDN directo */
  video: string;
  screenshots: { src: string; alt: string }[];
}

export const PROJECTS: ProjectItem[] = [
  {
    slug: 'tufarmacia',
    title: 'TuFarmacia',
    shortDescription: 'Monorepo E-Commerce B2C + Consola ERP/POS con control FEFO',
    paragraphs: [
      'Sistema Full-Stack que integra una botica clínica E-Commerce para pacientes con una consola administrativa ERP/POS profesional para control de lotes FEFO (First Expired, First Out), validación de recetas Rx y seguimiento de despachos.',
      'Respaldado por una API REST de 30 endpoints sobre 21 tablas en PostgreSQL/Supabase endurecida con Row Level Security (RLS), JWT y headers CSP/HSTS.',
    ],
    tech: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Supabase RLS'],
    liveUrl: 'https://tufarmacia.devs.surf/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/tufarmacia',
    preview: '/assets/projects/tufarmacia/preview-v4.webp',
    video: 'https://youtu.be/5BetEfqZVCE',
    screenshots: [
      { src: '/assets/projects/tufarmacia/shot-1-v4.webp', alt: 'TuFarmacia — Catálogo clínico de medicamentos, filtros DCI y recetas Rx' },
      { src: '/assets/projects/tufarmacia/shot-2-v4.webp', alt: 'TuFarmacia — Atención con Regente Farmacéutico y respaldo clínico' },
      { src: '/assets/projects/tufarmacia/shot-3-v4.webp', alt: 'TuFarmacia — Preguntas frecuentes, cobertura de despacho e ITBIS 18%' },
      { src: '/assets/projects/tufarmacia/shot-4-v4.webp', alt: 'TuFarmacia — Consola ERP/POS: Dispensación, Prioridad FEFO y Mostrador' },
    ],
  },
  {
    slug: 'secscanner',
    title: 'SecScanner',
    shortDescription: 'Threat Intelligence · Análisis real de URLs, IPs, Hashes y APKs',
    paragraphs: [
      'Plataforma de análisis de amenazas que consulta 12 fuentes reales en servidor (DNS, TLS, RDAP, VirusTotal, AbuseIPDB, Shodan y abuse.ch) blindada contra SSRF, DNS rebinding y abusos mediante rate limiting.',
      'Genera reportes Bento Forense con RiskGauge animado, hallazgos clasificados por severidad y evidencias técnicas verificadas en vivo sobre un fondo interactivo WebGL1 Halftone.',
    ],
    tech: ['Next.js 16', 'TypeScript', 'Tailwind CSS', 'WebGL1', 'AppSec'],
    liveUrl: 'https://secscanner.dpdns.org/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/secscanner0.1',
    preview: '/assets/projects/secscanner/preview.webp',
    video: 'https://youtu.be/bCM-FOZbHz8',
    screenshots: [
      { src: '/assets/projects/secscanner/shot-1-v2.webp', alt: 'SecScanner — Escáner multi-indicador (Archivo/APK, URL, IP y Hash) sobre fondo WebGL1 Halftone' },
      { src: '/assets/projects/secscanner/shot-2-v2.webp', alt: 'SecScanner — Reporte Bento Forense de archivo en vivo (0.61s, Grado B, exportación JSON/PDF/IOC)' },
      { src: '/assets/projects/secscanner/shot-3-v2.webp', alt: 'SecScanner — Análisis de entropía de Shannon (7.942 bits/byte), SHA-256, mitigación e historial' },
    ],
  },
  {
    slug: 'vekthor-ai',
    title: 'Vekthor AI',
    shortDescription: 'Asistente IA Multi-LLM con failover automático y memoria RAG',
    paragraphs: [
      'Asistente conversacional de alta velocidad con enrutamiento inteligente entre Gemini, Groq y OpenRouter, conmutación automática ante caídas y memoria semántica persistente en Turso (libSQL).',
      'Diseñado con interfaz Vórtice Vekthor, historial lateral de sesiones, chat editorial flotante con streaming en tiempo real y endurecimiento defensivo contra SSRF.',
    ],
    tech: ['TypeScript', 'Node.js', 'Multi-LLM Router', 'Turso RAG', 'Streaming AI'],
    liveUrl: 'https://vekthor.devs.surf/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/Vekthor.ai',
    preview: '/assets/projects/vekthor-ai/preview.webp',
    video: 'https://youtu.be/5Xw7xsxEjks',
    screenshots: [
      { src: '/assets/projects/vekthor-ai/shot-1-v2.webp', alt: 'Vekthor AI — Interfaz Vórtice, selector Multi-LLM y barra lateral de sesiones' },
      { src: '/assets/projects/vekthor-ai/shot-2-v2.webp', alt: 'Vekthor AI — Chat multi-turno con memoria entrenada e historial persistente' },
    ],
  },
  {
    slug: 'supern',
    title: 'SuperN',
    shortDescription: 'Juego 2D táctico a 60Hz · 18 luchadores Rigby2D articulados, 2-Bone IK y 8 arenas HD',
    paragraphs: [
      'Juego de combate y plataformas 2D ultraligero construido desde cero sobre Canvas a 60Hz con motor de física propio, 8 arenas Pixel-Art HD, 53 armas y 18 luchadores Rigby2D con malla deformable (3 protagonistas con estilos exclusivos y 15 bots en 5 arquetipos corporales).',
      'Incorpora articulación viva de torso y cabeza que acompaña el apuntado 360°, retroceso y golpes cuerpo a cuerpo junto con cinemática inversa 2-Bone IK para las 53 armas, IA táctica con maestría de armas, flanqueo, Campaña 1P/2P, Modo Horda y 105 tests deterministas en verde.',
    ],
    tech: ['TypeScript', 'React', 'Canvas 60Hz', 'Rigby2D', '2-Bone IK', 'IA Táctica'],
    liveUrl: 'https://supern.devs.surf/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/superN-0.1',
    preview: '/assets/projects/supern/preview-v4.webp',
    video: 'https://youtu.be/0o4SwHnkhP0',
    screenshots: [
      { src: '/assets/projects/supern/shot-1-v4.webp', alt: 'SuperN — Menú de 6 modos de juego (1 Jugador y 2 Jugadores local)' },
      { src: '/assets/projects/supern/shot-2-v4.webp', alt: 'SuperN — Campaña Modo Extremo: 7 mundos y combates contra jefes finales' },
      { src: '/assets/projects/supern/shot-3-v4.webp', alt: 'SuperN — Selección de protagonistas (Ninja, Gymrat y Santa Claus)' },
      { src: '/assets/projects/supern/shot-4-v4.webp', alt: 'SuperN — Duelo 1 vs 1 local en teclado compartido' },
      { src: '/assets/projects/supern/shot-2-v3.webp', alt: 'SuperN — Selector de 8 arenas Pixel-Art HD y rondas' },
      { src: '/assets/projects/supern/shot-3-v3.webp', alt: 'SuperN — Combate en vivo en Metro Neón HD con malla deformable y 2-Bone IK' },
      { src: '/assets/projects/supern/shot-4-v3.webp', alt: 'SuperN — Modo Horda en vivo en Azotea Hotel HD con 18 luchadores articulados' },
    ],
  },
];
