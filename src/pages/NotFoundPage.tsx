import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { updatePageMeta } from '../lib/seo';
import { GlassCard } from '../components/ui/Primitives';

export function NotFoundPage() {
  const { lang } = useApp();
  const bn = lang === 'bn';

  useEffect(() => {
    updatePageMeta({
      title: 'Page Not Found – Government Science College Success Stories',
      description: 'The requested page could not be found on Government Science College Success Stories.',
    });
  }, []);

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <GlassCard className="p-10 space-y-4">
        <p className="text-sm font-semibold text-[#B794F6] tabular-nums">404</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#F5F0FF]">
          {bn ? 'পৃষ্ঠাটি পাওয়া যায়নি' : 'Page not found'}
        </h1>
        <p className="text-sm leading-relaxed text-[#C6B6E8]">
          {bn
            ? 'আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি পাওয়া যায়নি। সরকারি বিজ্ঞান কলেজের সাফল্যের গল্পগুলো দেখুন অথবা হোম পেজে ফিরে যান।'
            : 'We could not find the page you were looking for. Return home or browse Government Science College success stories.'}
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] transition-colors"
          >
            {bn ? 'হোম পেজে যান' : 'Go home'}
          </Link>
          <Link
            to="/stories"
            className="rounded-xl border border-[#B794F6]/30 px-5 py-2.5 text-sm font-medium text-[#E8DCFF] hover:bg-[#2A1450] transition-colors"
          >
            {bn ? 'গল্পগুলো দেখুন' : 'Browse stories'}
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
