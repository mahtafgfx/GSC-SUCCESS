import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getOptimizedImageUrl } from '../../config/cloudinary';
import { CATEGORY_FALLBACK_IMAGE, formatNumber, formatYear } from '../../data/catalogs';
import { getCopy } from '../../data/i18n';
import type { Story } from '../../types';
import { VerifiedBadge } from '../ui/Primitives';

export function StoryCard({
  story,
  compactMobile = false,
  onNavigate,
}: {
  story: Story;
  compactMobile?: boolean;
  onNavigate?: () => void;
}) {
  const { lang } = useApp();
  const t = getCopy(lang);
  const [imgFailed, setImgFailed] = useState(false);

  const displayName =
    lang === 'bn' && story.nameBn?.trim() ? story.nameBn.trim() : story.nameEn;
  const src = !imgFailed
    ? getOptimizedImageUrl(story.photoUrl, 480, 480) || CATEGORY_FALLBACK_IMAGE[story.category]
    : CATEGORY_FALLBACK_IMAGE[story.category];

  return (
    <Link
      to={`/stories/${story.id}`}
      onClick={onNavigate}
      className={`group glass-surface glass-hover flex h-full overflow-hidden rounded-2xl focus-visible:ring-2 focus-visible:ring-[#D3BCFF] ${
        compactMobile ? 'flex-row items-center gap-3 p-3 md:flex-col md:items-stretch md:gap-0 md:p-0' : 'flex-col'
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-[#1A0B33] ${
          compactMobile
            ? 'h-[84px] w-[84px] rounded-xl md:h-auto md:w-full md:aspect-[4/3] md:rounded-none'
            : 'aspect-[4/3] w-full'
        }`}
      >
        <img
          src={src}
          alt={displayName}
          width={480}
          height={360}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#100622]/90 via-[#100622]/15 to-transparent ${
            compactMobile ? 'hidden md:block' : ''
          }`}
          aria-hidden="true"
        />
        <div
          className={`absolute bottom-3 left-4 right-4 items-end justify-between gap-2 ${
            compactMobile ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#E8DCFF]">
            <span>{t.common.categories[story.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatYear(story.admissionYear, lang)}</span>
          </div>
          {story.verified && <VerifiedBadge label={t.common.verified} />}
        </div>
      </div>

      <div
        className={`flex min-w-0 flex-1 flex-col ${
          compactMobile ? 'justify-center py-0.5 md:p-4 lg:p-5' : 'p-5'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[15px] md:text-base font-semibold leading-snug text-[#F5F0FF] group-hover:text-[#D3BCFF] transition-colors line-clamp-1 md:line-clamp-2">
            {displayName}
          </h3>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9884BF] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D3BCFF]" />
        </div>

        <p className="mt-1 text-[13px] md:text-sm font-medium text-[#D3BCFF] line-clamp-1">
          {story.institution}
        </p>

        {compactMobile && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs md:hidden">
            {typeof story.meritPosition === 'number' && story.meritPosition > 0 && (
              <span className="font-semibold text-[#B794F6] tabular-nums">
                {t.common.merit} #{formatNumber(story.meritPosition, lang)}
              </span>
            )}
            <span className="text-[#9884BF] tabular-nums">
              {t.common.categories[story.category]} · {formatYear(story.admissionYear, lang)}
            </span>
          </div>
        )}

        <p className={`mt-1 text-xs text-[#9884BF] line-clamp-1 tabular-nums ${compactMobile ? 'hidden md:block' : ''}`}>
          {(() => {
            const parts: string[] = [];
            if (story.unit?.trim()) parts.push(story.unit.trim());
            if (
              story.subject?.trim() &&
              story.subject.trim().toLowerCase() !== story.unit?.trim().toLowerCase()
            ) {
              parts.push(story.subject.trim());
            }
            parts.push(
              `${lang === 'bn' ? 'এইচএসসি' : 'HSC'} ${
                lang === 'bn'
                  ? story.hscBatch.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
                  : story.hscBatch
              }`
            );
            return parts.join(' · ');
          })()}
        </p>

        {typeof story.meritPosition === 'number' && story.meritPosition > 0 && (
          <p className={`mt-2.5 text-xs font-semibold text-[#B794F6] tabular-nums ${compactMobile ? 'hidden md:block' : ''}`}>
            {t.common.merit} #{formatNumber(story.meritPosition, lang)}
          </p>
        )}

        {story.story?.trim() && (
          <p className={`mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#C6B6E8] ${compactMobile ? 'hidden md:block' : ''}`}>
            {story.story}
          </p>
        )}
      </div>
    </Link>
  );
}
