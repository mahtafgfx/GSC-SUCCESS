import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getOptimizedImageUrl } from '../../config/cloudinary';
import {
  CATEGORY_FALLBACK_IMAGE,
  formatNumber,
  formatYear,
  getInstitutionShortName,
} from '../../data/catalogs';
import { getCopy } from '../../data/i18n';
import { selectFeaturedStories } from '../../lib/featuredSelector';
import type { Story } from '../../types';

interface FeaturedSliderProps {
  stories: Story[];
  featuredYear: number;
  limitPerGroup: number;
}

const MIN_CARDS_PER_HALF = 6;
const CARD_ROTATIONS = [-4, 3, -2, 4, -3, 2, -5, 3] as const;
const CARD_OFFSETS = [10, -14, 6, -8, 14, -10, 4, -6] as const;

interface SliderItem {
  story: Story;
  index: number;
  duplicate: boolean;
}

function SliderCard({
  story,
  index,
  duplicate,
  eager,
}: SliderItem & { eager: boolean }) {
  const { lang } = useApp();
  const t = getCopy(lang);
  const [imgFailed, setImgFailed] = useState(false);
  const displayName =
    lang === 'bn' && story.nameBn?.trim() ? story.nameBn.trim() : story.nameEn;
  const src = !imgFailed
    ? getOptimizedImageUrl(story.photoUrl, 720, 900) || CATEGORY_FALLBACK_IMAGE[story.category]
    : CATEGORY_FALLBACK_IMAGE[story.category];
  const institutionShort = getInstitutionShortName(story.institution);
  const categoryLabel =
    story.category === 'University'
      ? lang === 'bn'
        ? 'ভার্সিটি'
        : 'Versity'
      : story.category === 'Agriculture University'
        ? lang === 'bn'
          ? 'কৃষি'
          : 'Agriculture'
        : t.common.categories[story.category];
  const hscBatch =
    lang === 'bn'
      ? story.hscBatch.replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)])
      : story.hscBatch;
  const meritLabel =
    typeof story.meritPosition === 'number' && story.meritPosition > 0
      ? `${t.common.merit} #${formatNumber(story.meritPosition, lang)}`
      : `${t.common.merit} —`;
  const cardStyle = {
    '--card-rotation': `${CARD_ROTATIONS[index % CARD_ROTATIONS.length]}deg`,
    '--card-offset': `${CARD_OFFSETS[index % CARD_OFFSETS.length]}px`,
  } as CSSProperties;

  return (
    <Link
      to={`/stories/${story.id}`}
      className="slider-card group relative block h-[300px] w-[220px] shrink-0 overflow-hidden rounded-[22px] border border-[#B794F6]/30 bg-[#1A0B33] focus-visible:ring-2 focus-visible:ring-[#D3BCFF] md:h-[358px] md:w-[280px]"
      style={cardStyle}
      aria-hidden={duplicate}
      tabIndex={duplicate ? -1 : undefined}
      aria-label={duplicate ? undefined : `${displayName}, ${institutionShort}, ${meritLabel}`}
    >
      <img
        src={src}
        alt={duplicate ? '' : displayName}
        width={560}
        height={716}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: 'center 25%' }}
      />
      <div
        className="featured-card-gradient pointer-events-none absolute inset-x-0 bottom-0 h-[35%]"
        aria-hidden="true"
      />
      <span className="absolute left-4 top-4 z-10 rounded-full border border-[#D3BCFF]/30 bg-[#16082D]/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8DCFF] backdrop-blur-sm">
        {categoryLabel}
      </span>

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col px-4 pb-3 md:px-5 md:pb-4">
        <p
          className="font-mono text-[10px] leading-3 tracking-wide text-[#C6B6E8]"
          style={{ textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}
        >
          HSC {hscBatch}
        </p>
        <h3
          className="mt-1 line-clamp-2 text-[14px] font-bold leading-[1.08] text-[#F5F0FF] md:text-lg"
          style={{ textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}
        >
          {displayName}
        </h3>
        <p
          className="mt-1 line-clamp-1 text-xs font-medium leading-4 text-[#D3BCFF]"
          style={{ textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}
        >
          {institutionShort}
        </p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span
            className="text-xs font-semibold tabular-nums text-[#F5F0FF]"
            style={{ textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}
          >
            {meritLabel}
          </span>
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D3BCFF]/40 bg-[#B794F6]/20 text-[#F5F0FF] transition-colors group-hover:bg-[#B794F6] group-hover:text-[#14062B]"
            aria-hidden="true"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function FeaturedSlider({ stories, featuredYear, limitPerGroup }: FeaturedSliderProps) {
  const { lang, reducedMotion } = useApp();
  const t = getCopy(lang);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [offScreen, setOffScreen] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );

  const featuredStories = useMemo(
    () => selectFeaturedStories(stories, featuredYear, limitPerGroup),
    [stories, featuredYear, limitPerGroup]
  );
  const shouldMarquee = featuredStories.length > 0 && !reducedMotion;
  const paused = userPaused || offScreen || tabHidden || reducedMotion;

  const halfTrack = useMemo(() => {
    if (!shouldMarquee) return featuredStories;
    const repeats = Math.max(1, Math.ceil(MIN_CARDS_PER_HALF / featuredStories.length));
    return Array.from({ length: repeats }, () => featuredStories).flat();
  }, [featuredStories, shouldMarquee]);

  const halfItems = useMemo(
    () => halfTrack.map((story, index) => ({ story, index, duplicate: false })),
    [halfTrack]
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setOffScreen(!entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="featured-heading"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#B794F6] tabular-nums">
            {formatYear(featuredYear, lang)}
          </p>
          <h2
            id="featured-heading"
            className="text-2xl font-bold tracking-tight text-[#F5F0FF] sm:text-3xl text-balance"
          >
            {t.featured.heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {shouldMarquee && (
            <button
              type="button"
              onClick={() => setUserPaused((isPaused) => !isPaused)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#B794F6]/30 bg-[#1A0B33]/90 px-3.5 text-sm font-medium text-[#D3BCFF] transition-colors hover:bg-[#2A1450]"
              aria-label={userPaused ? t.featured.play : t.featured.pause}
              title={userPaused ? t.featured.play : t.featured.pause}
            >
              {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span>
                {userPaused
                  ? lang === 'bn'
                    ? 'চালু'
                    : 'Resume'
                  : lang === 'bn'
                    ? 'বিরতি'
                    : 'Pause'}
              </span>
            </button>
          )}
          <Link
            to="/stories"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#B794F6]/30 bg-[#1A0B33]/90 px-3.5 text-sm font-medium text-[#F5F0FF] transition-colors hover:bg-[#2A1450]"
          >
            <span>{t.latest.viewAll}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="mt-6">
        {featuredStories.length === 0 ? (
          <div className="glass-surface rounded-2xl px-6 py-12 text-center">
            <p className="text-sm text-[#C6B6E8]">{t.featured.emptyGroup}</p>
            <Link
              to="/submit"
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#B794F6] px-4 py-2 text-xs font-semibold text-[#14062B] transition-colors hover:bg-[#D3BCFF]"
            >
              {t.hero.primaryCta}
            </Link>
          </div>
        ) : (
          <div
            className={`marquee-viewport relative ${
              shouldMarquee ? 'edge-fade-x overflow-hidden' : 'overflow-visible'
            }`}
          >
            {shouldMarquee ? (
              <div className={`marquee-track ${paused ? 'marquee-paused' : ''}`}>
                <div className="marquee-half">
                  {halfItems.map((item) => (
                    <SliderCard
                      key={`${item.story.id}-${item.index}`}
                      {...item}
                      eager={item.index < 4}
                    />
                  ))}
                </div>
                <div className="marquee-half" aria-hidden="true">
                  {halfItems.map((item) => (
                    <SliderCard
                      key={`${item.story.id}-${item.index}`}
                      {...item}
                      duplicate
                      eager={false}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="featured-track-static">
                {featuredStories.map((story, index) => (
                  <SliderCard
                    key={`${story.id}-${index}`}
                    story={story}
                    index={index}
                    duplicate={false}
                    eager={index < 4}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
