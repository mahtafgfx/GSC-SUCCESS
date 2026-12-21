import { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  hue: number;
}

export function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = useApp();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let isMobile = false;
    let stars: Star[] = [];
    let lastDraw = 0;
    let hidden = typeof document !== 'undefined' && document.hidden;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep star count minimal on mobile for smooth 60fps scrolling
      const count = isMobile
        ? Math.min(24, Math.max(16, Math.floor((width * height) / 26000)))
        : Math.min(54, Math.max(28, Math.floor((width * height) / 24000)));

      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.25 + 0.45,
        alpha: Math.random() * 0.48 + 0.18,
        speed: Math.random() * 0.0009 + 0.00035,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.35 ? 265 : 282,
      }));
    };

    const renderFrame = (time: number, staticDraw: boolean) => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        const twinkle = staticDraw ? 1 : 0.68 + 0.32 * Math.sin(time * s.speed + s.phase);
        const a = s.alpha * twinkle;
        ctx.fillStyle = `hsla(${s.hue}, 82%, 86%, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      if (hidden || reducedMotion || isMobile) {
        rafId = 0;
        return;
      }
      // Throttle twinkle to ~24fps on desktop so main thread stays virtually idle
      if (time - lastDraw >= 42) {
        lastDraw = time;
        renderFrame(time, false);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startOrStop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderFrame(0, reducedMotion || isMobile);
      if (!hidden && !reducedMotion && !isMobile) {
        lastDraw = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibility = () => {
      hidden = document.hidden;
      startOrStop();
    };

    resize();
    startOrStop();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Lightweight radial gradients replacing costly blur-[130px] GPU filters */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 22% 10%, rgba(106, 63, 181, 0.24), transparent 72%), radial-gradient(ellipse 45% 40% at 88% 36%, rgba(61, 29, 115, 0.22), transparent 70%)',
        }}
      />
      <canvas ref={canvasRef} className="h-full w-full opacity-80" />
    </div>
  );
}
