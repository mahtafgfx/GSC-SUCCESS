import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getCopy } from '../../data/i18n';
import { CollegeLogo } from '../ui/CollegeLogo';

export function Navbar() {
  const { lang, toggleLang, reducedMotion, toggleReducedMotion } = useApp();
  const t = getCopy(lang);
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setCompact(y > 28);
      if (y <= 110) {
        setHidden(false);
      } else if (y > lastScrollY.current + 6) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const isHidden = hidden && !open;
    const offset = isHidden ? '12px' : compact ? '78px' : '86px';
    document.documentElement.style.setProperty('--nav-sticky-top', offset);
  }, [hidden, compact, open]);

  useEffect(() => {
    return () => {
      document.documentElement.style.removeProperty('--nav-sticky-top');
    };
  }, []);

  const navItems = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/stories', label: t.nav.stories, end: false },
    { to: '/advices', label: t.nav.advices, end: false },
    { to: '/poster', label: t.nav.poster, end: false },
    { to: '/statistics', label: t.nav.stats, end: false },
    { to: '/about', label: t.nav.about, end: false },
  ];

  const isRouteActive = (to: string, end: boolean) => {
    if (end) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <header
      className={`fixed top-4 left-1/2 z-50 w-[calc(100%-24px)] max-w-[1100px] -translate-x-1/2 transition-transform duration-300 ease-out ${
        hidden && !open ? '-translate-y-[150%]' : 'translate-y-0'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-full border border-[#D3BCFF]/28 bg-[#16082E]/86 backdrop-blur-xl shadow-[0_14px_44px_-10px_rgba(144,97,224,0.58),0_0_0_1px_rgba(211,188,255,0.08)] transition-all duration-200 ${
          compact ? 'px-3 py-1.5 sm:px-4' : 'px-3.5 py-2 sm:px-5'
        }`}
      >
        {/* Left: round logo + short name "GSC Success" */}
        <Link
          to="/"
          className="flex min-h-[40px] items-center gap-2.5 text-[#F5F0FF] whitespace-nowrap shrink-0 focus-visible:rounded-full"
          aria-label={t.brandFull}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#B794F6]/25 bg-[#200D3F]">
            <CollegeLogo className="h-7 w-7" />
          </span>
          <span className="text-sm font-bold tracking-tight sm:text-[15px]">
            GSC Success
          </span>
        </Link>

        {/* Centre: desktop links with sliding pill behind active link */}
        <nav
          className="hidden min-[901px]:flex items-center gap-1 rounded-full bg-[#1F0C3E]/55 p-1"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const active = isRouteActive(item.to, item.end);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#F5F0FF]' : 'text-[#C6B6E8] hover:text-[#F5F0FF]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-[#6A3FB5]/75 ring-1 ring-[#D3BCFF]/35"
                  />
                )}
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right: single "Share story" action + mobile menu button */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/submit"
            className="hidden min-[901px]:inline-flex min-h-[40px] items-center justify-center rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-5 py-1.5 text-sm font-bold text-[#14062B] shadow-[0_0_22px_-4px_rgba(183,148,246,0.72)] whitespace-nowrap shrink-0 hover:from-[#DFCEFF] hover:to-[#A47BF0] transition-all"
          >
            {lang === 'bn' ? 'গল্প জমা দিন' : 'Share story'}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex min-[901px]:hidden h-11 w-11 items-center justify-center rounded-full border border-[#B794F6]/25 bg-[#1E0C3D]/80 text-[#F5F0FF] hover:bg-[#2A1450] transition-colors"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Rounded Mobile Dropdown Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="min-[901px]:hidden mt-2 overflow-hidden rounded-3xl border border-[#B794F6]/24 bg-[#14062B]/96 backdrop-blur-xl shadow-[0_20px_50px_-14px_rgba(10,3,26,0.9)]"
          >
            <nav className="flex flex-col gap-1 p-3">
              {navItems.map((item) => {
                const active = isRouteActive(item.to, item.end);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={`flex min-h-[44px] items-center rounded-2xl px-4 py-2.5 text-base font-medium transition-colors ${
                      active
                        ? 'bg-[#2A1450] text-[#F5F0FF] ring-1 ring-[#D3BCFF]/25'
                        : 'text-[#C6B6E8] hover:bg-[#2A1450]/60 hover:text-[#F5F0FF]'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}

              <Link
                to="/submit"
                className="mt-2 flex min-h-[46px] items-center justify-center rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-4 py-2.5 text-base font-bold text-[#14062B] shadow-[0_0_24px_-4px_rgba(183,148,246,0.7)] hover:from-[#DFCEFF] hover:to-[#A47BF0] transition-all"
              >
                {lang === 'bn' ? 'গল্প জমা দিন' : 'Share story'}
              </Link>

              <div className="mt-2 flex items-center justify-between border-t border-[#B794F6]/15 px-2 pt-3 pb-1">
                <button
                  type="button"
                  onClick={toggleLang}
                  className="min-h-[40px] text-sm font-medium text-[#D3BCFF] hover:text-white transition-colors"
                >
                  {lang === 'en' ? 'বাংলায় দেখুন' : 'Switch to English'}
                </button>
                <button
                  type="button"
                  onClick={toggleReducedMotion}
                  className="min-h-[40px] text-xs font-medium text-[#9884BF] hover:text-[#D3BCFF] transition-colors"
                >
                  {reducedMotion ? t.common.motionOn : t.common.reducedMotion}
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
