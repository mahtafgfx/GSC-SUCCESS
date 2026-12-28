import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Download, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_SETTINGS } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { fetchPublishedStories, fetchSiteSettings } from '../lib/firestore';
import {
  canvasToBlob,
  downloadBlob,
  paginateForPoster,
  renderGroupPoster,
} from '../lib/posterRenderer';
import { updatePageMeta } from '../lib/seo';
import { createStoredZip } from '../lib/zip';
import type {
  PosterPerPage,
  PosterSize,
  PosterTemplate,
  PageLogo,
  SiteSettings,
  Story,
  StoryCategory,
} from '../types';
import { GlassCard } from '../components/ui/Primitives';
import { ThemeSwatches } from '../components/poster/ThemeSwatches';
import { PageLogoSelector } from '../components/poster/PageLogoSelector';

const CATEGORY_OPTIONS: StoryCategory[] = [
  'Medical',
  'University',
  'Abroad University',
  'Engineering',
  'Agriculture University',
];
const PER_PAGE_OPTIONS: { value: PosterPerPage; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 1, label: '1' },
  { value: 4, label: '4' },
  { value: 6, label: '6' },
  { value: 9, label: '9' },
  { value: 12, label: '12' },
  { value: 16, label: '16' },
];

export function PosterPage() {
  const { lang, notify } = useApp();
  const t = getCopy(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stories, setStories] = useState<Story[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const [selectedYear, setSelectedYear] = useState<number>(DEFAULT_SETTINGS.featuredYear);
  const [selectedCategories, setSelectedCategories] = useState<StoryCategory[]>(['Medical']);
  const [size, setSize] = useState<PosterSize>('portrait');
  const [template, setTemplate] = useState<PosterTemplate>('clean-light');
  const [pageLogo, setPageLogo] = useState<PageLogo>('none');
  const [perPage, setPerPage] = useState<PosterPerPage>('auto');
  const [pageIndex, setPageIndex] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState<'none' | 'current' | 'all'>('none');
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    data: true,
    layout: true,
  });
  const isSingleStudentPage = perPage === 1;
  const debug =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1';

  useEffect(() => {
    if (isSingleStudentPage) {
      setTemplate('university-custom');
    } else {
      setTemplate((current) =>
        current === 'university-custom' ? 'clean-light' : current
      );
    }
  }, [isSingleStudentPage]);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    updatePageMeta({
      title: 'Posters – Government Science College Success Stories',
      description:
        'Generate congratulation posters for Government Science College students in square (1080x1080) or portrait (1080x1350) formats.',
    });
    Promise.all([fetchPublishedStories(500), fetchSiteSettings()])
      .then(([sData, cfg]) => {
        setStories(sData);
        setSettings(cfg);
        setSelectedYear(cfg.featuredYear);
      })
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(() => {
    const set = new Set<number>([...settings.years, ...stories.map((s) => s.admissionYear)]);
    return [...set].sort((a, b) => b - a);
  }, [settings.years, stories]);

  const matchingStories = useMemo(() => {
    return stories
      .filter(
        (s) =>
          s.consent &&
          s.admissionYear === selectedYear &&
          selectedCategories.includes(s.category)
      )
      .sort((a, b) => {
        const am =
          typeof a.meritPosition === 'number' && a.meritPosition > 0
            ? a.meritPosition
            : Number.MAX_SAFE_INTEGER;
        const bm =
          typeof b.meritPosition === 'number' && b.meritPosition > 0
            ? b.meritPosition
            : Number.MAX_SAFE_INTEGER;
        return am - bm;
      });
  }, [stories, selectedYear, selectedCategories]);

  const pages = useMemo(
    () => paginateForPoster(matchingStories, size, perPage),
    [matchingStories, size, perPage]
  );
  const safePageIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));

  const categoriesLabel = useMemo(() => {
    return selectedCategories.map((c) => t.common.categories[c]).join(', ');
  }, [selectedCategories, t.common.categories]);

  useEffect(() => {
    setPageIndex(0);
  }, [selectedYear, selectedCategories, size, perPage]);

  useEffect(() => {
    if (!canvasRef.current || pages.length === 0) return;
    let cancelled = false;
    setRendering(true);
    void renderGroupPoster(canvasRef.current, {
      stories: pages[safePageIndex] || [],
      layoutCount: pages[0]?.length || 0,
      allMatchingStories: matchingStories,
      year: selectedYear,
      categoriesLabel,
      categories: selectedCategories,
      size,
      template,
      pageLogo,
      debug,
      pageIndex: safePageIndex,
      totalPages: pages.length,
      lang,
      siteDomain: settings.siteDomain,
    })
      .catch((error: unknown) => {
        notify(error instanceof Error ? error.message : 'Could not render poster.', 'error');
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    pages,
    safePageIndex,
    matchingStories,
    selectedYear,
    categoriesLabel,
    selectedCategories,
    size,
    template,
    pageLogo,
    debug,
    lang,
    settings.siteDomain,
    notify,
  ]);

  const toggleCategory = (cat: StoryCategory) => {
    setSelectedCategories((prev) => {
      if (prev.includes(cat)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== cat);
      }
      return [...prev, cat];
    });
  };

  const handleDownloadCurrent = async (scale: 1 | 2 = 2) => {
    if (!canvasRef.current || pages.length === 0) return;
    setExporting('current');
    try {
      const blob = await canvasToBlob(canvasRef.current, scale === 1 ? 0.5 : 1);
      downloadBlob(
        blob,
        `gsc-success-stories-${selectedYear}-${size}-p${safePageIndex + 1}-${scale}x.png`
      );
      notify(`Downloaded page ${safePageIndex + 1} (${scale}×).`, 'success');
    } catch {
      notify('Could not export current poster page.', 'error');
    } finally {
      setExporting('none');
    }
  };

  const handleDownloadAll = async () => {
    if (pages.length === 0) return;
    setExporting('all');
    try {
      const offscreen = document.createElement('canvas');
      if (template === 'university-custom') {
        const files: { name: string; blob: Blob }[] = [];
        for (let i = 0; i < pages.length; i += 1) {
          const story = pages[i][0];
          if (!story) continue;
          await renderGroupPoster(offscreen, {
            stories: [story],
            layoutCount: 1,
            allMatchingStories: matchingStories,
            year: selectedYear,
            categoriesLabel,
            categories: selectedCategories,
            size,
            template,
            pageLogo,
            debug,
            pageIndex: i,
            totalPages: pages.length,
            lang,
            siteDomain: settings.siteDomain,
          });
          const slug = story.nameEn
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          files.push({
            name: `${selectedYear}-${slug || 'student'}-${story.id}.png`,
            blob: await canvasToBlob(offscreen),
          });
        }
        if (files.length === 0) throw new Error('No university student posters were rendered.');
        downloadBlob(
          await createStoredZip(files),
          `university-success-stories-${selectedYear}.zip`
        );
        notify(`Downloaded ${files.length} student poster(s) as a ZIP.`, 'success');
        return;
      }
      for (let i = 0; i < pages.length; i += 1) {
        await renderGroupPoster(offscreen, {
          stories: pages[i],
          layoutCount: pages[0]?.length || 0,
          allMatchingStories: matchingStories,
          year: selectedYear,
          categoriesLabel,
          categories: selectedCategories,
          size,
          template,
          pageLogo,
          debug,
          pageIndex: i,
          totalPages: pages.length,
          lang,
          siteDomain: settings.siteDomain,
        });
        const blob = await canvasToBlob(offscreen);
        downloadBlob(blob, `gsc-success-stories-${selectedYear}-${size}-p${i + 1}.png`);
      }
      notify(`Downloaded ${pages.length} poster image(s).`, 'success');
    } catch {
      notify('Could not export posters.', 'error');
    } finally {
      setExporting('none');
    }
  };

  const handleShare = async () => {
    if (!canvasRef.current || pages.length === 0) return;
    try {
      const blob = await canvasToBlob(canvasRef.current);
      const file = new File(
        [blob],
        `gsc-success-stories-${selectedYear}-p${safePageIndex + 1}.png`,
        { type: 'image/png' }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Government Science College Success Stories ${selectedYear}`,
        });
      } else {
        downloadBlob(blob, `gsc-success-stories-${selectedYear}-${size}-p${safePageIndex + 1}.png`);
        notify('Downloaded PNG (image sharing unavailable in this browser).', 'info');
      }
    } catch {
      // user canceled
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
      <div className="mb-6 space-y-2 sm:mb-8">
        <h1 className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight">
          {t.poster.title}
        </h1>
        <p className="max-w-2xl text-[15px] sm:text-base leading-relaxed text-[#C6B6E8]">
          {t.poster.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-12 items-start">
        {/* Controls (collapsible sections, second on mobile so preview + Download stay right at the top) */}
        <div className="order-3 space-y-3 lg:order-1 lg:col-start-1 lg:row-start-2 lg:col-span-4">
          {/* Section 1: Year & Categories */}
          <GlassCard className="overflow-hidden rounded-2xl">
            <button
              type="button"
              onClick={() => toggleSection('data')}
              aria-expanded={openSections.data}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450]/45 transition-colors"
            >
              <span>
                {t.poster.selectYear} &amp; {t.common.category}
              </span>
              <div className="flex items-center gap-2 text-xs font-normal text-[#C6B6E8]">
                <span className="tabular-nums">{selectedYear}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openSections.data ? 'rotate-180' : ''}`}
                />
              </div>
            </button>
            {openSections.data && (
              <div className="space-y-4 border-t border-[#B794F6]/15 px-5 py-4">
                <div>
                  <label htmlFor="poster-year" className="block text-xs font-medium text-[#C6B6E8] mb-1.5">
                    {t.poster.selectYear}
                  </label>
                  <select
                    id="poster-year"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="cosmic-input min-h-[44px] py-2.5 text-base sm:text-sm"
                  >
                    {years.map((y) => (
                      <option key={y} value={y} className="bg-[#1A0B33]">
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#C6B6E8] mb-1.5">{t.poster.selectCategories}</p>
                  <div className="space-y-1">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const checked = selectedCategories.includes(cat);
                      return (
                        <label
                          key={cat}
                          className="flex min-h-[42px] cursor-pointer items-center gap-2.5 text-sm text-[#E8DCFF]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat)}
                            className="h-4 w-4 accent-[#B794F6]"
                          />
                          <span>{t.common.categories[cat]}</span>
                        </label>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setSelectedCategories([...CATEGORY_OPTIONS])}
                      className="min-h-[38px] text-xs font-medium text-[#D3BCFF] hover:text-white"
                    >
                      Select all categories
                    </button>
                  </div>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Section 2: Layout & Students per page */}
          <GlassCard className="overflow-hidden rounded-2xl">
            <button
              type="button"
              onClick={() => toggleSection('layout')}
              aria-expanded={openSections.layout}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450]/45 transition-colors"
            >
              <span>Layout &amp; Students / Page</span>
              <div className="flex items-center gap-2 text-xs font-normal text-[#C6B6E8]">
                <span className="tabular-nums capitalize">{perPage}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openSections.layout ? 'rotate-180' : ''}`}
                />
              </div>
            </button>
            {openSections.layout && (
              <div className="space-y-4 border-t border-[#B794F6]/15 px-5 py-4">
                <div>
                  <p className="text-xs font-medium text-[#C6B6E8] mb-2">Students per page</p>
                  <div className="grid grid-cols-4 gap-2">
                    {PER_PAGE_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => setPerPage(opt.value)}
                        className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-colors tabular-nums ${
                          perPage === opt.value
                            ? 'bg-[#B794F6] text-[#14062B] border-[#B794F6]'
                            : 'border-[#B794F6]/25 text-[#C6B6E8] hover:text-[#F5F0FF] hover:bg-[#2A1450]/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#C6B6E8] mb-2">{t.poster.size}</p>
                  {template === 'university-custom' ? (
                    <p className="text-xs text-[#C6B6E8]">1080 × 1230 (template size)</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {(['square', 'portrait'] as PosterSize[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSize(opt)}
                          className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                            size === opt
                              ? 'bg-[#B794F6] text-[#14062B] border-[#B794F6]'
                              : 'border-[#B794F6]/25 text-[#C6B6E8] hover:text-[#F5F0FF]'
                          }`}
                        >
                          {opt === 'square' ? t.poster.square : t.poster.portrait}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </GlassCard>

        </div>

        {/* Live Canvas Preview */}
        <div className="order-1 flex min-w-0 flex-col items-center gap-4 lg:order-2 lg:col-start-5 lg:row-start-1 lg:row-span-3 lg:col-span-8">
          {loading ? (
            <div className="h-[360px] sm:h-[500px] w-full max-w-[560px] rounded-2xl skeleton-purple" />
          ) : pages.length === 0 ? (
            <GlassCard className="w-full p-12 text-center">
              <p className="text-sm text-[#C6B6E8]">{t.poster.noConsentStories}</p>
            </GlassCard>
          ) : (
            <>
              <div className="relative w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#B794F6]/25 bg-[#100622] shadow-2xl">
                <canvas
                  ref={canvasRef}
                  className="block h-auto w-full"
                  aria-label="Live poster preview"
                />
                {rendering && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#100622]/70 text-xs text-[#D3BCFF]">
                    Rendering preview...
                  </div>
                )}
              </div>

              {pages.length > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={safePageIndex <= 0}
                    onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#B794F6]/25 px-4 py-2 text-xs font-medium text-[#E8DCFF] hover:bg-[#2A1450] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  <span className="text-xs text-[#C6B6E8] tabular-nums">
                    {t.poster.pageLabel} {safePageIndex + 1} {t.poster.ofLabel} {pages.length}
                  </span>
                  <button
                    type="button"
                    disabled={safePageIndex >= pages.length - 1}
                    onClick={() => setPageIndex((p) => Math.min(pages.length - 1, p + 1))}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#B794F6]/25 px-4 py-2 text-xs font-medium text-[#E8DCFF] hover:bg-[#2A1450] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <GlassCard className="order-2 min-w-0 p-4 lg:order-1 lg:col-start-1 lg:row-start-1 lg:col-span-4">
          <p className="mb-2 text-xs font-medium text-[#C6B6E8]">{t.poster.style}</p>
          <ThemeSwatches
            value={template}
            onChange={setTemplate}
            showUniversityTemplate={isSingleStudentPage}
          />
          {template === 'university-custom' && (
            <div className="mt-3">
              <PageLogoSelector value={pageLogo} onChange={setPageLogo} />
            </div>
          )}
        </GlassCard>

        <div className="order-4 flex min-w-0 flex-col gap-3 lg:order-3 lg:col-start-1 lg:row-start-3 lg:col-span-4">
          <div className="relative flex w-full items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={pages.length === 0 || exporting !== 'none' || rendering}
              onClick={() => setQualityMenuOpen((open) => !open)}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-4 py-2.5 text-sm font-bold text-[#14062B] shadow-[0_0_24px_-6px_rgba(183,148,246,0.72)] hover:from-[#DFCEFF] hover:to-[#A47BF0] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>{exporting === 'current' ? 'Generating...' : `Download P.${safePageIndex + 1}`}</span>
            </button>
            {qualityMenuOpen && (
              <div
                role="group"
                aria-label="Download quality"
                className="absolute bottom-full left-0 z-20 mb-2 flex w-full flex-col gap-1 rounded-xl border border-[#B794F6]/30 bg-[#1A0B33] p-2 shadow-xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    setQualityMenuOpen(false);
                    void handleDownloadCurrent(1);
                  }}
                  className="min-h-[42px] rounded-lg px-3 text-left text-sm text-[#E8DCFF] hover:bg-[#2A1450]"
                >
                  Original Quality
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQualityMenuOpen(false);
                    void handleDownloadCurrent(2);
                  }}
                  className="min-h-[42px] rounded-lg px-3 text-left text-sm text-[#E8DCFF] hover:bg-[#2A1450]"
                >
                  2× Quality
                </button>
              </div>
            )}
            <button
              type="button"
              disabled={pages.length === 0}
              onClick={handleShare}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#D3BCFF]/35 bg-[#1D0C3D]/90 px-4 py-2.5 text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Share2 className="h-4 w-4 shrink-0" />
              <span>{t.poster.sharePoster}</span>
            </button>
          </div>
          <GlassCard className="p-4 space-y-2.5 rounded-2xl">
            <p className="text-xs text-[#9884BF] tabular-nums">
              {matchingStories.length} students · {pages.length} page(s) ·{' '}
              {template === 'university-custom'
                ? '2160×2460'
                : size === 'portrait'
                  ? '2160×2700'
                  : '2160×2160'}{' '}
              PNG (2×)
            </p>
            <button
              type="button"
              disabled={pages.length === 0 || exporting !== 'none'}
              onClick={handleDownloadAll}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#B794F6]/30 bg-[#1A0B33] px-4 py-2.5 text-sm font-medium text-[#E8DCFF] hover:bg-[#2A1450] disabled:opacity-50 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>
                {exporting === 'all'
                  ? 'Generating all...'
                  : template === 'university-custom'
                    ? 'Download all students (ZIP)'
                    : 'Download all pages'}
              </span>
            </button>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
