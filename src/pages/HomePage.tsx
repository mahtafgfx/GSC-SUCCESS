import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS, DEFAULT_SETTINGS, formatNumber } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { fetchPublishedStories, fetchSiteSettings } from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import type { SiteSettings, Story } from '../types';
import { HeroWheel } from '../components/home/HeroWheel';
import { FeaturedSlider } from '../components/stories/FeaturedSlider';
import { StoryCard } from '../components/stories/StoryCard';
import { GlassCard, Reveal, SkeletonCard } from '../components/ui/Primitives';
import { OdometerCounter } from '../components/ui/OdometerCounter';

export function HomePage() {
  const { lang, reducedMotion, preloaderDone, markHomeHeroReady } = useApp();
  const t = getCopy(lang);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const counterGridRef = useRef<HTMLDivElement | null>(null);
  const [shouldAnimateEnter] = useState(() => !preloaderDone);
  const [heroImgReady, setHeroImgReady] = useState(false);
  const [visibleCounterIndices, setVisibleCounterIndices] = useState<Set<number>>(
    () => new Set()
  );

  const [stories, setStories] = useState<Story[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    updatePageMeta({
      title: 'Government Science College Success Stories',
      description:
        "From Government Science College to the country's top institutions. Admission success stories of Government Science College students.",
    });

    let active = true;
    Promise.all([fetchPublishedStories(400), fetchSiteSettings()])
      .then(([storiesData, settingsData]) => {
        if (!active) return;
        setStories(storiesData);
        setSettings(settingsData);
      })
      .catch(() => {
        if (active) setError(t.common.errorLoading);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t.common.errorLoading]);

  useEffect(() => {
    if (heroImgRef.current?.complete) {
      setHeroImgReady(true);
    }
  }, []);

  useEffect(() => {
    if (heroImgReady && !loading) {
      markHomeHeroReady();
    }
  }, [heroImgReady, loading, markHomeHeroReady]);

  useEffect(() => {
    const grid = counterGridRef.current;
    if (loading || !grid || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleIndices: number[] = [];
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const rawIndex = entry.target.getAttribute('data-counter-index');
          if (rawIndex === null) continue;
          const index = Number(rawIndex);
          if (Number.isInteger(index)) visibleIndices.push(index);
          observer.unobserve(entry.target);
        }
        if (visibleIndices.length === 0) return;
        setVisibleCounterIndices((current) => {
          const next = new Set(current);
          visibleIndices.forEach((index) => next.add(index));
          return next;
        });
      },
      { threshold: 0.5 }
    );
    grid
      .querySelectorAll<HTMLElement>('[data-counter-index]')
      .forEach((counter) => observer.observe(counter));
    return () => observer.disconnect();
  }, [loading]);

  const metrics = useMemo(() => {
    const medical = stories.filter((s) => s.category === 'Medical').length;
    const university = stories.filter((s) => s.category === 'University').length;
    const abroadUniversity = stories.filter((s) => s.category === 'Abroad University').length;
    const agricultureUniversity = stories.filter(
      (s) => s.category === 'Agriculture University'
    ).length;
    const engineering = stories.filter((s) => s.category === 'Engineering').length;
    return {
      total: stories.length,
      medical,
      university,
      abroadUniversity,
      agricultureUniversity,
      engineering,
    };
  }, [stories]);

  const latestStories = useMemo(() => stories.slice(0, 6), [stories]);

  return (
    <div
      className={
        shouldAnimateEnter
          ? preloaderDone
            ? 'gsc-home-enter gsc-home-enter-active'
            : 'gsc-home-enter'
          : ''
      }
    >
      {/* Hero Section: text left, interactive wheel right, faint building image behind */}
      <section className="relative overflow-hidden border-b border-[#B794F6]/12 -mt-[88px] pt-[88px]">
        <img
          ref={heroImgRef}
          src={ASSETS.heroCampus}
          alt="University domes beneath a starry purple night sky"
          width={1600}
          height={900}
          loading="eager"
          decoding="async"
          onLoad={() => setHeroImgReady(true)}
          onError={() => setHeroImgReady(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
          referrerPolicy="no-referrer"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#100622]/96 via-[#100622]/80 to-[#1A0B33]/72"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#100622] via-transparent to-[#100622]/45"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-[1220px] lg:max-w-[1380px] px-4 pt-4 pb-14 sm:px-6 sm:pt-10 sm:pb-20 lg:min-h-[calc(100vh-88px)] lg:flex lg:items-center lg:px-10 lg:pt-6 lg:pb-12">
          <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-[1.16fr_0.84fr] lg:gap-10">
            <div className="space-y-4 sm:space-y-6 lg:space-y-5 text-center lg:text-left">
              <p className="hero-stagger text-xs font-semibold tracking-wide text-[#D3BCFF] lg:text-[16px]">
                {t.hero.eyebrow}
              </p>

              <h1 className="hero-stagger text-[34px] font-extrabold leading-[1.12] lg:leading-[1.08] tracking-tight text-[#F5F0FF] sm:text-5xl lg:text-[clamp(3.25rem,4.7vw,4.5rem)] text-balance">
                {lang === 'bn' ? (
                  <>
                    সরকারি বিজ্ঞান কলেজ থেকে{' '}
                    <span className="inline-block -rotate-2 rounded-2xl bg-gradient-to-r from-[#6A3FB5] to-[#9E6FF0] px-3 py-0.5 text-white shadow-[0_10px_28px_-8px_rgba(183,148,246,0.72)]">
                      শীর্ষ প্রতিষ্ঠানে
                    </span>
                  </>
                ) : (
                  <>
                    From GSC to the country&apos;s{' '}
                    <span className="inline-block -rotate-2 rounded-2xl bg-gradient-to-r from-[#6A3FB5] to-[#9E6FF0] px-3 py-0.5 text-white shadow-[0_10px_28px_-8px_rgba(183,148,246,0.72)]">
                      top institutions
                    </span>
                  </>
                )}
              </h1>

              <p className="hero-stagger mx-auto max-w-md text-[15px] leading-relaxed text-[#D7CBEF] sm:text-lg lg:mx-0 lg:max-w-[540px] lg:text-[clamp(1.2rem,1.48vw,1.375rem)]">
                {lang === 'bn'
                  ? 'মেডিকেল কলেজ, বিশ্ববিদ্যালয় ও ইঞ্জিনিয়ারিং প্রতিষ্ঠানে আমাদের শিক্ষার্থীদের সাফল্য উদযাপন।'
                  : 'Celebrating our students at medical colleges, universities and engineering institutes.'}
              </p>

              <div className="hero-stagger grid grid-cols-2 gap-2.5 sm:gap-3 w-full max-w-[360px] mx-auto pt-1 sm:flex sm:w-auto sm:max-w-none sm:justify-center lg:mx-0 lg:justify-start lg:pt-2 lg:gap-4">
                <Link
                  to="/submit"
                  className="inline-flex min-h-[46px] lg:min-h-[52px] items-center justify-center gap-1.5 lg:gap-2 rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-3 py-2.5 text-[13.5px] sm:text-sm lg:text-[17px] lg:px-7 font-bold text-[#14062B] shadow-[0_0_26px_-4px_rgba(183,148,246,0.75)] hover:from-[#DFCEFF] hover:to-[#A47BF0] transition-all whitespace-nowrap sm:px-6"
                >
                  <span>{lang === 'bn' ? 'গল্প জমা দিন' : 'Share Story'}</span>
                  <ArrowRight className="h-4 w-4 lg:h-5 lg:w-5 shrink-0" />
                </Link>
                <Link
                  to="/stories"
                  className="inline-flex min-h-[46px] lg:min-h-[52px] items-center justify-center rounded-full border border-[#D3BCFF]/40 bg-[#1D0C3D]/88 px-3 py-2.5 text-[13.5px] sm:text-sm lg:text-[17px] lg:px-7 font-semibold text-[#F5F0FF] shadow-[0_0_22px_-8px_rgba(183,148,246,0.55)] hover:bg-[#2E145C] hover:border-[#D3BCFF]/65 transition-all whitespace-nowrap sm:px-6"
                >
                  {lang === 'bn' ? 'গল্পসমূহ' : 'Stories'}
                </Link>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <HeroWheel />
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Counter Strip below Hero */}
      <section
        className="mx-auto max-w-6xl px-4 -mt-8 relative z-20 sm:px-6"
      >
        <div
          ref={counterGridRef}
          className="glass-surface-strong grid grid-cols-2 divide-y divide-x divide-[#B794F6]/12 rounded-2xl overflow-hidden md:grid-cols-3 md:divide-y-0 xl:grid-cols-6 shadow-[0_20px_50px_-24px_rgba(106,63,181,0.55)]"
        >
          {[
            { label: t.stats.total, value: metrics.total, accent: 'from-[#F5F0FF] via-[#D3BCFF] to-[#B794F6]' },
            { label: t.stats.medical, value: metrics.medical, accent: 'from-[#D3BCFF] to-[#B794F6]' },
            { label: t.stats.university, value: metrics.university, accent: 'from-[#B794F6] to-[#9061E0]' },
            { label: t.common.categories['Abroad University'], value: metrics.abroadUniversity, accent: 'from-[#9061E0] to-[#B794F6]' },
            { label: t.common.categories['Agriculture University'], value: metrics.agricultureUniversity, accent: 'from-[#9D7DD8] to-[#B794F6]' },
            { label: t.stats.engineering, value: metrics.engineering, accent: 'from-[#9061E0] to-[#6A3FB5]' },
          ].map((item, idx) => (
            <div
              key={item.label}
              className="relative px-4 py-5 sm:px-8 sm:py-7 overflow-hidden"
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D3BCFF]/28 to-transparent"
                aria-hidden="true"
              />
              <p
                data-counter-index={idx}
                className="text-3xl font-extrabold tracking-tight tabular-nums sm:text-[2.65rem] leading-[1.12]"
              >
                {loading ? (
                  <span className="gsc-odometer-static">{formatNumber(0, lang)}</span>
                ) : (
                  <OdometerCounter
                    target={item.value}
                    active={preloaderDone && visibleCounterIndices.has(idx)}
                    lang={lang}
                    reducedMotion={reducedMotion}
                    startDelayMs={idx * 110 + 120}
                  />
                )}
              </p>
              <p className="mt-2 text-xs font-medium tracking-wide text-[#C6B6E8]">
                {item.label}
              </p>
              <div
                className={`gsc-counter-bar mt-3 h-[2px] w-10 rounded-full bg-gradient-to-r ${item.accent} ${
                  !loading && preloaderDone && visibleCounterIndices.has(idx)
                    ? 'gsc-counter-bar-active'
                    : ''
                }`}
                style={{ transitionDelay: `${idx * 110 + 220}ms` }}
                aria-hidden="true"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Featured Achievers Endless Marquee Slider */}
      {!loading && (
        <FeaturedSlider
          stories={stories}
          featuredYear={settings.featuredYear}
          limitPerGroup={settings.featuredLimitPerGroup}
        />
      )}

      {/* Latest Stories Grid */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-[#F5F0FF] sm:text-3xl">
            {t.latest.heading}
          </h2>
          <Link
            to="/stories"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D3BCFF] hover:text-white transition-colors"
          >
            <span>{t.latest.viewAll}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error && (
          <GlassCard className="mt-8 p-6 text-center text-sm text-rose-200">{error}</GlassCard>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : latestStories.length === 0 ? (
          <GlassCard className="mt-8 p-12 text-center space-y-3">
            <h3 className="text-lg font-semibold text-[#F5F0FF]">{t.common.noStoriesTitle}</h3>
            <p className="mx-auto max-w-md text-sm text-[#C6B6E8]">{t.common.noStoriesDesc}</p>
            <div className="pt-2">
              <Link
                to="/submit"
                className="inline-flex items-center rounded-xl bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] transition-colors"
              >
                {t.hero.primaryCta}
              </Link>
            </div>
          </GlassCard>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestStories.map((story) => (
              <StoryCard key={story.id} story={story} />
            ))}
          </div>
        )}
      </section>

      {/* Call to Submit */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <Reveal>
          <GlassCard className="relative overflow-hidden px-6 py-12 sm:px-12 sm:py-16">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 88% 18%, rgba(183, 148, 246, 0.2), transparent 48%)',
              }}
              aria-hidden="true"
            />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl space-y-3">
                <h2 className="text-2xl font-bold tracking-tight text-[#F5F0FF] sm:text-3xl text-balance">
                  {t.cta.heading}
                </h2>
                <p className="text-sm leading-relaxed text-[#C6B6E8] sm:text-base">
                  {t.cta.body}
                </p>
              </div>
              <Link
                to="/submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B794F6] px-6 py-3.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] transition-colors whitespace-nowrap"
              >
                <span>{t.cta.button}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </GlassCard>
        </Reveal>
      </section>
    </div>
  );
}
