interface BrandCubeLogoProps {
  size?: 'sm' | 'lg';
  speed?: 'fast' | 'slow';
}

export default function BrandCubeLogo({
  size = 'lg',
  speed = 'fast',
}: BrandCubeLogoProps) {
  const isSmall = size === 'sm';
  const dim = isSmall ? 36 : 56;
  const depth = dim / 2;
  const duration = speed === 'slow' ? '7.5s' : '2.5s';

  const faces = [
    `translateZ(${depth}px)`,
    `rotateY(180deg) translateZ(${depth}px)`,
    `rotateY(90deg) translateZ(${depth}px)`,
    `rotateY(-90deg) translateZ(${depth}px)`,
    `rotateX(90deg) translateZ(${depth}px)`,
    `rotateX(-90deg) translateZ(${depth}px)`,
  ];

  return (
    <div
      className="brand-cube-wrap"
      style={{
        width: `${dim}px`,
        height: `${dim}px`,
        perspective: isSmall ? '180px' : '260px',
      }}
      aria-hidden="true"
    >
      <style>{`
        @keyframes brandCubeSpin {
          0%   { transform: rotateX(-18deg) rotateY(0deg); }
          50%  { transform: rotateX(18deg) rotateY(180deg); }
          100% { transform: rotateX(-18deg) rotateY(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .brand-cube-inner {
            animation: none !important;
            transform: rotateX(-18deg) rotateY(32deg) !important;
          }
        }
      `}</style>
      <div
        className="brand-cube-inner relative w-full h-full"
        style={{
          transformStyle: 'preserve-3d',
          animation: `brandCubeSpin ${duration} cubic-bezier(0.4, 0, 0.2, 1) infinite`,
        }}
      >
        {faces.map((tr, i) => (
          <div
            key={i}
            className={`absolute inset-0 grid place-items-center font-mono font-semibold text-[#2DD4BF] select-none ${
              isSmall ? 'rounded-[6px] text-[10px]' : 'rounded-lg text-sm'
            }`}
            style={{
              border: isSmall
                ? '1.25px solid rgba(45, 212, 191, 0.65)'
                : '1.5px solid rgba(45, 212, 191, 0.55)',
              background: isSmall
                ? 'rgba(5, 10, 12, 0.72)'
                : 'rgba(45, 212, 191, 0.06)',
              boxShadow: isSmall
                ? '0 0 14px rgba(45, 212, 191, 0.18) inset'
                : '0 0 22px rgba(45, 212, 191, 0.14) inset',
              transform: tr,
            }}
          >
            &lt;/&gt;
          </div>
        ))}
      </div>
    </div>
  );
}
