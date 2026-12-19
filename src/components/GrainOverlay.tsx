import { useEffect, useState } from 'react';

/**
 * Grano de película estático pre-renderizado en un tile raster 128×128 una sola vez.
 * Evita SVG <feTurbulence> en tiempo real y elimina recomposiciones costosas durante el scroll.
 */
let cachedNoiseUrl: string | null = null;

function getNoiseTileUrl(): string {
  if (cachedNoiseUrl) return cachedNoiseUrl;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cachedNoiseUrl = canvas.toDataURL('image/png');
  return cachedNoiseUrl;
}

export default function GrainOverlay() {
  const [noiseUrl, setNoiseUrl] = useState<string>(() => cachedNoiseUrl ?? '');

  useEffect(() => {
    if (!noiseUrl) {
      setNoiseUrl(getNoiseTileUrl());
    }
  }, [noiseUrl]);

  if (!noiseUrl) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999]"
      style={{
        opacity: 0.038,
        backgroundImage: `url("${noiseUrl}")`,
        backgroundSize: '128px 128px',
        contain: 'strict',
      }}
    />
  );
}
