import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../data/catalogs';
import { getCopy } from '../../data/i18n';
import { recordSessionVisit, subscribeTodayVisits } from '../../lib/firestore';
import { CollegeLogo } from '../ui/CollegeLogo';
import { GscitcLogo } from '../ui/GscitcLogo';

export function Footer() {
  const { lang, toggleLang, reducedMotion, toggleReducedMotion } = useApp();
  const t = getCopy(lang);
  const [visitsToday, setVisitsToday] = useState<number | null>(null);

  useEffect(() => {
    void recordSessionVisit();
    const unsubscribe = subscribeTodayVisits((count) => {
      setVisitsToday(count);
    });
    return unsubscribe;
  }, []);

  return (
    <footer className="relative z-10 mt-24 border-t border-[#B794F6]/15 bg-[#100622]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & GSCITC Credit */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 text-[#F5F0FF]">
              <CollegeLogo className="h-11 w-11" />
              <div>
                <p className="text-base font-bold tracking-tight">{t.brandFull}</p>
                <p className="text-xs text-[#9884BF]">{t.poweredBy}</p>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#C6B6E8]">
              {t.footer.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#C6B6E8]">
              <span className="tabular-nums">
                {t.common.visitsToday}:{' '}
                <strong className="font-semibold text-[#D3BCFF]">
                  {visitsToday === null ? '—' : formatNumber(visitsToday, lang)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#6A3FB5]">·</span>
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1.5 text-[#C6B6E8] hover:text-[#F5F0FF] transition-colors whitespace-nowrap"
              >
                <Globe className="h-3.5 w-3.5 text-[#B794F6]" />
                <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
              </button>
              <span aria-hidden="true" className="text-[#6A3FB5]">·</span>
              <button
                type="button"
                onClick={toggleReducedMotion}
                className="inline-flex items-center gap-1.5 text-[#C6B6E8] hover:text-[#F5F0FF] transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#B794F6]" />
                <span>{reducedMotion ? t.common.reducedMotion : t.common.motionOn}</span>
              </button>
            </div>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F0FF]">{t.footer.explore}</h3>
            <ul className="space-y-2.5 text-sm text-[#C6B6E8]">
              <li>
                <Link to="/stories" className="hover:text-[#D3BCFF] transition-colors">
                  {t.nav.stories}
                </Link>
              </li>
              <li>
                <Link to="/poster" className="hover:text-[#D3BCFF] transition-colors">
                  {t.nav.poster}
                </Link>
              </li>
              <li>
                <Link to="/statistics" className="hover:text-[#D3BCFF] transition-colors">
                  {t.nav.stats}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#D3BCFF] transition-colors">
                  {t.nav.about}
                </Link>
              </li>
            </ul>
          </div>

          {/* Community Links */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F0FF]">{t.footer.community}</h3>
            <ul className="space-y-2.5 text-sm text-[#C6B6E8]">
              <li>
                <Link to="/submit" className="hover:text-[#D3BCFF] transition-colors">
                  {t.nav.submit}
                </Link>
              </li>
              <li>
                <Link to="/report" className="hover:text-[#D3BCFF] transition-colors">
                  {t.footer.reportMistake}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#D3BCFF] transition-colors">
                  {t.footer.adminPortal}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#B794F6]/15 pt-6 text-xs text-[#9884BF] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <GscitcLogo className="h-7 w-7" />
            <span>
              {t.footer.creditPrefix}{' '}
              <Link to="/about" className="font-semibold text-[#D3BCFF] hover:text-white transition-colors">
                GSCITC
              </Link>
            </span>
          </div>
          <p className="tabular-nums">
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
