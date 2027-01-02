import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { COLLEGE_LOGO_URL } from '../../data/catalogs';

interface ConstellationNode {
  label: string;
  left: string;
  top: string;
  angleDeg: number;
  delayMs: number;
}

const NODES: ConstellationNode[] = [
  { label: 'Medical', left: '50%', top: '7%', angleDeg: -90, delayMs: 0 },
  { label: 'University', left: '87%', top: '28.5%', angleDeg: -30, delayMs: 130 },
  { label: 'Engineering', left: '87%', top: '71.5%', angleDeg: 30, delayMs: 260 },
  { label: 'Stories', left: '50%', top: '93%', angleDeg: 90, delayMs: 390 },
  { label: 'Top Merit', left: '13%', top: '71.5%', angleDeg: 150, delayMs: 520 },
  { label: 'Posters', left: '13%', top: '28.5%', angleDeg: -150, delayMs: 650 },
];

const STATUS_MESSAGES = [
  'Gathering stories…',
  'Finding top merits…',
  'Loading achievers…',
  'Almost there…',
];

const MIN_DISPLAY_MS = 250;
const EXIT_DURATION_MS = 300;

export function HomePreloader() {
  const location = useLocation();
  const { reducedMotion, homeHeroReady, markPreloaderDone } = useApp();

  // Only show once on initial load when starting at the Home page ('/')
  const [shouldRun] = useState(() => location.pathname === '/');
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>(
    shouldRun ? 'loading' : 'done'
  );
  const [progress, setProgress] = useState(12);
  const [statusIndex, setStatusIndex] = useState(0);

  const startTimeRef = useRef<number>(Date.now());
  const exitingRef = useRef(false);

  // If preloader does not run (non-home entry), immediately mark done so nothing waits
  useEffect(() => {
    if (!shouldRun) {
      markPreloaderDone();
    }
  }, [shouldRun, markPreloaderDone]);

  // Eased progress ticker every 150ms: 14 + 78 * (1 - e^(-ms/6500)), starting at 12%
  useEffect(() => {
    if (phase !== 'loading') return;

    const progressTimer = window.setInterval(() => {
      const ms = Date.now() - startTimeRef.current;
      const eased = 14 + 78 * (1 - Math.exp(-ms / 6500));
      setProgress((prev) => Math.max(prev, Math.min(92, Math.round(eased))));
    }, 150);

    const statusTimer = window.setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 1500);

    return () => {
      window.clearInterval(progressTimer);
      window.clearInterval(statusTimer);
    };
  }, [phase]);

  // Exit once the minimum display time has elapsed and HomePage content is mounted
  // (with a 15s safety cap so offline/blocked networks never hang forever)
  useEffect(() => {
    if (phase !== 'loading' || exitingRef.current) return;

    const triggerExit = () => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      setProgress(100);
      setPhase('exiting');
      // Start HomePage fade-in + 8px rise immediately underneath the fading loader
      // so the loaded content is already visible the moment the loader clears.
      markPreloaderDone();
    };

    if (homeHeroReady) {
      const elapsed = Date.now() - startTimeRef.current;
      const waitMs = Math.max(0, MIN_DISPLAY_MS - elapsed);
      const beginExitTimer = window.setTimeout(triggerExit, waitMs);
      return () => {
        window.clearTimeout(beginExitTimer);
      };
    }

    const safetyTimer = window.setTimeout(triggerExit, 15000);
    return () => {
      window.clearTimeout(safetyTimer);
    };
  }, [phase, homeHeroReady, markPreloaderDone]);

  // Dedicated unmount timer so switching phase -> 'exiting' never cancels it
  useEffect(() => {
    if (phase !== 'exiting') return;
    const unmountTimer = window.setTimeout(() => {
      setPhase('done');
    }, EXIT_DURATION_MS);
    return () => {
      window.clearTimeout(unmountTimer);
    };
  }, [phase]);

  // Lock body scroll only while the preloader is actively covering the page
  useEffect(() => {
    if (phase !== 'loading') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  if (phase === 'done') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      className={`gsc-preloader fixed inset-0 z-[120] flex flex-col items-center justify-center px-6 ${
        isExiting ? 'gsc-preloader-exit' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-busy={!isExiting}
    >
      {/* Square Constellation */}
      <div
        className={`gsc-constellation ${
          isExiting && !reducedMotion ? 'gsc-constellation-exit' : ''
        }`}
      >
        {/* Rotating spokes + dots + upright labels */}
        <div className="gsc-constellation-orbit" aria-hidden="true">
          {/* 6 spokes from centre (50%, 50%) to dot radius (43%) */}
          {NODES.map((node) => (
            <div
              key={`line-${node.label}`}
              className="gsc-spoke-anchor"
              style={
                {
                  '--spoke-angle': `${node.angleDeg}deg`,
                  '--spoke-delay': `${node.delayMs}ms`,
                  '--pulse-delay': `${600 + node.delayMs}ms`,
                } as CSSProperties
              }
            >
              <span className="gsc-spoke-line" />
              <span className="gsc-spoke-pulse-track">
                <span className="gsc-spoke-pulse" />
              </span>
            </div>
          ))}

          {/* 6 glowing 8px dots + counter-rotating upright labels */}
          {NODES.map((node) => (
            <div
              key={node.label}
              className="gsc-node"
              style={{ left: node.left, top: node.top }}
            >
              <span className="gsc-node-dot" />
              <span className="gsc-node-label">{node.label}</span>
            </div>
          ))}
        </div>

        {/* Center 132px area with rings and 80px logo */}
        <div className="gsc-center-stage">
          <span className="gsc-ring-dashed" aria-hidden="true" />
          <span className="gsc-ring-solid" aria-hidden="true" />
          <img
            src={COLLEGE_LOGO_URL}
            alt="Government Science College logo"
            width={80}
            height={80}
            loading="eager"
            decoding="sync"
            className="relative z-10 h-20 w-20 object-contain"
          />
        </div>
      </div>

      {/* Status text + 3px glowing progress bar + tagline */}
      <div className="mt-8 w-full max-w-[240px] flex flex-col items-center gap-3 text-center">
        <p className="min-h-[1.25rem] text-xs font-medium tracking-wide text-[#D3BCFF]">
          {STATUS_MESSAGES[statusIndex]}
        </p>

        <div className="w-full space-y-1.5">
          <div
            className="relative h-[3px] w-full overflow-hidden rounded-full bg-[#B794F6]/20"
            role="progressbar"
            aria-label="Loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="gsc-progress-fill h-full rounded-full"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <p className="text-[11px] font-semibold tabular-nums text-[#D3BCFF]/90">
            {progress}%
          </p>
        </div>

        <p className="pt-1 text-[10px] font-medium uppercase tracking-[0.26em] text-[#B794F6]/85">
          LEARN • ACHIEVE • INSPIRE
        </p>
      </div>
    </div>
  );
}
