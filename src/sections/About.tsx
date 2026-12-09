import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';

interface CodeToken {
  text: string;
  color: string;
}

const CODE_LINES: CodeToken[][] = [
  [{ text: '// alexander_profile.ts', color: 'rgba(0, 255, 65, 0.42)' }],
  [
    { text: 'export const ', color: '#ff79c6' },
    { text: 'alexander', color: '#00ff41' },
    { text: ' = {', color: '#e2e8f0' },
  ],
  [
    { text: '  role', color: '#7ee8fa' },
    { text: ': ', color: '#94a3b8' },
    { text: '"Full-Stack Developer & Game Dev"', color: '#f1fa8c' },
    { text: ',', color: '#94a3b8' },
  ],
  [
    { text: '  education', color: '#7ee8fa' },
    { text: ': ', color: '#94a3b8' },
    { text: '"Cybersecurity Student"', color: '#f1fa8c' },
    { text: ',', color: '#94a3b8' },
  ],
  [
    { text: '  passions', color: '#7ee8fa' },
    { text: ': [', color: '#94a3b8' },
    { text: '"Clean Code"', color: '#00ff41' },
    { text: ', ', color: '#94a3b8' },
    { text: '"3D Web"', color: '#00ff41' },
    { text: ', ', color: '#94a3b8' },
    { text: '"Ethical Hacking"', color: '#00ff41' },
    { text: '],', color: '#94a3b8' },
  ],
  [
    { text: '  about', color: '#7ee8fa' },
    { text: ':', color: '#94a3b8' },
  ],
  [
    { text: '    "Construyo sistemas Full-Stack, videojuegos 2D/3D y"', color: '#b0e0e6' },
  ],
  [
    { text: '    + " herramientas de ciberseguridad orientadas a código limpio."', color: '#b0e0e6' },
  ],
  [{ text: '};', color: '#e2e8f0' }],
];

const TOTAL_CHARS = CODE_LINES.reduce(
  (acc, line, idx) =>
    acc + line.reduce((s, tok) => s + tok.text.length, 0) + (idx < CODE_LINES.length - 1 ? 1 : 0),
  0
);

export default function About() {
  const [hasEntered, setHasEntered] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);

  useEffect(() => {
    if (!hasEntered) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setCharCount(TOTAL_CHARS);
      return;
    }

    setCharCount(0);
    let current = 0;
    const interval = window.setInterval(() => {
      current += 2;
      if (current >= TOTAL_CHARS) {
        setCharCount(TOTAL_CHARS);
        window.clearInterval(interval);
      } else {
        setCharCount(current);
      }
    }, 24);

    return () => window.clearInterval(interval);
  }, [hasEntered, replayNonce]);

  const isTypingComplete = charCount >= TOTAL_CHARS;

  const renderedLines = useMemo(() => {
    let remaining = charCount;
    const out: { lineIdx: number; tokens: CodeToken[]; showCursor: boolean }[] = [];

    for (let i = 0; i < CODE_LINES.length; i++) {
      const line = CODE_LINES[i];
      const lineLen = line.reduce((acc, tok) => acc + tok.text.length, 0);

      if (remaining <= 0 && i > 0) break;

      const slicedTokens: CodeToken[] = [];
      let lineRemaining = Math.min(remaining, lineLen);

      for (const tok of line) {
        if (lineRemaining <= 0) break;
        const take = Math.min(lineRemaining, tok.text.length);
        slicedTokens.push({ text: tok.text.slice(0, take), color: tok.color });
        lineRemaining -= take;
      }

      const isCurrentActiveLine = remaining <= lineLen;
      out.push({
        lineIdx: i,
        tokens: slicedTokens,
        showCursor: isCurrentActiveLine && !isTypingComplete,
      });

      remaining -= lineLen + 1;
    }

    if (out.length === 0) {
      out.push({ lineIdx: 0, tokens: [], showCursor: true });
    } else if (isTypingComplete) {
      out[out.length - 1].showCursor = true;
    }

    return out;
  }, [charCount, isTypingComplete]);

  const handleReplay = () => {
    setHasEntered(true);
    setReplayNonce((n) => n + 1);
  };

  return (
    <section
      id="about"
      className="relative py-24 sm:py-32 px-5 sm:px-8 overflow-hidden bg-[#050607]"
    >
      <style>{`
        @keyframes cursorBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
      `}</style>

      <div className="relative z-10 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mb-12 sm:mb-14"
        >
          <div className="flex items-center gap-4 mb-6">
            <span
              className="font-mono text-xs uppercase tracking-[0.3em]"
              style={{ color: 'rgba(0, 255, 65, 0.75)' }}
            >
              01
            </span>
            <div
              className="h-px flex-1"
              style={{
                background: 'linear-gradient(90deg, rgba(0, 255, 65, 0.35), rgba(176, 224, 230, 0.1))',
              }}
            />
            <span
              className="font-body text-xs uppercase tracking-[0.3em]"
              style={{ color: 'rgba(176, 224, 230, 0.7)' }}
            >
              Sobre mí
            </span>
          </div>

          <h2
            className="font-display font-bold leading-tight"
            style={{ fontSize: 'clamp(2.2rem, 4.8vw, 3.8rem)', color: '#ffffff' }}
          >
            Sobre{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #00ff41 0%, #B0E0E6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              mí
            </span>
          </h2>
        </motion.div>

        {/* Centered VS Code Terminal Card (clean, fast, zero 3D overhead) */}
        <motion.div
          className="w-full max-w-full min-w-0"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          onViewportEnter={() => setHasEntered(true)}
        >
          <div
            className="relative w-full max-w-full rounded-xl overflow-hidden border"
            style={{
              backgroundColor: '#070a0d',
              borderColor: 'rgba(0, 255, 65, 0.22)',
              boxShadow:
                '0 0 36px rgba(0, 255, 65, 0.06), 0 24px 48px -14px rgba(0, 0, 0, 0.85)',
            }}
          >
            {/* Titlebar */}
            <div
              className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b"
              style={{
                backgroundColor: 'rgba(13, 19, 24, 0.95)',
                borderColor: 'rgba(176, 224, 230, 0.12)',
              }}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#ff5f56]" />
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#ffbd2e]" />
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#27c93f]" />
              </div>

              <div className="flex items-center justify-center gap-1.5 sm:gap-2 font-mono text-[11px] sm:text-xs min-w-0">
                <span
                  className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold shrink-0"
                  style={{ backgroundColor: 'rgba(49, 120, 198, 0.22)', color: '#60a5fa' }}
                >
                  TS
                </span>
                <span className="text-white/85 tracking-wide truncate">alexander_profile.ts</span>
              </div>

              <button
                type="button"
                onClick={handleReplay}
                title="Repetir animación de código"
                aria-label="Repetir animación de máquina de escribir"
                className="shrink-0 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2 py-1 rounded border border-[#00ff41]/25 text-[#00ff41]/80 hover:text-[#00ff41] hover:border-[#00ff41]/60 transition-colors"
              >
                <RotateCcw size={11} />
                <span className="hidden sm:inline">Replay</span>
              </button>
            </div>

            {/* Editor Tab */}
            <div
              className="flex items-center justify-between gap-2 px-3 sm:px-4 py-1.5 border-b font-mono text-[10px] sm:text-[11px]"
              style={{
                backgroundColor: 'rgba(0, 255, 65, 0.02)',
                borderColor: 'rgba(0, 255, 65, 0.08)',
              }}
            >
              <span className="text-[#00ff41]/70 truncate min-w-0">
                src/identity/alexander_profile.ts
              </span>
              <span className="shrink-0 text-[9px] sm:text-[10px] uppercase tracking-wider text-[#B0E0E6]/65">
                {isTypingComplete ? 'Ready' : 'Typing...'}
              </span>
            </div>

            {/* Code Body */}
            <div className="relative p-4 sm:p-6 md:p-7 font-mono text-xs sm:text-sm leading-6 sm:leading-7 overflow-x-auto min-h-[260px] sm:min-h-[292px]">
              {renderedLines.map((line) => (
                <div key={line.lineIdx} className="flex items-start min-w-0">
                  <span
                    className="select-none text-right pr-3 sm:pr-4 shrink-0 w-7 sm:w-9 text-[10px] sm:text-xs"
                    style={{ color: 'rgba(176, 224, 230, 0.25)' }}
                  >
                    {line.lineIdx + 1}
                  </span>
                  <span className="flex-1 min-w-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                    {line.tokens.map((tok, tIdx) => (
                      <span key={tIdx} style={{ color: tok.color }}>
                        {tok.text}
                      </span>
                    ))}
                    {line.showCursor && (
                      <span
                        aria-hidden="true"
                        className="inline-block w-1.5 sm:w-2 h-3.5 sm:h-4 ml-0.5 align-middle"
                        style={{
                          backgroundColor: '#00ff41',
                          animation: 'cursorBlink 0.9s step-end infinite',
                        }}
                      />
                    )}
                  </span>
                </div>
              ))}
            </div>

            {/* Status Bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-t font-mono text-[9px] sm:text-[10px] tracking-wider uppercase"
              style={{
                backgroundColor: 'rgba(13, 19, 24, 0.9)',
                borderColor: 'rgba(176, 224, 230, 0.1)',
                color: 'rgba(176, 224, 230, 0.45)',
              }}
            >
              <div className="flex items-center gap-3">
                <span className="text-[#00ff41]/80">main*</span>
                <span>UTF-8</span>
                <span className="hidden sm:inline">TypeScript</span>
              </div>
              <div className="flex items-center gap-3">
                <span>Ln {renderedLines.length}, Col 1</span>
                <span className="text-[#B0E0E6]/75">SEC-MODE</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
