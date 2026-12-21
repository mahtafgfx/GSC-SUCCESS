import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createReport } from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import {
  reportSchema,
  type ReportFormInput,
  type ReportFormValues,
} from '../lib/validation';
import { GlassCard } from '../components/ui/Primitives';

export function ReportPage() {
  const { notify } = useApp();
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReportFormInput, unknown, ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      storyId: params.get('storyId') || '',
      storyTitle: params.get('title') || '',
      reporterName: '',
      reporterEmail: '',
      type: 'mistake',
      message: '',
      website: '',
    },
  });

  useEffect(() => {
    updatePageMeta({
      title: 'Report a Mistake – Government Science College Success Stories',
      description: 'Submit a correction notice or request removal of a published story on Government Science College Success Stories.',
    });
  }, []);

  const onSubmit = async (values: ReportFormValues) => {
    if (values.website && values.website.trim().length > 0) {
      setDone(true);
      return;
    }
    setBusy(true);
    try {
      await createReport(values);
      setDone(true);
      notify('Your request has been sent to the admin team.', 'success');
    } catch {
      notify('Could not submit request. Please try again later.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <GlassCard className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B794F6]/20 text-[#D3BCFF]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#F5F0FF]">Request received</h1>
          <p className="text-sm text-[#C6B6E8]">
            An admin will review your report shortly and take appropriate action.
          </p>
          <Link
            to="/"
            className="inline-flex rounded-xl bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF]"
          >
            Back to home
          </Link>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#F5F0FF]">
          Report a mistake or request removal
        </h1>
        <p className="text-sm text-[#C6B6E8]">
          Spot a typo in your merit position or want your story removed? Send a note to the site admin team.
        </p>
      </div>

      <GlassCard className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="hidden" aria-hidden="true">
            <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="storyTitle" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                Student name / Story title (optional)
              </label>
              <input id="storyTitle" className="cosmic-input" {...register('storyTitle')} />
            </div>
            <div>
              <label htmlFor="type" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                Request type *
              </label>
              <select id="type" className="cosmic-input" {...register('type')}>
                <option value="mistake" className="bg-[#1A0B33]">Report a mistake</option>
                <option value="removal" className="bg-[#1A0B33]">Request story removal</option>
                <option value="other" className="bg-[#1A0B33]">Other issue</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reporterName" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                Your name *
              </label>
              <input id="reporterName" className="cosmic-input" {...register('reporterName')} />
              {errors.reporterName && (
                <p className="mt-1 text-xs text-rose-300">{errors.reporterName.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="reporterEmail" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
                Your email *
              </label>
              <input id="reporterEmail" type="email" className="cosmic-input" {...register('reporterEmail')} />
              {errors.reporterEmail && (
                <p className="mt-1 text-xs text-rose-300">{errors.reporterEmail.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="message" className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">
              Details *
            </label>
            <textarea
              id="message"
              rows={5}
              placeholder="Explain what should be corrected or removed..."
              className="cosmic-input resize-y"
              {...register('message')}
            />
            {errors.message && (
              <p className="mt-1 text-xs text-rose-300">{errors.message.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#B794F6] px-6 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-60 transition-colors"
          >
            {busy ? 'Sending...' : 'Send request'}
          </button>
        </form>
      </GlassCard>
    </div>
  );
}
