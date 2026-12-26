import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatNumber } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { fetchPublishedStories } from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import {
  exportStatisticsFigure,
  type CategoryStatItem,
  type StatisticsFigureKind,
} from '../lib/statisticsRenderer';
import type { Story } from '../types';
import { GlassCard } from '../components/ui/Primitives';

const COLORS = ['#B794F6', '#9061E0', '#D3BCFF', '#9D7DD8', '#7F6AD6', '#6A3FB5'];

export function StatisticsPage() {
  const { lang, notify } = useApp();
  const t = getCopy(lang);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<StatisticsFigureKind | null>(null);

  useEffect(() => {
    updatePageMeta({
      title: 'Statistics – Government Science College Success Stories',
      description: 'Year-by-year charts of Government Science College student admissions across Medical, University, and Engineering.',
    });
    fetchPublishedStories(500)
      .then(setStories)
      .finally(() => setLoading(false));
  }, []);

  const byYear = useMemo(() => {
    const map = new Map<
      number,
      {
        year: number;
        Medical: number;
        University: number;
        'Abroad University': number;
        'Agriculture University': number;
        Engineering: number;
        Other: number;
      }
    >();
    for (const s of stories) {
      const row = map.get(s.admissionYear) ?? {
        year: s.admissionYear,
        Medical: 0,
        University: 0,
        'Abroad University': 0,
        'Agriculture University': 0,
        Engineering: 0,
        Other: 0,
      };
      row[s.category] += 1;
      map.set(s.admissionYear, row);
    }
    return [...map.values()].sort((a, b) => a.year - b.year);
  }, [stories]);

  const byCategory: CategoryStatItem[] = useMemo(() => {
    const items: CategoryStatItem[] = [
      { key: 'Medical', name: t.common.categories.Medical, value: stories.filter((s) => s.category === 'Medical').length },
      { key: 'University', name: t.common.categories.University, value: stories.filter((s) => s.category === 'University').length },
      { key: 'Abroad University', name: t.common.categories['Abroad University'], value: stories.filter((s) => s.category === 'Abroad University').length },
      { key: 'Agriculture University', name: t.common.categories['Agriculture University'], value: stories.filter((s) => s.category === 'Agriculture University').length },
      { key: 'Engineering', name: t.common.categories.Engineering, value: stories.filter((s) => s.category === 'Engineering').length },
      { key: 'Other', name: t.common.categories.Other, value: stories.filter((s) => s.category === 'Other').length },
    ];
    return items.filter((i) => i.value > 0);
  }, [stories, t.common.categories]);

  const topInstitutions = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stories) {
      map.set(s.institution, (map.get(s.institution) ?? 0) + 1);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));
  }, [stories]);

  async function handleDownload(kind: StatisticsFigureKind) {
    if (stories.length === 0 || downloading) return;
    setDownloading(kind);
    try {
      await exportStatisticsFigure(kind, {
        byYear,
        byCategory,
        topInstitutions,
        total: stories.length,
        lang,
        categoryLabels: t.common.categories,
      });
      notify(lang === 'bn' ? 'পরিসংখ্যানের ছবি ডাউনলোড হয়েছে।' : 'Statistics figure downloaded.', 'success');
    } catch {
      notify(lang === 'bn' ? 'ছবি ডাউনলোড করা যায়নি।' : 'Could not download the figure.', 'error');
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight">
            {t.nav.stats}
          </h1>
          <p className="text-[15px] sm:text-base text-[#C6B6E8]">
            {lang === 'bn'
              ? 'সরকারি বিজ্ঞান কলেজের প্রকাশিত গল্পগুলোর সালভিত্তিক পরিসংখ্যান।'
              : 'Year-by-year overview of published Government Science College admission stories.'}
          </p>
        </div>

        {!loading && stories.length > 0 && (
          <button
            type="button"
            onClick={() => void handleDownload('full')}
            disabled={downloading !== null}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-5 py-2.5 text-sm font-bold text-[#14062B] shadow-[0_0_22px_-6px_rgba(183,148,246,0.7)] hover:from-[#DFCEFF] hover:to-[#A47BF0] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>
              {downloading === 'full'
                ? lang === 'bn' ? 'তৈরি হচ্ছে…' : 'Preparing…'
                : lang === 'bn' ? 'পরিসংখ্যান ডাউনলোড (PNG)' : 'Download Figure (PNG)'}
            </span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-80 w-full rounded-2xl skeleton-purple" />
      ) : stories.length === 0 ? (
        <GlassCard className="p-12 text-center text-sm text-[#C6B6E8]">
          {t.common.noStoriesDesc}
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <GlassCard className="lg:col-span-8 p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#F5F0FF]">
                  {lang === 'bn' ? 'সালভিত্তিক সফল শিক্ষার্থী' : 'Achievers by year'}
                </h2>
                <button
                  type="button"
                  onClick={() => void handleDownload('year')}
                  disabled={downloading !== null}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#B794F6]/30 bg-[#2A1450]/70 px-3.5 py-1.5 text-xs font-medium text-[#D3BCFF] hover:border-[#D3BCFF]/60 hover:bg-[#3D1D73]/70 transition-colors disabled:opacity-60 whitespace-nowrap"
                  aria-label={lang === 'bn' ? 'সালভিত্তিক চার্ট ডাউনলোড করুন' : 'Download Achievers by year chart'}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{downloading === 'year' ? '…' : 'PNG'}</span>
                </button>
              </div>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byYear}>
                    <CartesianGrid stroke="rgba(183,148,246,0.12)" strokeDasharray="3 3" />
                    <XAxis dataKey="year" tick={{ fill: '#9884BF', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#9884BF', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1A0B33',
                        border: '1px solid rgba(183,148,246,0.35)',
                        borderRadius: '12px',
                        color: '#F5F0FF',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#C6B6E8' }} />
                    <Bar dataKey="Medical" stackId="a" fill="#D3BCFF" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="University" stackId="a" fill="#B794F6" />
                    <Bar dataKey="Abroad University" stackId="a" fill="#7F6AD6" />
                    <Bar dataKey="Agriculture University" stackId="a" fill="#9D7DD8" />
                    <Bar dataKey="Engineering" stackId="a" fill="#9061E0" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-4 p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#F5F0FF]">
                  {lang === 'bn' ? 'বিভাগভিত্তিক অংশ' : 'Category share'}
                </h2>
                <button
                  type="button"
                  onClick={() => void handleDownload('category')}
                  disabled={downloading !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#B794F6]/30 bg-[#2A1450]/70 px-3 py-1.5 text-xs font-medium text-[#D3BCFF] hover:border-[#D3BCFF]/60 hover:bg-[#3D1D73]/70 transition-colors disabled:opacity-60 whitespace-nowrap"
                  aria-label={lang === 'bn' ? 'বিভাগভিত্তিক চার্ট ডাউনলোড করুন' : 'Download Category share chart'}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{downloading === 'category' ? '…' : 'PNG'}</span>
                </button>
              </div>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byCategory}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={58}
                      outerRadius={94}
                      paddingAngle={3}
                    >
                      {byCategory.map((entry, idx) => (
                        <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1A0B33',
                        border: '1px solid rgba(183,148,246,0.35)',
                        borderRadius: '12px',
                        color: '#F5F0FF',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[#F5F0FF]">
                {lang === 'bn' ? 'শীর্ষ প্রতিষ্ঠানসমূহ' : 'Top institutions'}
              </h2>
              <button
                type="button"
                onClick={() => void handleDownload('institutions')}
                disabled={downloading !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#B794F6]/30 bg-[#2A1450]/70 px-3 py-1.5 text-xs font-medium text-[#D3BCFF] hover:border-[#D3BCFF]/60 hover:bg-[#3D1D73]/70 transition-colors disabled:opacity-60 whitespace-nowrap"
                aria-label={lang === 'bn' ? 'শীর্ষ প্রতিষ্ঠানের তালিকা ডাউনলোড করুন' : 'Download Top institutions figure'}
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloading === 'institutions' ? '…' : 'PNG'}</span>
              </button>
            </div>
            <div className="divide-y divide-[#B794F6]/12">
              {topInstitutions.map((row) => (
                <div key={row.name} className="flex items-center justify-between py-3 text-sm">
                  <span className="text-[#E8DCFF]">{row.name}</span>
                  <span className="font-semibold text-[#D3BCFF] tabular-nums">
                    {formatNumber(row.count, lang)}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}
