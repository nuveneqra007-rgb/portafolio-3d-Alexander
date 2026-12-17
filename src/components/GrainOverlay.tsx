/**
 * Grano de película estático.
 * Antes: capa fija 200% con mix-blend-overlay + animación infinita → obligaba al
 * navegador a recomponer TODA la página (incluido el WebGL) en cada frame.
 * Ahora: una sola capa estática del tamaño del viewport, sin blend ni animación.
 */
export default function GrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999]"
      style={{
        opacity: 0.045,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        backgroundSize: '200px 200px',
        transform: 'translateZ(0)',
        contain: 'strict',
      }}
    />
  );
}
