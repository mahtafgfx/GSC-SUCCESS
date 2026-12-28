import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_SETTINGS, getInstitutionsByCategory } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { fetchPublishedStories, fetchSiteSettings } from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import type { SiteSettings, Story, StoryCategory } from '../types';
import { StoryCard } from '../components/stories/StoryCard';
import { GlassCard, SkeletonCard } from '../components/ui/Primitives';

const INITIAL_BATCH = 12;
const LOAD_STEP = 12;
const STORAGE_KEY = 'gsc_stories_state';
const RESTORE_FLAG = 'gsc_stories_restore';
type StoriesSort = 'views' | 'newest' | 'merit';

interface SavedStoriesState {
  search: string;
  category: string;
  year: string;
  institution: string;
  sortBy: StoriesSort;
  visibleCount: number;
  scrollY: number;
}

const CATEGORY_CHIPS: { value: string; labelEn: string; labelBn: string }[] = [
  { value: 'all', labelEn: 'All', labelBn: 'সকল' },
  { value: 'Medical', labelEn: 'Medical', labelBn: 'মেডিকেল' },
  { value: 'University', labelEn: 'University', labelBn: 'বিশ্ববিদ্যালয়' },
  { value: 'Abroad University', labelEn: 'Abroad University', labelBn: 'বিদেশি বিশ্ববিদ্যালয়' },
  { value: 'Private University', labelEn: 'Private University', labelBn: 'বেসরকারি বিশ্ববিদ্যালয়' },
  { value: 'Engineering', labelEn: 'Engineering', labelBn: 'ইঞ্জিনিয়ারিং' },
];

function readSavedState(): SavedStoriesState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedStoriesState;
  } catch {
    return null;
  }
}

export function StoriesPage() {
  const { lang } = useApp();
  const t = getCopy(lang);
  const [searchParams] = useSearchParams();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const restoredScrollRef = useRef(false);

  const [stories, setStories] = useState<Story[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Initialize from saved state if returning from a story, or URL query params
  const [initialState] = useState<SavedStoriesState | null>(() => {
    try {
      if (sessionStorage.getItem(RESTORE_FLAG) === '1') {
        return readSavedState();
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const requestedSort = searchParams.get('sort');
  const urlSort: StoriesSort =
    requestedSort === 'merit' || requestedSort === 'newest' || requestedSort === 'views'
      ? requestedSort
      : 'newest';

  const [search, setSearch] = useState(initialState?.search ?? '');
  const [category, setCategory] = useState(initialState?.category ?? 'all');
  const [year, setYear] = useState(initialState?.year ?? 'all');
  const [institution, setInstitution] = useState(initialState?.institution ?? 'all');
  const [sortBy, setSortBy] = useState<StoriesSort>(
    initialState?.sortBy ?? urlSort
  );
  const [visibleCount, setVisibleCount] = useState(
    initialState?.visibleCount ?? INITIAL_BATCH
  );

  // Mobile filter bottom sheet draft state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftCategory, setDraftCategory] = useState(category);
  const [draftYear, setDraftYear] = useState(year);
  const [draftInstitution, setDraftInstitution] = useState(institution);
  const [draftSortBy, setDraftSortBy] = useState<StoriesSort>(sortBy);

  const saveCurrentState = useCallback(
    (scrollOverride?: number) => {
      try {
        const payload: SavedStoriesState = {
          search,
          category,
          year,
          institution,
          sortBy,
          visibleCount,
          scrollY: typeof scrollOverride === 'number' ? scrollOverride : window.scrollY,
        };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // ignore storage errors
      }
    },
    [search, category, year, institution, sortBy, visibleCount]
  );

  const handleStoryClick = useCallback(() => {
    saveCurrentState(window.scrollY);
    try {
      sessionStorage.setItem(RESTORE_FLAG, '1');
    } catch {
      // ignore
    }
  }, [saveCurrentState]);

  useEffect(() => {
    updatePageMeta({
      title: 'Stories – Government Science College Success Stories',
      description:
        'Browse admission success stories from Government Science College students by year, category, institution, and merit position.',
    });

    let active = true;
    Promise.all([fetchPublishedStories(500), fetchSiteSettings()])
      .then(([sData, cfg]) => {
        if (!active) return;
        setStories(sData);
        setSettings(cfg);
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

  // Keep session state synced as user filters
  useEffect(() => {
    saveCurrentState();
  }, [saveCurrentState]);

  // Restore scroll position once stories finish loading after returning from a story detail page
  useEffect(() => {
    if (loading || restoredScrollRef.current) return;
    try {
      if (sessionStorage.getItem(RESTORE_FLAG) === '1' && initialState) {
        restoredScrollRef.current = true;
        sessionStorage.removeItem(RESTORE_FLAG);
        requestAnimationFrame(() => {
          window.scrollTo({ top: initialState.scrollY || 0, behavior: 'auto' });
        });
      }
    } catch {
      // ignore
    }
  }, [loading, initialState]);

  // Lock background scroll while mobile filter sheet is open
  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen]);

  const availableInstitutions = useMemo(() => {
    const activeCat = sheetOpen ? draftCategory : category;
    if (activeCat !== 'all') {
      const catList = getInstitutionsByCategory(
        activeCat as StoryCategory,
        settings.institutionsByCategory
      );
      const fromStories = stories
        .filter((s) => s.category === (activeCat as StoryCategory))
        .map((s) => s.institution);
      return [...new Set([...catList, ...fromStories])];
    }
    const set = new Set<string>([
      ...getInstitutionsByCategory('all', settings.institutionsByCategory),
      ...stories.map((s) => s.institution),
    ]);
    return [...set];
  }, [stories, category, draftCategory, sheetOpen, settings.institutionsByCategory]);

  const availableYears = useMemo(() => {
    const set = new Set<number>([...settings.years, ...stories.map((s) => s.admissionYear)]);
    return [...set].sort((a, b) => b - a);
  }, [settings.years, stories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = stories.filter((s) => {
      if (q) {
        const hay = `${s.nameEn} ${s.nameBn || ''} ${s.institution} ${s.hscBatch} ${s.subject || ''} ${s.unit || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (year !== 'all' && s.admissionYear !== Number(year)) return false;
      if (category !== 'all' && s.category !== (category as StoryCategory)) return false;
      if (institution !== 'all' && s.institution !== institution) return false;
      return true;
    });

    if (sortBy === 'views') {
      return [...list].sort((a, b) => {
        const viewsDifference = (b.viewCount ?? 0) - (a.viewCount ?? 0);
        if (viewsDifference !== 0) return viewsDifference;
        return (b.publishedAt?.toMillis() ?? 0) - (a.publishedAt?.toMillis() ?? 0);
      });
    }

    if (sortBy === 'merit') {
      return [...list].sort((a, b) => {
        const am =
          typeof a.meritPosition === 'number' && a.meritPosition > 0
            ? a.meritPosition
            : Number.MAX_SAFE_INTEGER;
        const bm =
          typeof b.meritPosition === 'number' && b.meritPosition > 0
            ? b.meritPosition
            : Number.MAX_SAFE_INTEGER;
        if (am !== bm) return am - bm;
        return b.admissionYear - a.admissionYear;
      });
    }
    return list;
  }, [stories, search, year, category, institution, sortBy]);

  const visibleStories = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );
  const hasMore = visibleCount < filtered.length;

  // Reset visibleCount when filters actually change (not on initial restore mount)
  const prevFilterKey = useRef(`${search}|${year}|${category}|${institution}|${sortBy}`);
  useEffect(() => {
    const nextKey = `${search}|${year}|${category}|${institution}|${sortBy}`;
    if (prevFilterKey.current !== nextKey) {
      prevFilterKey.current = nextKey;
      setVisibleCount(INITIAL_BATCH);
    }
  }, [search, year, category, institution, sortBy]);

  // Infinite load more on scroll
  useEffect(() => {
    if (loading || !hasMore) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + LOAD_STEP));
        }
      },
      { rootMargin: '260px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, hasMore, filtered.length]);

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (year !== 'all' ? 1 : 0) +
    (institution !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const openFilterSheet = () => {
    setDraftCategory(category);
    setDraftYear(year);
    setDraftInstitution(institution);
    setDraftSortBy(sortBy);
    setSheetOpen(true);
  };

  const applySheet = () => {
    setCategory(draftCategory);
    setYear(draftYear);
    setInstitution(draftInstitution);
    setSortBy(draftSortBy);
    setSheetOpen(false);
  };

  const resetSheetDraft = () => {
    setDraftCategory('all');
    setDraftYear('all');
    setDraftInstitution('all');
    setDraftSortBy('newest');
  };

  const resetAllFilters = () => {
    setSearch('');
    setCategory('all');
    setYear('all');
    setInstitution('all');
    setSortBy('newest');
  };

  const activeChips: { id: string; label: string; onRemove: () => void }[] = [];
  if (category !== 'all') {
    activeChips.push({
      id: 'category',
      label: t.common.categories[category as StoryCategory] || category,
      onRemove: () => {
        setCategory('all');
        setInstitution('all');
      },
    });
  }
  if (year !== 'all') {
    activeChips.push({
      id: 'year',
      label: year,
      onRemove: () => setYear('all'),
    });
  }
  if (institution !== 'all') {
    activeChips.push({
      id: 'institution',
      label: institution,
      onRemove: () => setInstitution('all'),
    });
  }
  if (sortBy !== 'newest') {
    activeChips.push({
      id: 'sort',
      label:
        sortBy === 'merit'
          ? lang === 'bn' ? 'সেরা মেধাক্রম' : 'Best merit'
          : lang === 'bn' ? 'সর্বশেষ প্রকাশিত' : 'Newest',
      onRemove: () => setSortBy('newest'),
    });
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
      <div className="mb-4 sm:mb-6 flex flex-col gap-1.5">
        <h1 className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight">
          {t.nav.stories}
        </h1>
        <p className="text-sm sm:text-base text-[#C6B6E8] tabular-nums">
          {filtered.length}{' '}
          {lang === 'bn'
            ? 'টি গল্প পাওয়া গেছে'
            : `${filtered.length === 1 ? 'story' : 'stories'} found`}
        </p>
      </div>

      {/* MOBILE STICKY SEARCH + FILTERS BUTTON + CATEGORY CHIPS */}
      <div
        className="md:hidden sticky z-30 -mx-4 px-4 pt-2 pb-3 mb-4 bg-[#100622]/90 backdrop-blur-xl border-b border-[#B794F6]/15 transition-[top] duration-200 space-y-2.5"
        style={{ top: 'var(--nav-sticky-top, 82px)' }}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A995CE]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'bn' ? 'গল্প খুঁজুন' : 'Search stories'}
              aria-label={lang === 'bn' ? 'গল্প খুঁজুন' : 'Search stories'}
              className="cosmic-input pl-10 pr-3.5 py-2.5 text-base rounded-full"
            />
          </div>

          <button
            type="button"
            onClick={openFilterSheet}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#D3BCFF]/30 bg-[#1D0C3D]/95 px-4 text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450] transition-colors"
            aria-label="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#D3BCFF]" />
            <span>{lang === 'bn' ? 'ফিল্টার' : 'Filters'}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#B794F6] px-1.5 text-[11px] font-bold text-[#14062B] tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Horizontal scrollable category chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORY_CHIPS.map((chip) => {
            const active = category === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => {
                  setCategory(chip.value);
                  setInstitution('all');
                }}
                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] text-[#14062B] font-semibold'
                    : 'border border-[#B794F6]/25 bg-[#1B0B36]/85 text-[#D7CBEF] hover:text-white'
                }`}
              >
                {lang === 'bn' ? chip.labelBn : chip.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* DESKTOP SINGLE COMPACT FILTER ROW */}
      <GlassCard className="hidden md:block mb-6 p-3.5 rounded-2xl">
        <div className="grid grid-cols-12 gap-2.5 items-center">
          <div className="relative col-span-3 lg:col-span-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A995CE]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'bn' ? 'গল্প খুঁজুন' : 'Search stories'}
              aria-label={lang === 'bn' ? 'গল্প খুঁজুন' : 'Search stories'}
              className="cosmic-input pl-10 pr-3.5 py-2 text-sm"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setInstitution('all');
            }}
            className="cosmic-input py-2 px-3 text-sm col-span-2"
            aria-label={t.common.category}
          >
            <option value="all" className="bg-[#1A0B33]">
              {t.common.category}: {t.common.all}
            </option>
            <option value="Medical" className="bg-[#1A0B33]">
              {t.common.categories.Medical}
            </option>
            <option value="University" className="bg-[#1A0B33]">
              {t.common.categories.University}
            </option>
            <option value="Abroad University" className="bg-[#1A0B33]">
              {t.common.categories['Abroad University']}
            </option>
            <option value="Private University" className="bg-[#1A0B33]">
              {t.common.categories['Private University']}
            </option>
            <option value="Engineering" className="bg-[#1A0B33]">
              {t.common.categories.Engineering}
            </option>
            <option value="Other" className="bg-[#1A0B33]">
              {t.common.categories.Other}
            </option>
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="cosmic-input py-2 px-3 text-sm col-span-2 lg:col-span-1"
            aria-label={t.common.year}
          >
            <option value="all" className="bg-[#1A0B33]">
              {t.common.year}
            </option>
            {availableYears.map((y) => (
              <option key={y} value={y} className="bg-[#1A0B33]">
                {y}
              </option>
            ))}
          </select>

          <select
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className="cosmic-input py-2 px-3 text-sm col-span-2"
            aria-label={t.common.institution}
          >
            <option value="all" className="bg-[#1A0B33]">
              {t.common.institution}: {t.common.all}
            </option>
            {availableInstitutions.map((inst) => (
              <option key={inst} value={inst} className="bg-[#1A0B33]">
                {inst}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as StoriesSort)}
            className="cosmic-input py-2 px-3 text-sm col-span-2"
            aria-label="Sort stories"
          >
            <option value="views" className="bg-[#1A0B33]">
              {lang === 'bn' ? 'সর্বাধিক দেখা' : 'Most viewed'}
            </option>
            <option value="newest" className="bg-[#1A0B33]">
              {lang === 'bn' ? 'সর্বশেষ' : 'Newest'}
            </option>
            <option value="merit" className="bg-[#1A0B33]">
              {lang === 'bn' ? 'সেরা মেধাক্রম' : 'Best merit'}
            </option>
          </select>

          <div className="col-span-1 flex justify-end">
            <button
              type="button"
              onClick={resetAllFilters}
              disabled={activeFilterCount === 0 && !search}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-[#B794F6]/25 px-2.5 text-xs font-semibold text-[#D3BCFF] hover:bg-[#2A1450] disabled:opacity-40 transition-colors"
              aria-label="Reset filters"
              title="Reset filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Removable active filter chips (shown on mobile & desktop when active) */}
      {activeChips.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D3BCFF]/30 bg-[#2A1450]/85 px-3 text-xs font-medium text-[#F5F0FF] hover:bg-[#3D1D73] transition-colors"
            >
              <span className="max-w-[180px] truncate">{chip.label}</span>
              <X className="h-3.5 w-3.5 text-[#D3BCFF]" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="min-h-[34px] px-2 text-xs font-medium text-[#D3BCFF] hover:text-white transition-colors"
          >
            {lang === 'bn' ? 'সব মুছুন' : 'Clear all'}
          </button>
        </div>
      )}

      {error && (
        <GlassCard className="mb-6 p-6 text-center text-sm text-rose-200">{error}</GlassCard>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : visibleStories.length === 0 ? (
        <GlassCard className="p-12 text-center space-y-3">
          <h2 className="text-lg font-semibold text-[#F5F0FF]">{t.common.noStoriesTitle}</h2>
          <p className="text-sm text-[#C6B6E8]">
            {lang === 'bn'
              ? 'ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।'
              : 'Try adjusting or resetting your filters.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#B794F6] px-5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF]"
          >
            {t.common.reset}
          </button>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-5">
            {visibleStories.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                compactMobile
                onNavigate={handleStoryClick}
              />
            ))}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(filtered.length, prev + LOAD_STEP))
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#D3BCFF]/30 bg-[#1D0C3D]/90 px-6 text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450] transition-colors"
              >
                {lang === 'bn'
                  ? `আরও দেখুন (${filtered.length - visibleCount})`
                  : `Load more (${filtered.length - visibleCount})`}
              </button>
            </div>
          )}
        </>
      )}

      {/* Mobile Bottom Sheet for Filters */}
      <AnimatePresence>
        {sheetOpen && (
          <div className="md:hidden fixed inset-0 z-[70] flex items-end" role="dialog" aria-modal="true" aria-label="Filter stories">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
              className="fixed inset-0 bg-[#090314]/75 backdrop-blur-sm"
              aria-label="Close filters"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-full max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-[#D3BCFF]/25 bg-[#16082E] shadow-2xl"
            >
              <div className="sticky top-0 z-10 flex flex-col bg-[#16082E]/95 backdrop-blur-md px-5 pt-3 pb-3 border-b border-[#B794F6]/15">
                <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#D3BCFF]/30" aria-hidden="true" />
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#F5F0FF]">
                    {lang === 'bn' ? 'ফিল্টারসমূহ' : 'Filters'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#B794F6]/25 text-[#E8DCFF]"
                    aria-label="Close filters"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-5 p-5">
                <div>
                  <label htmlFor="sheet-category" className="mb-1.5 block text-xs font-semibold text-[#C6B6E8]">
                    {t.common.category}
                  </label>
                  <select
                    id="sheet-category"
                    value={draftCategory}
                    onChange={(e) => {
                      setDraftCategory(e.target.value);
                      setDraftInstitution('all');
                    }}
                    className="cosmic-input"
                  >
                    <option value="all" className="bg-[#1A0B33]">{t.common.all}</option>
                    <option value="Medical" className="bg-[#1A0B33]">{t.common.categories.Medical}</option>
                    <option value="University" className="bg-[#1A0B33]">{t.common.categories.University}</option>
                    <option value="Abroad University" className="bg-[#1A0B33]">{t.common.categories['Abroad University']}</option>
                    <option value="Private University" className="bg-[#1A0B33]">{t.common.categories['Private University']}</option>
                    <option value="Engineering" className="bg-[#1A0B33]">{t.common.categories.Engineering}</option>
                    <option value="Other" className="bg-[#1A0B33]">{t.common.categories.Other}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sheet-year" className="mb-1.5 block text-xs font-semibold text-[#C6B6E8]">
                    {t.common.year}
                  </label>
                  <select
                    id="sheet-year"
                    value={draftYear}
                    onChange={(e) => setDraftYear(e.target.value)}
                    className="cosmic-input"
                  >
                    <option value="all" className="bg-[#1A0B33]">{t.common.all}</option>
                    {availableYears.map((y) => (
                      <option key={y} value={y} className="bg-[#1A0B33]">{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sheet-institution" className="mb-1.5 block text-xs font-semibold text-[#C6B6E8]">
                    {t.common.institution}
                  </label>
                  <select
                    id="sheet-institution"
                    value={draftInstitution}
                    onChange={(e) => setDraftInstitution(e.target.value)}
                    className="cosmic-input"
                  >
                    <option value="all" className="bg-[#1A0B33]">{t.common.all}</option>
                    {availableInstitutions.map((inst) => (
                      <option key={inst} value={inst} className="bg-[#1A0B33]">{inst}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sheet-sort" className="mb-1.5 block text-xs font-semibold text-[#C6B6E8]">
                    {lang === 'bn' ? 'সাজান' : 'Sort by'}
                  </label>
                  <select
                    id="sheet-sort"
                    value={draftSortBy}
                    onChange={(e) => setDraftSortBy(e.target.value as StoriesSort)}
                    className="cosmic-input"
                  >
                    <option value="views" className="bg-[#1A0B33]">
                      {lang === 'bn' ? 'সর্বাধিক দেখা' : 'Most viewed'}
                    </option>
                    <option value="newest" className="bg-[#1A0B33]">
                      {lang === 'bn' ? 'সর্বশেষ প্রকাশিত' : 'Latest published'}
                    </option>
                    <option value="merit" className="bg-[#1A0B33]">
                      {lang === 'bn' ? 'সেরা মেধাক্রম' : 'Best merit position'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="sticky bottom-0 flex items-center gap-3 border-t border-[#B794F6]/15 bg-[#16082E] px-5 py-4">
                <button
                  type="button"
                  onClick={resetSheetDraft}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full border border-[#B794F6]/30 text-sm font-semibold text-[#E8DCFF]"
                >
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
                <button
                  type="button"
                  onClick={applySheet}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] text-sm font-bold text-[#14062B]"
                >
                  {lang === 'bn' ? 'প্রয়োগ করুন' : 'Apply'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
