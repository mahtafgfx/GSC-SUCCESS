import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowUp, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCopy } from '../../data/i18n';



export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  return (
    <motion.div
      className="pointer-events-none fixed top-0 left-0 right-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-[#6A3FB5] via-[#B794F6] to-[#D3BCFF]"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}

export function CustomCursor() {
  const { reducedMotion } = useApp();
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }
    const fineHover = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    setEnabled(fineHover);
    if (!fineHover) return;

    let rafId = 0;
    let mx = -100;
    let my = -100;
    let hovering = false;

    const flush = () => {
      rafId = 0;
      const el = cursorRef.current;
      if (!el) return;
      const size = hovering ? 1.55 : 1;
      el.style.transform = `translate3d(${mx - 11}px, ${my - 11}px, 0) scale(${size})`;
      el.style.opacity = hovering ? '1' : '0.75';
    };

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      const target = e.target as HTMLElement | null;
      hovering = Boolean(target?.closest('a, button, input, select, textarea, [role="button"], [role="tab"]'));
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    const onLeave = () => {
      if (cursorRef.current) cursorRef.current.style.opacity = '0';
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      className="pointer-events-none fixed top-0 left-0 z-[100] hidden lg:block h-[22px] w-[22px] rounded-full border border-[#D3BCFF]/60 bg-[#B794F6]/10 opacity-0 transition-opacity duration-150"
      style={{ transform: 'translate3d(-100px, -100px, 0)' }}
      aria-hidden="true"
    />
  );
}

export function BackToTopButton() {
  const { lang } = useApp();
  const t = getCopy(lang);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-5 right-5 z-[60] flex h-11 w-11 items-center justify-center rounded-full border border-[#B794F6]/35 bg-[#1A0B33]/85 text-[#D3BCFF] backdrop-blur-md shadow-lg hover:bg-[#2A1450] hover:border-[#D3BCFF]/60 transition-colors"
          aria-label={t.common.backToTop}
          title={t.common.backToTop}
        >
          <ArrowUp className="h-4 w-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useApp();
  return (
    <div
      className="fixed bottom-5 left-5 z-[110] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="glass-surface-strong rounded-xl px-4 py-3 shadow-2xl flex items-start gap-3"
          >
            {toast.tone === 'success' && (
              <CheckCircle2 className="h-4 w-4 text-[#D3BCFF] shrink-0 mt-0.5" />
            )}
            {toast.tone === 'error' && (
              <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
            )}
            {toast.tone === 'info' && (
              <Info className="h-4 w-4 text-[#B794F6] shrink-0 mt-0.5" />
            )}
            <p className="text-sm text-[#F5F0FF] flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#9884BF] hover:text-[#F5F0FF] p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
