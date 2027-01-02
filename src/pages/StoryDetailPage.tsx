import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Eye,
  ExternalLink,
  Facebook,
  Image as ImageIcon,
  MessageCircle,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../config/cloudinary';
import { CATEGORY_FALLBACK_IMAGE, formatNumber, formatYear } from '../data/catalogs';
import { getCopy } from '../data/i18n';
import {
  addStoryComment,
  deleteStoryComment,
  fetchStoryById,
  fetchStoryVoteInfo,
  recordStoryVisit,
  subscribeStoryComments,
  upvoteStory,
} from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import type { Story, StoryComment } from '../types';
import { ShareButtons } from '../components/stories/ShareButtons';
import { GlassCard, VerifiedBadge } from '../components/ui/Primitives';

const IndividualCardModal = lazy(() =>
  import('../components/poster/IndividualCardModal').then((m) => ({ default: m.IndividualCardModal }))
);

export function StoryDetailPage() {
  const { id = '' } = useParams();
  const { lang, isAdmin, notify } = useApp();
  const t = getCopy(lang);
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [voteCount, setVoteCount] = useState(0);
  const [visitCount, setVisitCount] = useState(0);
  const [hasVoted, setHasVoted] = useState(false);
  const [voting, setVoting] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentBatch, setCommentBatch] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const recordedVisitForId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStory(null);
    setComments([]);
    setVoteCount(0);
    setVisitCount(0);
    setHasVoted(false);
    fetchStoryById(id)
      .then((data) => {
        if (!active) return;
        setStory(data);
        if (data) {
          setVisitCount(data.viewCount ?? 0);
          if (recordedVisitForId.current !== id) {
            recordedVisitForId.current = id;
            void recordStoryVisit(id)
              .then((count) => {
                if (count !== null) setVisitCount(count);
              })
              .catch((error: unknown) => {
                console.error('Could not record story visit:', error);
              });
          }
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

  useEffect(() => {
    if (!story || story.id !== id) return;
    let active = true;
    const unsubscribe = subscribeStoryComments(
      id,
      setComments,
      () => notify('Could not load comments. Please try again later.', 'error')
    );
    fetchStoryVoteInfo(id)
      .then(({ count, voted }) => {
        if (!active) return;
        setVoteCount(count);
        setHasVoted(voted);
      })
      .catch((error: unknown) => {
        console.error('Could not load story votes:', error);
        if (active) notify('Could not load story votes. Please try again later.', 'error');
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [id, story, notify]);

  const handleUpvote = async () => {
    if (voting || hasVoted) return;
    setVoting(true);
    try {
      const created = await upvoteStory(id);
      if (created) {
        setHasVoted(true);
        setVoteCount((count) => count + 1);
      } else {
        setHasVoted(true);
        notify('You have already upvoted this story.', 'info');
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not upvote this story.', 'error');
    } finally {
      setVoting(false);
    }
  };

  const handleCommentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (commenting) return;
    setCommenting(true);
    try {
      await addStoryComment(id, {
        name: commentName,
        batch: commentBatch,
        text: commentText,
      });
      setCommentText('');
      notify('Comment added.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not add your comment.', 'error');
    } finally {
      setCommenting(false);
    }
  };

  const handleCommentDelete = async (commentId: string) => {
    if (!isAdmin || deletingCommentId) return;
    setDeletingCommentId(commentId);
    try {
      await deleteStoryComment(id, commentId);
      notify('Comment removed.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not remove the comment.', 'error');
    } finally {
      setDeletingCommentId(null);
    }
  };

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
  const whatsappDigits = story.whatsappNumber?.replace(/\D/g, '') || '';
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

          <div className="min-w-0 md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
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

              <p className="break-words text-lg font-semibold text-[#D3BCFF]">{story.institution}</p>
            </div>

            <dl className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-4 gap-y-3 border-t border-[#B794F6]/15 pt-5 text-sm">
              <div className="min-w-0">
                <dt className="text-[#9884BF]">{t.common.batch}</dt>
                <dd className="mt-0.5 text-base font-medium text-[#F5F0FF] tabular-nums">{story.hscBatch}</dd>
              </div>
              {story.unit && (
                <div className="min-w-0">
                  <dt className="text-[#9884BF]">{t.common.unit}</dt>
                  <dd className="mt-0.5 break-words text-base font-medium text-[#F5F0FF]">{story.unit}</dd>
                </div>
              )}
              {story.subject && (
                <div className="min-w-0">
                  <dt className="text-[#9884BF]">{t.common.subject}</dt>
                  <dd className="mt-0.5 break-words text-base font-medium text-[#F5F0FF]">{story.subject}</dd>
                </div>
              )}
              {typeof story.meritPosition === 'number' && story.meritPosition > 0 && (
                <div className="min-w-0">
                  <dt className="text-[#9884BF]">{t.common.merit}</dt>
                  <dd className="mt-0.5 text-base font-semibold text-[#B794F6] tabular-nums">
                    #{formatNumber(story.meritPosition, lang)}
                  </dd>
                </div>
              )}
              {story.publicEmail?.trim() && (
                <div className="col-span-2 min-w-0">
                  <dt className="text-[#9884BF]">{lang === 'bn' ? 'ইমেইল' : 'Email'}</dt>
                  <dd className="mt-0.5 break-words text-base font-medium text-[#F5F0FF]">
                    <a
                      href={`mailto:${story.publicEmail.trim()}`}
                      className="[overflow-wrap:anywhere] hover:text-[#D3BCFF]"
                    >
                      {story.publicEmail.trim()}
                    </a>
                  </dd>
                </div>
              )}
              {story.whatsappNumber?.trim() && (
                <div className="col-span-2 min-w-0">
                  <dt className="text-[#9884BF]">{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</dt>
                  <dd className="mt-1.5">
                    {whatsappDigits.length >= 6 && whatsappDigits.length <= 15 ? (
                      <a
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/[0.08] px-3 py-2 text-sm font-semibold text-[#D3BCFF] transition-colors hover:border-emerald-400/55 hover:bg-emerald-400/[0.14] hover:text-white"
                      >
                        <MessageCircle aria-hidden="true" className="h-4 w-4 text-emerald-300" />
                        <span>{story.whatsappNumber.trim()}</span>
                        <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-base font-medium text-[#F5F0FF]">
                        {story.whatsappNumber.trim()}
                      </span>
                    )}
                  </dd>
                </div>
              )}
              {story.facebookUrl && (
                <div className="col-span-2">
                  <dt className="text-[#9884BF]">{t.common.studentFacebookProfile}</dt>
                  <dd className="mt-1.5">
                    <a
                      href={story.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1877F2]/35 bg-[#1877F2]/[0.08] px-3 py-2 text-sm font-semibold text-[#D3BCFF] transition-colors hover:border-[#1877F2]/60 hover:bg-[#1877F2]/[0.14] hover:text-white"
                    >
                      <Facebook aria-hidden="true" className="h-4 w-4 text-[#4D9BFF]" />
                      <span>{t.common.viewFacebookProfile}</span>
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            {(story.selfSubmitted || story.submittedByName?.trim()) && (
              <p className="text-[11px] leading-tight text-[#9884BF]">
                {lang === 'bn' ? 'যুক্ত করেছেন: ' : 'Added by: '}
                {story.selfSubmitted
                  ? lang === 'bn' ? 'শিক্ষার্থী নিজে জমা দিয়েছেন' : 'Submitted by the student'
                  : story.submittedByName?.trim()}
              </p>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Full story */}
      <GlassCard className="p-6 sm:p-9 space-y-6">
        {story.story?.trim() && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#F5F0FF]">
              {lang === 'bn' ? 'ভর্তির যাত্রা' : 'Admission Journey'}
            </h2>
            <div className="space-y-4 text-base leading-[1.78] text-[#E5DAFA] whitespace-pre-line max-w-[70ch]">
              {story.story}
            </div>
          </div>
        )}

        {story.advice?.trim() && (
          <div className={story.story?.trim() ? 'border-t border-[#B794F6]/15 pt-6 space-y-3' : 'space-y-3'}>
            <h2 className="text-lg font-semibold text-[#D3BCFF]">
              {lang === 'bn' ? 'জুনিয়রদের জন্য পরামর্শ' : 'Advice for juniors'}
            </h2>
            <p className="text-base leading-[1.75] text-[#D7CBEF] whitespace-pre-line max-w-[70ch]">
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

      <GlassCard className="p-6 sm:p-8 space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ThumbsUp aria-hidden="true" className="h-5 w-5 text-[#D3BCFF]" />
            <div>
              <h2 className="text-lg font-semibold text-[#F5F0FF]">
                {lang === 'bn' ? 'গল্পটিকে সমর্থন করুন' : 'Support this story'}
              </h2>
              <p className="text-sm text-[#C6B6E8]">
                <Eye aria-hidden="true" className="mr-1 inline h-4 w-4 align-[-2px]" />
                {formatNumber(visitCount, lang)} {lang === 'bn' ? 'টি ভিজিট' : 'visits'}
                <span className="mx-2 text-[#9884BF]" aria-hidden="true">·</span>
                <ThumbsUp aria-hidden="true" className="mr-1 inline h-4 w-4 align-[-2px]" />
                {formatNumber(voteCount, lang)} {lang === 'bn' ? 'টি আপভোট' : voteCount === 1 ? 'upvote' : 'upvotes'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleUpvote()}
            disabled={voting || hasVoted}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ThumbsUp aria-hidden="true" className="h-4 w-4" />
            {hasVoted
              ? lang === 'bn' ? 'আপভোট করেছেন' : 'Upvoted'
              : voting
                ? lang === 'bn' ? 'দেওয়া হচ্ছে...' : 'Upvoting...'
                : lang === 'bn' ? 'আপভোট' : 'Upvote'}
          </button>
        </section>

        <section className="space-y-4 border-t border-[#B794F6]/15 pt-5">
          <button
            type="button"
            aria-expanded={commentsOpen}
            aria-controls="story-comments-panel"
            onClick={() => setCommentsOpen((open) => !open)}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
          >
            <span className="flex items-center gap-2">
              <MessageCircle aria-hidden="true" className="h-4 w-4 text-[#D3BCFF]" />
              <span className="text-lg font-semibold text-[#F5F0FF]">
                {lang === 'bn' ? 'মন্তব্য' : 'Comments'}
              </span>
              <span className="text-xs text-[#9884BF]">({comments.length})</span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 text-[#C6B6E8] transition-transform ${commentsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <div
            id="story-comments-panel"
            hidden={!commentsOpen}
            className="space-y-4"
          >
            <form onSubmit={handleCommentSubmit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs text-[#C6B6E8]">
                  {lang === 'bn' ? 'নাম' : 'Name'}
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={commentName}
                    onChange={(event) => setCommentName(event.target.value)}
                    className="cosmic-input mt-1 min-h-[44px] text-base sm:text-sm"
                    autoComplete="name"
                  />
                </label>
                <label className="block text-xs text-[#C6B6E8]">
                  {lang === 'bn' ? 'এইচএসসি ব্যাচ' : 'HSC batch'}
                  <input
                    required
                    pattern="[0-9]{4}(-[0-9]{2,4})?"
                    maxLength={12}
                    placeholder="2024"
                    value={commentBatch}
                    onChange={(event) => setCommentBatch(event.target.value)}
                    className="cosmic-input mt-1 min-h-[44px] text-base tabular-nums sm:text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs text-[#C6B6E8]">
                {lang === 'bn' ? 'আপনার মন্তব্য' : 'Your comment'}
                <textarea
                  required
                  maxLength={1000}
                  rows={3}
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  className="cosmic-input mt-1 resize-y text-base sm:text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={commenting || !commentName.trim() || !commentBatch.trim() || !commentText.trim()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#B794F6]/30 bg-[#2A1450]/80 px-4 py-2 text-sm font-semibold text-[#F5F0FF] hover:bg-[#3D1D73] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
                {commenting
                  ? lang === 'bn' ? 'পাঠানো হচ্ছে...' : 'Posting...'
                  : lang === 'bn' ? 'মন্তব্য করুন' : 'Post comment'}
              </button>
            </form>

            <div className="divide-y divide-[#B794F6]/10">
              {comments.map((comment) => (
                <article key={comment.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F5F0FF]">
                      {comment.name}
                      <span className="ml-2 text-xs font-normal text-[#9884BF]">
                        HSC {comment.batch}
                      </span>
                    </p>
                    <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-[#D7CBEF]">
                      {comment.text}
                    </p>
                    {comment.createdAt && (
                      <time className="mt-1 block text-[11px] text-[#9884BF]">
                        {comment.createdAt.toDate().toLocaleDateString()}
                      </time>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      aria-label="Remove comment"
                      title="Remove comment"
                      disabled={deletingCommentId === comment.id}
                      onClick={() => void handleCommentDelete(comment.id)}
                      className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )}
                </article>
              ))}
              {!comments.length && (
                <p className="py-4 text-sm text-[#9884BF]">
                  {lang === 'bn' ? 'এখনো কোনো মন্তব্য নেই।' : 'No comments yet.'}
                </p>
              )}
            </div>
          </div>
        </section>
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
