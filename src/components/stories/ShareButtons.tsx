import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCopy } from '../../data/i18n';

interface ShareButtonsProps {
  title: string;
  text: string;
  url?: string;
}

export function ShareButtons({ title, text, url }: ShareButtonsProps) {
  const { lang, notify } = useApp();
  const t = getCopy(lang);
  const [copied, setCopied] = useState(false);

  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${title} — ${text}`);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify(t.common.copied, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Could not copy link', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // user canceled share
      }
    }
    await handleCopy();
  };

  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const waHref = `https://wa.me/?text=${encodedText}%20${encodedUrl}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center gap-2 rounded-xl bg-[#B794F6] px-4 py-2 text-xs font-semibold text-[#14062B] hover:bg-[#D3BCFF] transition-colors whitespace-nowrap"
      >
        <Share2 className="h-3.5 w-3.5" />
        <span>{t.common.share}</span>
      </button>

      <a
        href={fbHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-xl border border-[#B794F6]/25 bg-[#1A0B33]/75 px-3.5 py-2 text-xs font-medium text-[#E8DCFF] hover:border-[#D3BCFF]/50 hover:bg-[#2A1450] transition-colors whitespace-nowrap"
      >
        Facebook
      </a>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-xl border border-[#B794F6]/25 bg-[#1A0B33]/75 px-3.5 py-2 text-xs font-medium text-[#E8DCFF] hover:border-[#D3BCFF]/50 hover:bg-[#2A1450] transition-colors whitespace-nowrap"
      >
        WhatsApp
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-xl border border-[#B794F6]/25 bg-[#1A0B33]/75 px-3.5 py-2 text-xs font-medium text-[#E8DCFF] hover:border-[#D3BCFF]/50 hover:bg-[#2A1450] transition-colors whitespace-nowrap"
      >
        X
      </a>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#B794F6]/25 bg-[#1A0B33]/75 px-3.5 py-2 text-xs font-medium text-[#E8DCFF] hover:border-[#D3BCFF]/50 hover:bg-[#2A1450] transition-colors whitespace-nowrap"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-[#D3BCFF]" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? t.common.copied : t.common.copyLink}</span>
      </button>
    </div>
  );
}
