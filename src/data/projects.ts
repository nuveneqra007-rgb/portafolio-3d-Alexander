export interface ProjectItem {
  slug: string;
  title: string;
  shortDescription: string;
  paragraphs: string[];
  tech: string[];
  liveUrl: string;
  githubUrl: string;
  preview: string;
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
    video: '/assets/projects/tufarmacia/demo-v3.mp4',
    screenshots: [
      { src: '/assets/projects/tufarmacia/preview-v4.webp', alt: 'TuFarmacia — Portada clínica editorial y búsqueda por principio activo (DCI)' },
      { src: '/assets/projects/tufarmacia/shot-1-v3.webp', alt: 'TuFarmacia — Catálogo clínico de medicamentos y filtros DCI' },
      { src: '/assets/projects/tufarmacia/shot-2-v3.webp', alt: 'TuFarmacia — Carrito y checkout con desglose ITBIS/NCF' },
      { src: '/assets/projects/tufarmacia/shot-3-v3.webp', alt: 'TuFarmacia — Atención farmacéutica y Regente Rx' },
      { src: '/assets/projects/tufarmacia/shot-4-v3.webp', alt: 'TuFarmacia — Consola ERP: Mostrador POS y prioridad FEFO' },
      { src: '/assets/projects/tufarmacia/shot-5-v3.webp', alt: 'TuFarmacia — Consola ERP: Gestión de pedidos y entregas' },
      { src: '/assets/projects/tufarmacia/shot-6-v3.webp', alt: 'TuFarmacia — Consola ERP: Catálogo, lotes y control de inventario' },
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
    video: '/assets/projects/secscanner/demo.mp4',
    screenshots: [
      { src: '/assets/projects/secscanner/shot-2.webp', alt: 'SecScanner — Escáner de URL, IP y Hash' },
      { src: '/assets/projects/secscanner/shot-3.webp', alt: 'SecScanner — Reporte Bento Forense Grado A' },
      { src: '/assets/projects/secscanner/shot-4.webp', alt: 'SecScanner — Evidencias técnicas y VirusTotal' },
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
    video: '/assets/projects/vekthor-ai/demo.mp4',
    screenshots: [
      { src: '/assets/projects/vekthor-ai/shot-1.webp', alt: 'Vekthor AI — Vórtice e historial de sesiones' },
      { src: '/assets/projects/vekthor-ai/shot-2.webp', alt: 'Vekthor AI — Historial lateral y chat activo' },
      { src: '/assets/projects/vekthor-ai/shot-3.webp', alt: 'Vekthor AI — Respuesta contrastada y failover a Groq' },
    ],
  },
  {
    slug: 'supern',
    title: 'SuperN',
    shortDescription: 'Juego 2D de combate y plataformas a 60Hz · 8 arenas HD y 15 bots Rigby2D',
    paragraphs: [
      'Juego de combate y plataformas 2D ultraligero construido desde cero sobre Canvas a 60Hz con motor de física propio, 8 arenas Pixel-Art HD, 53 armas, granadas y 15 bots animados en HD mediante esqueletos Rigby2D.',
      'Incluye IA táctica con flanqueo, evasión de peligros, modo Campaña 1P/2P y modo Horda por oleadas, con portada instantánea y controles adaptados para PC y móvil.',
    ],
    tech: ['TypeScript', 'React', 'Canvas 60Hz', 'Rigby2D', 'IA Táctica'],
    liveUrl: 'https://supern.devs.surf/',
    githubUrl: 'https://github.com/nuveneqra007-rgb/superN-0.1',
    preview: '/assets/projects/supern/preview-v2.webp',
    video: '/assets/projects/supern/demo-v2.mp4',
    screenshots: [
      { src: '/assets/projects/supern/preview-v2.webp', alt: 'SuperN — Portada ultraligera Pixel-Art Warehouse 09' },
      { src: '/assets/projects/supern/shot-1-v2.webp', alt: 'SuperN — Selección de personajes y bots Rigby2D HD' },
      { src: '/assets/projects/supern/shot-2-v2.webp', alt: 'SuperN — Selector de 8 arenas Pixel-Art HD y rondas' },
      { src: '/assets/projects/supern/shot-3-v2.webp', alt: 'SuperN — Combate 1v1 en vivo en Metro Neón HD a 60Hz' },
      { src: '/assets/projects/supern/shot-4-v2.webp', alt: 'SuperN — Modo Horda en Laboratorio Tóxico HD con IA táctica' },
    ],
  },
];
