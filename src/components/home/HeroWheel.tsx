import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Image as ImageIcon,
  Info,
  PenLine,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CollegeLogo } from '../ui/CollegeLogo';

interface WheelItem {
  id: string;
  labelLines: string[];
  labelLinesBn: string[];
  title: string;
  titleBn: string;
  desc: string;
  descBn: string;
  to: string;
  Icon: typeof PenLine;
}

const WHEEL_ITEMS: WheelItem[] = [
  {
    id: 'share',
    labelLines: ['Share', 'Story'],
    labelLinesBn: ['গল্প', 'জমা দিন'],
    title: 'Share Story',
    titleBn: 'গল্প জমা দিন',
    desc: 'Submit your admission achievement to inspire juniors.',
    descBn: 'আপনার ভর্তি সাফল্যের গল্প জমা দিয়ে জুনিয়রদের অনুপ্রাণিত করুন।',
    to: '/submit',
    Icon: PenLine,
  },
  {
    id: 'stories',
    labelLines: ['All', 'Stories'],
    labelLinesBn: ['সকল', 'গল্প'],
    title: 'All Stories',
    titleBn: 'সকল গল্প',
    desc: 'Browse verified Medical, University & Engineering achievers.',
    descBn: 'মেডিকেল, বিশ্ববিদ্যালয় ও ইঞ্জিনিয়ারিংয়ের সফল শিক্ষার্থীদের গল্প দেখুন।',
    to: '/stories',
    Icon: BookOpen,
  },
  {
    id: 'merit',
    labelLines: ['Top', 'Merit'],
    labelLinesBn: ['শীর্ষ', 'মেধাক্রম'],
    title: 'Top Merit',
    titleBn: 'শীর্ষ মেধাক্রম',
    desc: 'Discover top-ranked students sorted by merit position.',
    descBn: 'মেধাক্রম অনুযায়ী সাজানো শীর্ষ সফল শিক্ষার্থীদের দেখুন।',
    to: '/stories?sort=merit',
    Icon: Award,
  },
  {
    id: 'posters',
    labelLines: ['Posters'],
    labelLinesBn: ['পোস্টার'],
    title: 'Posters',
    titleBn: 'পোস্টার',
    desc: 'Create crisp 2× shareable celebration posters in seconds.',
    descBn: 'মুহূর্তেই শেয়ারযোগ্য ২× মানের অভিনন্দন পোস্টার তৈরি করুন।',
    to: '/poster',
    Icon: ImageIcon,
  },
  {
    id: 'stats',
    labelLines: ['Statistics'],
    labelLinesBn: ['পরিসংখ্যান'],
    title: 'Statistics',
    titleBn: 'পরিসংখ্যান',
    desc: 'Explore yearly trends, category share & top institutions.',
    descBn: 'বছরভিত্তিক ফলাফল, বিভাগীয় হার ও শীর্ষ প্রতিষ্ঠান দেখুন।',
    to: '/statistics',
    Icon: BarChart3,
  },
  {
    id: 'about',
    labelLines: ['About'],
    labelLinesBn: ['আমাদের', 'সম্পর্কে'],
    title: 'About',
    titleBn: 'আমাদের সম্পর্কে',
    desc: 'Learn about this archive curated by GSCITC.',
    descBn: 'জিএসসিআইটিসি পরিচালিত এই আর্কাইভ সম্পর্কে জানুন।',
    to: '/about',
    Icon: Info,
  },
];

// Exact 600x600 SVG geometry requested
const VIEW_SIZE = 600;
const CX = VIEW_SIZE / 2; // 300
const CY = VIEW_SIZE / 2; // 300
const OUTER_R = 270;
const INNER_R = 125;
const LABEL_R = 198;
const GAP_DEG = 4;
const SLICE_COUNT = WHEEL_ITEMS.length;
const SLICE_STEP = 360 / SLICE_COUNT; // 60°

function polar(r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

function buildAnnularSlicePath(centerDeg: number) {
  const startDeg = centerDeg - SLICE_STEP / 2 + GAP_DEG / 2;
  const endDeg = centerDeg + SLICE_STEP / 2 - GAP_DEG / 2;
  const p1 = polar(OUTER_R, startDeg);
  const p2 = polar(OUTER_R, endDeg);
  const p3 = polar(INNER_R, endDeg);
  const p4 = polar(INNER_R, startDeg);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${OUTER_R} ${OUTER_R} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${INNER_R} ${INNER_R} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function HeroWheel() {
  const { lang, reducedMotion } = useApp();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Single atomic state guarantees active index and rotation angle NEVER desync (even in StrictMode)
  const [wheel, setWheel] = useState({ index: 0, angle: 0 });
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  const goToIndex = useCallback((targetIdx: number) => {
    const normalized = ((targetIdx % SLICE_COUNT) + SLICE_COUNT) % SLICE_COUNT;
    setWheel((prev) => {
      if (prev.index === normalized) return prev;
      let delta = normalized - prev.index;
      if (delta > SLICE_COUNT / 2) delta -= SLICE_COUNT;
      if (delta < -SLICE_COUNT / 2) delta += SLICE_COUNT;
      return {
        index: normalized,
        angle: prev.angle - delta * SLICE_STEP,
      };
    });
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    setWheel((prev) => ({
      index: (prev.index + dir + SLICE_COUNT) % SLICE_COUNT,
      angle: prev.angle - dir * SLICE_STEP,
    }));
  }, []);

  // Track offscreen state
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Track tab visibility
  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Auto-rotate every 4.5s (pauses on hover, focus, off-screen, hidden tab, or reduced motion)
  useEffect(() => {
    if (paused || !inView || !tabVisible || reducedMotion) return;
    const timer = window.setInterval(() => step(1), 4500);
    return () => window.clearInterval(timer);
  }, [paused, inView, tabVisible, reducedMotion, step]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      step(-1);
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const dx = endX - startX;
    if (Math.abs(dx) > 34) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const activeItem = WHEEL_ITEMS[wheel.index];
  const springTransition = reducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 120, damping: 18, mass: 0.9 };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Interactive navigation wheel"
      className="mx-auto flex w-full flex-col items-center gap-4 sm:gap-5 lg:gap-3 outline-none focus-visible:ring-2 focus-visible:ring-[#D3BCFF] rounded-3xl"
    >
      {/* Square wheel container: 92% width (up to 420px) on mobile unchanged; 440–460px on desktop */}
      <div className="relative aspect-square w-[92vw] max-w-[420px] sm:max-w-[440px] lg:w-[clamp(420px,31vw,460px)] lg:max-w-[460px] xl:w-[clamp(440px,31vw,460px)] xl:max-w-[460px] select-none">
        {/* Layer 1: Static ambient glow + dotted outer ring + right-side triangle pointer */}
        <svg
          viewBox="0 0 600 600"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="gscWheelAmbient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(183,148,246,0.34)" />
              <stop offset="68%" stopColor="rgba(106,63,181,0.16)" />
              <stop offset="100%" stopColor="rgba(16,6,34,0)" />
            </radialGradient>
          </defs>
          <circle cx="300" cy="300" r="292" fill="url(#gscWheelAmbient)" />
          <circle
            cx="300"
            cy="300"
            r="282"
            fill="none"
            stroke="rgba(211,188,255,0.46)"
            strokeWidth="2.5"
            strokeDasharray="3 12"
            strokeLinecap="round"
          />
          {/* Triangle pointer fixed on the right side (3 o'clock / 0 deg) */}
          <polygon
            points="573,300 598,284 598,316"
            fill="#F5C542"
            stroke="#100622"
            strokeWidth="2"
          />
        </svg>

        {/* Layer 2: Hardware-accelerated HTML rotating disc (guaranteed exact center origin in all browsers) */}
        <motion.div
          animate={{ rotate: wheel.angle }}
          transition={springTransition}
          className="absolute inset-0 origin-center will-change-transform"
        >
          {/* 6 SVG annular slices (outer 270, inner 125, 4° gaps) */}
          <svg
            viewBox="0 0 600 600"
            className="h-full w-full"
            role="group"
            aria-label="Explore sections"
          >
            <defs>
              <linearGradient id="gscWheelActiveSlice" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#D3BCFF" />
                <stop offset="100%" stopColor="#9061E0" />
              </linearGradient>
            </defs>
            {WHEEL_ITEMS.map((item, idx) => {
              const isActive = idx === wheel.index;
              const centerDeg = idx * SLICE_STEP;
              return (
                <path
                  key={item.id}
                  d={buildAnnularSlicePath(centerDeg)}
                  fill={
                    isActive
                      ? 'url(#gscWheelActiveSlice)'
                      : 'rgba(78, 40, 140, 0.72)'
                  }
                  stroke={
                    isActive
                      ? '#FFFFFF'
                      : 'rgba(211, 188, 255, 0.38)'
                  }
                  strokeWidth={isActive ? 2.5 : 1.5}
                  className="cursor-pointer transition-colors duration-200 hover:brightness-110"
                  onClick={() => {
                    if (isActive) navigate(item.to);
                    else goToIndex(idx);
                  }}
                />
              );
            })}
          </svg>

          {/* True-pixel HTML icons & bold white labels at exact radius 198/600 = 33%, counter-rotated upright */}
          {WHEEL_ITEMS.map((item, idx) => {
            const isActive = idx === wheel.index;
            const centerDeg = idx * SLICE_STEP;
            const rad = (centerDeg * Math.PI) / 180;
            const leftPct = 50 + (LABEL_R / VIEW_SIZE) * 100 * Math.cos(rad);
            const topPct = 50 + (LABEL_R / VIEW_SIZE) * 100 * Math.sin(rad);
            const IconComp = item.Icon;
            const lines = lang === 'bn' ? item.labelLinesBn : item.labelLines;

            return (
              <div
                key={`label-${item.id}`}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                <motion.div
                  animate={{ rotate: -wheel.angle }}
                  transition={springTransition}
                  className="will-change-transform"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isActive) navigate(item.to);
                      else goToIndex(idx);
                    }}
                    aria-label={`${lang === 'bn' ? item.titleBn : item.title}${isActive ? ' (open)' : ''}`}
                    className="pointer-events-auto flex flex-col items-center justify-center gap-1 text-center cursor-pointer rounded-xl px-1.5 py-1 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <IconComp
                      className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow-[0_2px_6px_rgba(12,3,28,0.85)]"
                      strokeWidth={2.2}
                    />
                    <span className="text-[12px] sm:text-[15px] font-bold leading-[1.12] text-white [text-shadow:0_2px_8px_rgba(12,3,28,0.92),0_1px_2px_rgba(12,3,28,0.95)] whitespace-nowrap">
                      {lines.map((line, i) => (
                        <span key={i} className="block">
                          {line}
                        </span>
                      ))}
                    </span>
                  </button>
                </motion.div>
              </div>
            );
          })}
        </motion.div>

        {/* Layer 3: Glowing static center hub with ~140/600 (23.3%) College Logo */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-[35%] w-[35%] items-center justify-center rounded-full border-2 border-[#D3BCFF]/60 bg-[#14062B] shadow-[0_0_40px_rgba(183,148,246,0.5),inset_0_0_24px_rgba(144,97,224,0.3)]">
            <div className="h-[67%] w-[67%] flex items-center justify-center">
              <CollegeLogo className="h-full w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Active slice details below wheel */}
      <div className="w-full max-w-[440px] space-y-3 lg:space-y-2 text-center px-2">
        <div className="min-h-[66px] lg:min-h-[56px] space-y-1">
          <h2 className="text-[22px] font-bold leading-snug text-[#F5F0FF]">
            {lang === 'bn' ? activeItem.titleBn : activeItem.title}
          </h2>
          <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#CFC0EE]">
            {lang === 'bn' ? activeItem.descBn : activeItem.desc}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous section"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D3BCFF]/35 bg-[#1D0C3D]/90 text-[#F5F0FF] shadow-[0_0_18px_-6px_rgba(183,148,246,0.5)] hover:bg-[#2E145C] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <Link
            to={activeItem.to}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-7 py-2.5 text-sm font-bold text-[#14062B] shadow-[0_0_26px_-4px_rgba(183,148,246,0.75)] hover:from-[#DFCEFF] hover:to-[#A47BF0] transition-all whitespace-nowrap"
          >
            <span>{lang === 'bn' ? 'দেখুন' : 'Explore'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next section"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D3BCFF]/35 bg-[#1D0C3D]/90 text-[#F5F0FF] shadow-[0_0_18px_-6px_rgba(183,148,246,0.5)] hover:bg-[#2E145C] transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
