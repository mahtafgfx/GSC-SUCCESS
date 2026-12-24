import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ABOUT_SECTION_IMAGE_URL,
  ASSETS,
  DEVELOPER_PROFILE_IMAGE_URL,
} from '../data/catalogs';
import { getCopy } from '../data/i18n';
import { updatePageMeta } from '../lib/seo';
import { GscitcLogo } from '../components/ui/GscitcLogo';
import { GlassCard, Reveal } from '../components/ui/Primitives';

export function AboutPage() {
  const { lang } = useApp();
  const t = getCopy(lang);
  const bn = lang === 'bn';

  useEffect(() => {
    updatePageMeta({
      title: 'About – Government Science College Success Stories',
      description:
        'About Government Science College Success Stories, how submissions are reviewed, and how student privacy is handled.',
    });
  }, []);

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-6 sm:px-6 sm:py-12 lg:px-10 space-y-8 sm:space-y-12">
      <Reveal>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 items-center">
          <div className="md:col-span-6 space-y-4">
            <p className="text-sm font-medium text-[#D3BCFF]">
              {bn ? 'আমাদের সম্পর্কে' : 'About'}
            </p>
            <h1 className="text-[clamp(1.85rem,3.6vw,3rem)] font-bold tracking-tight text-[#F5F0FF] leading-tight text-balance">
              {bn
                ? 'সরকারি বিজ্ঞান কলেজের শিক্ষার্থীদের সাফল্যের একটি ঘর'
                : 'A home for Government Science College success stories.'}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#C6B6E8] sm:text-base lg:text-lg">
              {bn
                ? 'সরকারি মেডিকেল কলেজ, ঢাকা বিশ্ববিদ্যালয়, বুয়েট, চুয়েট, কুয়েট, রুয়েটসহ দেশের পাবলিক বিশ্ববিদ্যালয়ে ভর্তিকৃত সরকারি বিজ্ঞান কলেজের বর্তমান ও প্রাক্তন শিক্ষার্থীদের সাফল্যের গল্প এখানে সংরক্ষণ করা হয়। প্রকাশের আগে প্রতিটি তথ্য অ্যাডমিন যাচাই করেন।'
                : 'This website collects admission stories from current and former students of Government Science College who earned seats at public medical colleges, Dhaka University, BUET, CUET, KUET, RUET, and other public universities. An admin reviews every submission before it appears publicly.'}
            </p>
          </div>
          <div className="md:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#B794F6]/20 bg-[#1A0B33] aspect-[4/3]">
              <img
                src={ABOUT_SECTION_IMAGE_URL}
                alt={
                  bn
                    ? 'সরকারি বিজ্ঞান কলেজের সাফল্যের গল্প'
                    : 'About Government Science College Success Stories'
                }
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal>
        <GlassCard className="p-6 flex items-center gap-4 sm:p-8">
          <img
            src={DEVELOPER_PROFILE_IMAGE_URL}
            alt="Mahtaf Hossain"
            className="h-16 w-16 shrink-0 rounded-full border border-[#B794F6]/30 object-cover"
          />
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#B794F6]">
              {bn ? 'ডেভেলপার' : 'Developer'}
            </p>
            <h2 className="text-lg font-bold text-[#F5F0FF]">Mahtaf Hossain</h2>
          </div>
        </GlassCard>
      </Reveal>

      <Reveal>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <GlassCard className="p-6 space-y-2">
            <h2 className="text-base font-semibold text-[#F5F0FF]">
              {bn ? 'অ্যাকাউন্ট ছাড়াই জমা দিন' : 'No account needed'}
            </h2>
            <p className="text-sm leading-relaxed text-[#C6B6E8]">
              {bn
                ? 'সরকারি বিজ্ঞান কলেজের বর্তমান ও প্রাক্তন শিক্ষার্থীরা কোনো লগইন ছাড়াই নিজের ছবি ও ভর্তির তথ্য জমা দিতে পারবেন।'
                : 'Current and former students of Government Science College can share their photo and admission details directly without creating an account.'}
            </p>
          </GlassCard>
          <GlassCard className="p-6 space-y-2">
            <h2 className="text-base font-semibold text-[#F5F0FF]">
              {bn ? 'যাচাইকৃত প্রকাশনা' : 'Reviewed before publishing'}
            </h2>
            <p className="text-sm leading-relaxed text-[#C6B6E8]">
              {bn
                ? 'এইচএসসি ব্যাচ ও ভর্তির তথ্য অ্যাডমিন যাচাই করার পরেই গল্পটি সবার জন্য উন্মুক্ত করা হয়।'
                : 'Every submission stays private until an admin checks the student’s HSC batch and admission details and approves it.'}
            </p>
          </GlassCard>
          <GlassCard className="p-6 space-y-2">
            <h2 className="text-base font-semibold text-[#F5F0FF]">
              {bn ? 'সংশোধন বা মুছে ফেলার সুযোগ' : 'Corrections and removals'}
            </h2>
            <p className="text-sm leading-relaxed text-[#C6B6E8]">
              {bn
                ? 'কোনো তথ্যে ভুল থাকলে বা কোনো গল্প সরাতে চাইলে রিপোর্ট পেজ থেকে সরাসরি জানানো যাবে।'
                : 'If a detail needs to be corrected or a student wants their entry removed, use the report form to reach the admin team.'}
            </p>
          </GlassCard>
        </div>
      </Reveal>

      <Reveal>
        <GlassCard className="p-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <GscitcLogo className="h-16 w-16 shrink-0" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#B794F6]">{t.poweredBy}</p>
              <h2 className="text-xl font-bold text-[#F5F0FF]">
                {bn
                  ? 'গভর্নমেন্ট সায়েন্স কলেজ ইনফরমেশন অ্যান্ড টেকনোলজি ক্লাব (GSCITC)'
                  : 'Government Science College Information & Technology Club (GSCITC)'}
              </h2>
              <p className="text-sm text-[#C6B6E8]">
                {bn
                  ? 'সরকারি বিজ্ঞান কলেজের শিক্ষার্থীদের সাফল্য সবার সামনে তুলে ধরতে GSCITC-এর উদ্যোগে তৈরি।'
                  : 'Built and maintained with credit to GSCITC for Government Science College students.'}
              </p>
            </div>
          </div>
          <Link
            to="/submit"
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#C9AEFF] to-[#9061E0] px-6 py-2.5 text-sm font-bold text-[#14062B] shadow-[0_0_22px_-6px_rgba(183,148,246,0.7)] hover:from-[#DFCEFF] hover:to-[#A47BF0] transition-colors whitespace-nowrap"
          >
            {t.hero.primaryCta}
          </Link>
        </GlassCard>
      </Reveal>
    </div>
  );
}
