import { useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ChevronDown, ImagePlus, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isCloudinaryConfigured, uploadToCloudinary } from '../config/cloudinary';
import {
  DEFAULT_SETTINGS,
  DEFAULT_YEAR,
  FIXED_COLLEGE,
  getInstitutionsByCategory,
} from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { createSubmission, fetchSiteSettings } from '../lib/firestore';
import { cropAndCompressImage } from '../lib/imageProcessor';
import { updatePageMeta } from '../lib/seo';
import {
  submissionSchema,
  type SubmissionFormInput,
  type SubmissionFormValues,
} from '../lib/validation';
import type { SiteSettings } from '../types';
import { GlassCard, Reveal } from '../components/ui/Primitives';

const COOLDOWN_KEY = 'gscitc_last_submit_ts';
const COOLDOWN_MS = 60 * 1000;

export function SubmitPage() {
  const { lang, notify } = useApp();
  const t = getCopy(lang);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [adviceOpen, setAdviceOpen] = useState(false);

  // Student photo cropper state
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [offsetY, setOffsetY] = useState(-0.3);
  const [photoError, setPhotoError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SubmissionFormInput, unknown, SubmissionFormValues>({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      nameEn: '',
      nameBn: '',
      hscBatch: String(DEFAULT_YEAR),
      admissionYear: DEFAULT_YEAR,
      college: FIXED_COLLEGE,
      category: 'University',
      institution: '',
      unit: '',
      subject: '',
      meritPosition: null,
      story: '',
      advice: '',
      whatsappNumber: '',
      facebookUrl: '',
      publicEmail: '',
      phone: '',
      email: '',
      submittedByName: '',
      selfSubmitted: false,
      isGscStudent: false,
      consent: false,
      website: '',
    },
  });

  const selectedCategory = watch('category');
  const isSelfSubmitted = watch('selfSubmitted');
  const categoryInstitutions =
    selectedCategory === 'Other'
      ? []
      : getInstitutionsByCategory(selectedCategory, settings.institutionsByCategory);
  const yearOptions = Array.from(new Set([DEFAULT_YEAR, ...settings.years])).sort((a, b) => b - a);

  useEffect(() => {
    updatePageMeta({
      title: 'Share Your Success Story – Government Science College Success Stories',
      description:
        'Share your medical, university, or engineering admission story as a Government Science College student. No account required.',
    });
    void fetchSiteSettings().then(setSettings);
  }, []);

  useEffect(() => {
    if (!photoFile) return;
    let active = true;
    void cropAndCompressImage(photoFile, {
      square: true,
      maxDimension: 640,
      quality: 0.82,
      zoom,
      offsetY,
    })
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.previewUrl);
          return;
        }
        setPhotoBlob(res.blob);
        setPhotoPreview((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return res.previewUrl;
        });
        setPhotoError('');
      })
      .catch((err) => {
        if (active) setPhotoError(err instanceof Error ? err.message : 'Invalid photo');
      });
    return () => {
      active = false;
    };
  }, [photoFile, zoom, offsetY]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please upload a JPG, PNG, or WebP image.');
      return;
    }
    setPhotoFile(file);
    setZoom(1);
    setOffsetY(-0.3);
  };

  const onSubmit = async (values: SubmissionFormValues) => {
    // Honeypot check (silent discard for bots)
    if (values.website && values.website.trim().length > 0) {
      setSubmittedId('pending');
      return;
    }

    // Submit cooldown check
    try {
      const lastTs = Number(localStorage.getItem(COOLDOWN_KEY) || '0');
      if (Date.now() - lastTs < COOLDOWN_MS) {
        notify(t.submit.cooldownMsg, 'error');
        return;
      }
    } catch {
      // ignore storage errors
    }

    setSubmitting(true);
    try {
      let photoUrl = '';

      if (photoBlob) {
        if (!isCloudinaryConfigured) {
          notify(
            'Photo upload skipped: configure VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in env vars.',
            'info'
          );
        } else {
          const uploaded = await uploadToCloudinary(photoBlob, 'student-photo.webp');
          photoUrl = uploaded.url;
        }
      }

      const id = await createSubmission(
        { ...values, college: FIXED_COLLEGE },
        photoUrl,
        ''
      );
      try {
        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      setSubmittedId(id);
      reset({
        nameEn: '',
        nameBn: '',
        hscBatch: String(DEFAULT_YEAR),
        admissionYear: DEFAULT_YEAR,
        college: FIXED_COLLEGE,
        category: 'University',
        institution: '',
        unit: '',
        subject: '',
        meritPosition: null,
        story: '',
        advice: '',
        whatsappNumber: '',
        facebookUrl: '',
        publicEmail: '',
        phone: '',
        email: '',
        submittedByName: '',
        selfSubmitted: false,
        isGscStudent: false,
        consent: false,
        website: '',
      });
      setPhotoFile(null);
      setPhotoBlob(null);
      setPhotoPreview('');
      setJourneyOpen(false);
      setAdviceOpen(false);
      notify(t.submit.successTitle, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Submission failed.';
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <GlassCard className="p-8 sm:p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B794F6]/20 text-[#D3BCFF]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-[#F5F0FF] sm:text-3xl">
            {t.submit.successTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#C6B6E8]">
            {t.submit.successBody}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/stories"
              className="inline-flex items-center justify-center rounded-xl bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] transition-colors"
            >
              {t.submit.browseStories}
            </Link>
            <button
              type="button"
              onClick={() => setSubmittedId(null)}
              className="inline-flex items-center justify-center rounded-xl border border-[#B794F6]/30 px-5 py-2.5 text-sm font-medium text-[#E8DCFF] hover:bg-[#2A1450] transition-colors"
            >
              {t.submit.submitAnother}
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <Reveal>
        <div className="mb-6 sm:mb-8 space-y-2.5">
          <p className="text-sm font-medium text-[#D3BCFF]">
            {lang === 'bn' ? 'সরকারি বিজ্ঞান কলেজ · অ্যাকাউন্ট লাগবে না' : `${FIXED_COLLEGE} · No account required`}
          </p>
          <h1 className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight text-balance">
            {t.submit.title}
          </h1>
          <p className="max-w-2xl text-[15px] sm:text-base leading-relaxed text-[#C6B6E8]">
            {t.submit.subtitle}
          </p>
        </div>
      </Reveal>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
        {/* Honeypot field (hidden from real users) */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </div>

        {/* Section 1: Student details */}
        <GlassCard className="p-6 sm:p-8 space-y-5">
          <h2 className="text-lg font-semibold text-[#F5F0FF]">{t.submit.sections.personal}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nameEn" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.nameEn} *
              </label>
              <input
                id="nameEn"
                type="text"
                placeholder="Mahtaf Hossain"
                className="cosmic-input"
                {...register('nameEn')}
              />
              {errors.nameEn && (
                <p className="mt-1 text-xs text-rose-300">{errors.nameEn.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="nameBn" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.nameBn}
              </label>
              <input
                id="nameBn"
                type="text"
                placeholder="মাহতাফ হোসেন"
                className="cosmic-input"
                {...register('nameBn')}
              />
              {errors.nameBn && (
                <p className="mt-1 text-xs text-rose-300">{errors.nameBn.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="hscBatch" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.hscBatch} *
              </label>
              <input
                id="hscBatch"
                type="text"
                placeholder="2026"
                className="cosmic-input tabular-nums"
                {...register('hscBatch')}
              />
              {errors.hscBatch && (
                <p className="mt-1 text-xs text-rose-300">{errors.hscBatch.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="admissionYear" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.admissionYear} *
              </label>
              <select
                id="admissionYear"
                className="cosmic-input tabular-nums"
                {...register('admissionYear', { valueAsNumber: true })}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y} className="bg-[#1A0B33]">
                    {y}
                  </option>
                ))}
              </select>
              {errors.admissionYear && (
                <p className="mt-1 text-xs text-rose-300">{errors.admissionYear.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="facebookUrl" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
              {t.submit.fields.facebookUrl}
            </label>
            <input
              id="facebookUrl"
              type="url"
              placeholder="https://www.facebook.com/your.profile"
              className="cosmic-input"
              {...register('facebookUrl')}
            />
            {errors.facebookUrl && (
              <p className="mt-1 text-xs text-rose-300">{errors.facebookUrl.message}</p>
            )}
            <p className="mt-1 text-xs text-[#9884BF]">
              {lang === 'bn'
                ? 'অনুমোদিত হলে এই লিংকটি আপনার গল্পের পাশে শিক্ষার্থীর ফেসবুক প্রোফাইল হিসেবে দেখানো হবে।'
                : "If approved, this link appears on your story as the student's Facebook profile."}
            </p>
          </div>

          <div>
            <label htmlFor="publicEmail" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
              {t.submit.fields.publicEmail}
            </label>
            <input
              id="publicEmail"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="cosmic-input"
              {...register('publicEmail')}
            />
            {errors.publicEmail && (
              <p className="mt-1 text-xs text-rose-300">{errors.publicEmail.message}</p>
            )}
            <p className="mt-1 text-xs text-[#9884BF]">
              {lang === 'bn'
                ? 'এই ইমেইলটি আপনার প্রকাশিত গল্পে দেখানো হবে।'
                : 'This address will be displayed publicly on your published story.'}
            </p>
          </div>

          <div>
            <label htmlFor="whatsappNumber" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
              {t.submit.fields.whatsappNumber}
            </label>
            <input
              id="whatsappNumber"
              type="tel"
              autoComplete="tel"
              placeholder="+880 1XXX-XXXXXX"
              className="cosmic-input"
              {...register('whatsappNumber')}
            />
            {errors.whatsappNumber && (
              <p className="mt-1 text-xs text-rose-300">{errors.whatsappNumber.message}</p>
            )}
            <p className="mt-1 text-xs text-[#9884BF]">
              {lang === 'bn'
                ? 'আপনার প্রকাশিত গল্পে নম্বরটি দেখানো হবে।'
                : 'If approved, this number will be shown on your published story.'}
            </p>
          </div>

          {/* Photo upload with browser crop & compress */}
          <div className="pt-1">
            <span className="mb-2 block text-xs font-medium text-[#C6B6E8]">
              {t.submit.fields.photo}
            </span>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#B794F6]/35 bg-[#100622]/70">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Cropped preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-6 w-6 text-[#9884BF]" />
                )}
              </div>

              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#B794F6]/30 bg-[#1A0B33] px-3.5 py-2 text-xs font-medium text-[#E8DCFF] hover:bg-[#2A1450] transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{photoFile ? 'Change photo' : 'Choose photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>
                  {photoFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoBlob(null);
                        setPhotoPreview('');
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#9884BF] hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                {photoFile && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-w-sm">
                    <label className="text-xs text-[#9884BF]">
                      Zoom
                      <input
                        type="range"
                        min={1}
                        max={2.2}
                        step={0.05}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="mt-1 block w-full accent-[#B794F6]"
                      />
                    </label>
                    <label className="text-xs text-[#9884BF]">
                      Vertical crop
                      <input
                        type="range"
                        min={-1}
                        max={1}
                        step={0.05}
                        value={offsetY}
                        onChange={(e) => setOffsetY(Number(e.target.value))}
                        className="mt-1 block w-full accent-[#B794F6]"
                      />
                    </label>
                  </div>
                )}

                {photoBlob && (
                  <p className="text-xs text-[#9884BF] tabular-nums">
                    Compressed to {(photoBlob.size / 1024).toFixed(0)} KB square WebP
                  </p>
                )}
                {!isCloudinaryConfigured && (
                  <p className="text-xs text-[#B794F6]/85">
                    Image upload will activate once Cloudinary env variables are added.
                  </p>
                )}
                {photoError && <p className="text-xs text-rose-300">{photoError}</p>}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Section 2: Admission achievement */}
        <GlassCard className="p-6 sm:p-8 space-y-5">
          <h2 className="text-lg font-semibold text-[#F5F0FF]">{t.submit.sections.admission}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.category} *
              </label>
              <select
                id="category"
                className="cosmic-input"
                {...register('category', {
                  onChange: () => {
                    setValue('institution', '');
                  },
                })}
              >
                <option value="Medical" className="bg-[#1A0B33]">Medical</option>
                <option value="University" className="bg-[#1A0B33]">University</option>
                <option value="Abroad University" className="bg-[#1A0B33]">Abroad University</option>
                <option value="Private University" className="bg-[#1A0B33]">Private University</option>
                <option value="Engineering" className="bg-[#1A0B33]">Engineering</option>
                <option value="Other" className="bg-[#1A0B33]">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="institution" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.institution} *
              </label>
              <input
                id="institution"
                type="text"
                list="institution-suggestions"
                placeholder="Enter or select an institution"
                className="cosmic-input"
                {...register('institution')}
              />
              <datalist id="institution-suggestions">
                {categoryInstitutions.map((inst) => (
                  <option key={inst} value={inst} />
                ))}
              </datalist>
              <p className="mt-1 text-xs text-[#9884BF]">
                {lang === 'bn'
                  ? 'তালিকা থেকে নির্বাচন করুন অথবা প্রতিষ্ঠানের নাম লিখুন।'
                  : 'Choose a suggestion or enter the institution name manually.'}
              </p>
              {errors.institution && (
                <p className="mt-1 text-xs text-rose-300">{errors.institution.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="unit" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.unit}
              </label>
              <input
                id="unit"
                type="text"
                list="units-catalog"
                placeholder="e.g. A Unit"
                className="cosmic-input"
                {...register('unit')}
              />
              <datalist id="units-catalog">
                {settings.units.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="subject" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.subject}
              </label>
              <input
                id="subject"
                type="text"
                placeholder="e.g. CSE / MBBS"
                className="cosmic-input"
                {...register('subject')}
              />
            </div>
            <div>
              <label htmlFor="meritPosition" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {t.submit.fields.meritPosition}
              </label>
              <input
                id="meritPosition"
                type="number"
                min={1}
                placeholder="e.g. 42"
                className="cosmic-input tabular-nums"
                {...register('meritPosition', { valueAsNumber: true })}
              />
              {errors.meritPosition && (
                <p className="mt-1 text-xs text-rose-300">{errors.meritPosition.message}</p>
              )}
            </div>
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <button
            type="button"
            aria-expanded={journeyOpen}
            aria-controls="journey-panel"
            onClick={() => setJourneyOpen((open) => !open)}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-6 py-4 text-left text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450]/45 transition-colors sm:px-8"
          >
            <span>
              {lang === 'bn' ? 'ভর্তির যাত্রা' : 'Admission Journey'}
              <span className="ml-2 text-xs font-normal text-[#9884BF]">
                ({lang === 'bn' ? 'ঐচ্ছিক' : 'optional'})
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 text-[#C6B6E8] transition-transform ${journeyOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <div
            id="journey-panel"
            hidden={!journeyOpen}
            className="border-t border-[#B794F6]/15 px-6 py-4 sm:px-8"
          >
            <label htmlFor="story" className="sr-only">
              {t.submit.fields.story}
            </label>
            <textarea
              id="story"
              rows={6}
              maxLength={6000}
              placeholder={
                lang === 'bn'
                  ? 'আপনার ভর্তি পরীক্ষার প্রস্তুতি ও অভিজ্ঞতার কথা লিখুন...'
                  : 'Share your admission preparation, experience, and what helped you along the way...'
              }
              className="cosmic-input resize-y"
              {...register('story')}
            />
            {errors.story && (
              <p className="mt-1 text-xs text-rose-300">{errors.story.message}</p>
            )}
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <button
            type="button"
            aria-expanded={adviceOpen}
            aria-controls="advice-panel"
            onClick={() => setAdviceOpen((open) => !open)}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-6 py-4 text-left text-sm font-semibold text-[#F5F0FF] hover:bg-[#2A1450]/45 transition-colors sm:px-8"
          >
            <span>
              {lang === 'bn' ? 'জুনিয়রদের জন্য পরামর্শ' : 'Advice for juniors'}
              <span className="ml-2 text-xs font-normal text-[#9884BF]">
                ({lang === 'bn' ? 'ঐচ্ছিক' : 'optional'})
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 text-[#C6B6E8] transition-transform ${adviceOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <div
            id="advice-panel"
            hidden={!adviceOpen}
            className="border-t border-[#B794F6]/15 px-6 py-4 sm:px-8"
          >
            <textarea
              id="advice"
              rows={4}
              maxLength={2500}
              placeholder={
                lang === 'bn'
                  ? 'ভবিষ্যৎ শিক্ষার্থীদের জন্য আপনার পরামর্শ লিখুন...'
                  : 'Share a tip or encouragement for future students...'
              }
              className="cosmic-input resize-y"
              {...register('advice')}
            />
            {errors.advice && (
              <p className="mt-1 text-xs text-rose-300">{errors.advice.message}</p>
            )}
          </div>
        </GlassCard>

        {/* Added by (optional) */}
        <GlassCard className="p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-semibold text-[#F5F0FF]">
            {lang === 'bn' ? 'যিনি গল্পটি যুক্ত করেছেন (ঐচ্ছিক)' : 'Added by (optional)'}
          </h2>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-[#B794F6]/40 bg-[#100622] accent-[#B794F6]"
              {...register('selfSubmitted', {
                onChange: (e) => {
                  if (e.target.checked) {
                    setValue('submittedByName', '');
                  }
                },
              })}
            />
            <span className="text-sm text-[#E8DCFF]">
              {lang === 'bn' ? 'নিজেই যুক্ত করেছি (Self added)' : 'Self added'}
            </span>
          </label>
          {!isSelfSubmitted && (
            <div>
              <label htmlFor="submittedByName" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                {lang === 'bn' ? 'আপনার নাম (ঐচ্ছিক)' : 'Your name (optional)'}
              </label>
              <input
                id="submittedByName"
                type="text"
                placeholder={lang === 'bn' ? 'মাহতাফ হোসেন' : 'Mahtaf Hossain'}
                className="cosmic-input"
                {...register('submittedByName')}
              />
              {errors.submittedByName && (
                <p className="mt-1 text-xs text-rose-300">{errors.submittedByName.message}</p>
              )}
            </div>
          )}
          <p className="text-xs text-[#9884BF]">
            {lang === 'bn'
              ? 'এই তথ্যটি সাফল্যের গল্পের পেজে দেখানো হবে।'
              : 'This credit will be shown on the success story page.'}
          </p>
        </GlassCard>

        {/* Confirmations */}
        <GlassCard className="p-6 space-y-4">
          <div>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border-[#B794F6]/40 bg-[#100622] accent-[#B794F6]"
                {...register('isGscStudent')}
              />
              <span className="text-xs leading-relaxed text-[#E8DCFF] font-medium">
                {t.submit.fields.isGscStudent} *
              </span>
            </label>
            {errors.isGscStudent && (
              <p className="mt-1.5 pl-7 text-xs text-rose-300">{errors.isGscStudent.message}</p>
            )}
          </div>

          <div className="border-t border-[#B794F6]/12 pt-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border-[#B794F6]/40 bg-[#100622] accent-[#B794F6]"
                {...register('consent')}
              />
              <span className="text-xs leading-relaxed text-[#C6B6E8]">
                {t.submit.fields.consent} *
              </span>
            </label>
            {errors.consent && (
              <p className="mt-1.5 pl-7 text-xs text-rose-300">{errors.consent.message}</p>
            )}
          </div>
        </GlassCard>

        <div className="flex items-center justify-end gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[46px] items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium text-[#C6B6E8] hover:text-[#F5F0FF] transition-colors"
          >
            {t.common.cancel}
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-7 py-2.5 text-sm font-bold text-[#14062B] shadow-[0_0_24px_-6px_rgba(183,148,246,0.72)] hover:from-[#DFCEFF] hover:to-[#A47BF0] disabled:opacity-60 transition-colors"
          >
            {submitting ? t.submit.submitting : t.submit.submitBtn}
          </button>
        </div>
      </form>
    </div>
  );
}
