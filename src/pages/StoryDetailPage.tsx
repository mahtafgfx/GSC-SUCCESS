import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../config/cloudinary';
import { CATEGORY_FALLBACK_IMAGE, formatNumber, formatYear } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { fetchStoryById } from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import type { Story } from '../types';
import { ShareButtons } from '../components/stories/ShareButtons';
import { GlassCard, VerifiedBadge } from '../components/ui/Primitives';

const IndividualCardModal = lazy(() =>
  import('../components/poster/IndividualCardModal').then((m) => ({ default: m.IndividualCardModal }))
);

export function StoryDetailPage() {
  const { id = '' } = useParams();
  const { lang } = useApp();
  const t = getCopy(lang);
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchStoryById(id)
      .then((data) => {
        if (!active) return;
        setStory(data);
        if (data) {
          updatePageMeta({
            title: `${data.nameEn} — ${data.institution} | Government Science College Success Stories`,
            description:
              data.story?.trim().slice(0, 155) ||
              `${data.nameEn} (HSC ${data.hscBatch}) from Government Science College admitted to ${data.institution}.`,
            image: data.photoUrl || undefined,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-6">
        <div className="h-6 w-32 rounded skeleton-purple" />
        <div className="h-72 w-full rounded-2xl skeleton-purple" />
        <div className="h-40 w-full rounded-2xl skeleton-purple" />
      </div>
    );
  }

  if (!story) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <GlassCard className="p-10 space-y-4">
          <h1 className="text-2xl font-bold text-[#F5F0FF]">Story not found</h1>
          <p className="text-sm text-[#C6B6E8]">
            This story may have been removed or is not yet approved.
          </p>
          <Link
            to="/stories"
            className="inline-flex items-center gap-2 rounded-xl bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all stories
          </Link>
        </GlassCard>
      </div>
    );
  }

  const displayName =
    lang === 'bn' && story.nameBn?.trim() ? story.nameBn.trim() : story.nameEn;
  const imgSrc = !imgFailed
    ? getOptimizedImageUrl(story.photoUrl, 720, 720) || CATEGORY_FALLBACK_IMAGE[story.category]
    : CATEGORY_FALLBACK_IMAGE[story.category];

  return (
    <article className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10 space-y-6 sm:space-y-8">
      <Link
        to="/stories"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#D3BCFF] hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.latest.viewAll}</span>
      </Link>

      {/* Header card */}
      <GlassCard className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 bg-[#1A0B33] aspect-square md:aspect-auto">
            <img
              src={imgSrc}
              alt={displayName}
              width={720}
              height={720}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top"
            />
          </div>

          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#C6B6E8]">
                <span>{t.common.categories[story.category]}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatYear(story.admissionYear, lang)}</span>
                {story.verified && (
                  <>
                    <span aria-hidden="true">·</span>
                    <VerifiedBadge label={t.common.verified} />
                  </>
                )}
              </div>

              <h1 className="text-[clamp(1.7rem,3vw,2.35rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight">
                {displayName}
              </h1>
              {lang === 'en' && story.nameBn?.trim() && (
                <p className="text-base text-[#C6B6E8]">{story.nameBn}</p>
              )}

              <p className="text-lg font-semibold text-[#D3BCFF]">{story.institution}</p>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#B794F6]/15 pt-5 text-xs">
              <div>
                <dt className="text-[#9884BF]">{t.common.college}</dt>
                <dd className="mt-0.5 font-medium text-[#F5F0FF]">{story.college}</dd>
              </div>
              <div>
                <dt className="text-[#9884BF]">{t.common.batch}</dt>
                <dd className="mt-0.5 font-medium text-[#F5F0FF] tabular-nums">{story.hscBatch}</dd>
              </div>
              {story.unit && (
                <div>
                  <dt className="text-[#9884BF]">{t.common.unit}</dt>
                  <dd className="mt-0.5 font-medium text-[#F5F0FF]">{story.unit}</dd>
                </div>
              )}
              {story.subject && (
                <div>
                  <dt className="text-[#9884BF]">{t.common.subject}</dt>
                  <dd className="mt-0.5 font-medium text-[#F5F0FF]">{story.subject}</dd>
                </div>
              )}
              {typeof story.meritPosition === 'number' && story.meritPosition > 0 && (
                <div>
                  <dt className="text-[#9884BF]">{t.common.merit}</dt>
                  <dd className="mt-0.5 font-semibold text-[#B794F6] tabular-nums">
                    #{formatNumber(story.meritPosition, lang)}
                  </dd>
                </div>
              )}
              {(story.selfSubmitted || story.submittedByName?.trim()) && (
                <div>
                  <dt className="text-[#9884BF]">
                    {lang === 'bn' ? 'যুক্ত করেছেন' : 'Added by'}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#F5F0FF]">
                    {story.selfSubmitted
                      ? lang === 'bn' ? 'নিজেই' : 'Self'
                      : story.submittedByName?.trim()}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </GlassCard>

      {/* Full story */}
      <GlassCard className="p-6 sm:p-9 space-y-6">
        {story.story?.trim() && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#F5F0FF]">
              {lang === 'bn' ? 'সাফল্যের গল্প' : 'Admission journey'}
            </h2>
            <div className="space-y-4 text-[15px] leading-[1.78] text-[#E5DAFA] whitespace-pre-line max-w-[70ch]">
              {story.story}
            </div>
          </div>
        )}

        {story.advice?.trim() && (
          <div className={story.story?.trim() ? 'border-t border-[#B794F6]/15 pt-6 space-y-3' : 'space-y-3'}>
            <h2 className="text-lg font-semibold text-[#D3BCFF]">
              {lang === 'bn' ? 'জুনিয়রদের জন্য পরামর্শ' : 'Advice for juniors'}
            </h2>
            <p className="text-[15px] leading-[1.75] text-[#D7CBEF] whitespace-pre-line max-w-[70ch]">
              {story.advice}
            </p>
          </div>
        )}

        <div className={`flex flex-wrap items-center justify-between gap-4 ${(story.story?.trim() || story.advice?.trim()) ? 'border-t border-[#B794F6]/15 pt-6' : ''}`}>
          <button
            type="button"
            onClick={() => setCardOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#D3BCFF]/35 bg-[#2A1450]/80 px-5 py-2.5 text-sm font-semibold text-[#F5F0FF] hover:bg-[#3D1D73] transition-colors"
          >
            <ImageIcon className="h-4 w-4 text-[#D3BCFF]" />
            <span>{t.poster.singleTitle}</span>
          </button>
        </div>
      </GlassCard>

      {/* Share & Report */}
      <GlassCard className="p-6 sm:p-7">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <section aria-labelledby="share-story-heading" className="min-w-0 space-y-3">
            <div>
              <h2 id="share-story-heading" className="text-sm font-semibold text-[#F5F0FF]">
                {t.common.shareThisStory}
              </h2>
              <p className="mt-1 text-xs text-[#9884BF]">
                {lang === 'bn'
                  ? 'গল্পের লিংকটি বন্ধুদের সঙ্গে শেয়ার করুন।'
                  : 'Share a link to this story with friends.'}
              </p>
            </div>
            <ShareButtons
              title={`${displayName} — ${story.institution}`}
              text={
                story.story?.trim().slice(0, 120) ||
                `${displayName} (HSC ${story.hscBatch}) · Government Science College Success Stories`
              }
            />
          </section>

          {story.facebookUrl && (
            <section
              aria-labelledby="student-facebook-heading"
              className="rounded-2xl border border-[#1877F2]/30 bg-[#1877F2]/[0.07] p-4 md:min-w-56"
            >
              <h2 id="student-facebook-heading" className="text-xs font-medium text-[#C6B6E8]">
                {t.common.studentFacebookProfile}
              </h2>
              <a
                href={story.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#D3BCFF] hover:text-white transition-colors"
              >
                <span>{t.common.viewFacebookProfile}</span>
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              </a>
            </section>
          )}
        </div>

        <div className="mt-5 border-t border-[#B794F6]/15 pt-4 text-right">
          <Link
            to={`/report?storyId=${encodeURIComponent(story.id)}&title=${encodeURIComponent(story.nameEn)}`}
            className="text-xs text-[#9884BF] hover:text-[#D3BCFF] transition-colors whitespace-nowrap"
          >
            {t.footer.reportMistake}
          </Link>
        </div>
      </GlassCard>

      {cardOpen && (
        <Suspense fallback={null}>
          <IndividualCardModal story={story} open={cardOpen} onClose={() => setCardOpen(false)} />
        </Suspense>
      )}
    </article>
  );
}
