import { useEffect, useState } from 'react';
import { ArrowUpRight, Quote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../config/cloudinary';
import { CATEGORY_FALLBACK_IMAGE } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { fetchPublishedStories } from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import type { Story } from '../types';
import { GlassCard } from '../components/ui/Primitives';

const ADVICE_PREVIEW_LENGTH = 220;

function getAdvicePreview(advice: string): string {
  const text = advice.trim().replace(/\s+/g, ' ');
  if (text.length <= ADVICE_PREVIEW_LENGTH) return text;

  const preview = text.slice(0, ADVICE_PREVIEW_LENGTH - 1);
  const lastSpace = preview.lastIndexOf(' ');
  return `${preview.slice(0, lastSpace > 0 ? lastSpace : preview.length).trimEnd()}…`;
}

export function SeniorAdvicesPage() {
  const { lang } = useApp();
  const t = getCopy(lang);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    updatePageMeta({
      title: 'Senior Advices – Government Science College Success Stories',
      description:
        'Advice for juniors from Government Science College seniors admitted to universities and medical colleges.',
    });

    let active = true;
    fetchPublishedStories(500)
      .then((publishedStories) => {
        if (active) {
          setStories(
            publishedStories
              .filter((story) => story.advice?.trim())
              .sort(
                (a, b) =>
                  (b.viewCount ?? 0) - (a.viewCount ?? 0) ||
                  (b.publishedAt?.toMillis() ?? 0) - (a.publishedAt?.toMillis() ?? 0)
              )
          );
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleImageError = (storyId: string) => {
    setFailedImages((previous) => {
      if (previous.has(storyId)) return previous;
      return new Set(previous).add(storyId);
    });
  };

  return (
    <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
      <header className="mb-6 space-y-2 sm:mb-8">
        <h1 className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight">
          {t.nav.advices}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#C6B6E8] sm:text-base">
          {lang === 'bn'
            ? 'বিশ্ববিদ্যালয় ও মেডিকেলে ভর্তি হওয়া সিনিয়রদের অভিজ্ঞতা ও পরামর্শ থেকে শিখুন।'
            : 'Learn from the experience and advice of seniors admitted to universities and medical colleges.'}
        </p>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-64 rounded-2xl skeleton-purple" />
          ))}
        </div>
      ) : error ? (
        <GlassCard className="p-8 text-center text-sm text-[#C6B6E8]">
          {t.common.errorLoading}
        </GlassCard>
      ) : stories.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <h2 className="text-lg font-semibold text-[#F5F0FF]">
            {lang === 'bn' ? 'এখনো কোনো পরামর্শ প্রকাশিত হয়নি' : 'No senior advice published yet'}
          </h2>
          <p className="mt-2 text-sm text-[#C6B6E8]">
            {lang === 'bn'
              ? 'সিনিয়রদের পরামর্শ প্রকাশিত হলে এখানে দেখা যাবে।'
              : 'Advice from seniors will appear here once published.'}
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => {
            const name =
              lang === 'bn' && story.nameBn?.trim() ? story.nameBn.trim() : story.nameEn;
            const fallbackImage = CATEGORY_FALLBACK_IMAGE[story.category];
            const photo =
              !failedImages.has(story.id) && story.photoUrl
                ? getOptimizedImageUrl(story.photoUrl, 480, 480)
                : fallbackImage;

            return (
              <Link
                key={story.id}
                to={`/stories/${story.id}`}
                className="group focus-visible:rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D3BCFF]"
              >
                <GlassCard className="flex h-full flex-col overflow-hidden transition-colors group-hover:border-[#B794F6]/50">
                  <div className="flex items-center gap-3 border-b border-[#B794F6]/15 p-4">
                    <img
                      src={photo}
                      alt={name}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(story.id)}
                      className="h-16 w-16 shrink-0 rounded-xl bg-[#1A0B33] object-cover object-top"
                    />
                    <div className="min-w-0">
                      <h2 className="line-clamp-1 font-semibold text-[#F5F0FF] group-hover:text-[#D3BCFF]">
                        {name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm text-[#D3BCFF]">
                        {story.institution}
                      </p>
                      <p className="mt-1 text-xs text-[#9884BF]">
                        {t.common.categories[story.category]}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <Quote aria-hidden="true" className="mb-2 h-5 w-5 text-[#B794F6]" />
                    <p className="flex-1 whitespace-pre-line text-sm leading-relaxed text-[#D7CBEF]">
                      {getAdvicePreview(story.advice ?? '')}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D3BCFF]">
                      {lang === 'bn' ? 'সম্পূর্ণ পরামর্শ পড়ুন' : 'Read full advice'}
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
