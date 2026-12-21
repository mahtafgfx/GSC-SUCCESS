import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCopy } from '../../data/i18n';
import { fetchSiteSettings } from '../../lib/firestore';
import { canvasToBlob, downloadBlob, renderIndividualCard } from '../../lib/posterRenderer';
import type { PosterSize, PosterTemplate, Story } from '../../types';

export function IndividualCardModal({
  story,
  open,
  onClose,
}: {
  story: Story;
  open: boolean;
  onClose: () => void;
}) {
  const { lang, notify } = useApp();
  const t = getCopy(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<PosterSize>('portrait');
  const [template, setTemplate] = useState<PosterTemplate>('purple-night');
  const [siteDomain, setSiteDomain] = useState<string>('');
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void fetchSiteSettings().then((cfg) => {
      if (active) setSiteDomain(cfg.siteDomain || '');
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    let cancelled = false;
    setRendering(true);
    void renderIndividualCard(canvasRef.current, story, {
      size,
      template,
      lang,
      siteDomain,
    }).finally(() => {
      if (!cancelled) setRendering(false);
    });
    return () => {
      cancelled = true;
    };
  }, [open, story, size, template, lang, siteDomain]);

  if (!open) return null;

  const safeSlug = story.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

  const handleDownload = async () => {
    if (!canvasRef.current) return;
    try {
      const blob = await canvasToBlob(canvasRef.current);
      downloadBlob(blob, `gscitc-${safeSlug}-${story.admissionYear}.png`);
      notify('Congratulation card downloaded', 'success');
    } catch {
      notify('Could not export card image', 'error');
    }
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    try {
      const blob = await canvasToBlob(canvasRef.current);
      const file = new File([blob], `gscitc-${safeSlug}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${story.nameEn} — ${story.institution}`,
        });
      } else {
        downloadBlob(blob, `gscitc-${safeSlug}-${story.admissionYear}.png`);
        notify('Downloaded card (direct image share not supported on this browser)', 'info');
      }
    } catch {
      // canceled
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-[#090216]/80 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="individual-card-title"
    >
      <div className="glass-surface-strong rounded-2xl w-full max-w-4xl p-5 sm:p-6 my-auto">
        <div className="flex items-center justify-between gap-4 border-b border-[#B794F6]/15 pb-4">
          <h3 id="individual-card-title" className="text-lg font-semibold text-[#F5F0FF]">
            {t.poster.singleTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9884BF] hover:bg-[#2A1450] hover:text-[#F5F0FF] transition-colors"
            aria-label={t.common.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
          <div className="md:col-span-7 flex justify-center">
            <div className="relative w-full max-w-[380px] overflow-hidden rounded-xl border border-[#B794F6]/25 bg-[#100622]">
              <canvas
                ref={canvasRef}
                className="block h-auto w-full"
                aria-label={`Congratulation card preview for ${story.nameEn}`}
              />
              {rendering && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#100622]/70 text-xs text-[#D3BCFF]">
                  {t.common.loading}
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#C6B6E8] mb-2">{t.poster.size}</p>
              <div className="grid grid-cols-2 gap-2">
                {(['portrait', 'square'] as PosterSize[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSize(opt)}
                    className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors border ${
                      size === opt
                        ? 'bg-[#B794F6] text-[#14062B] border-[#B794F6]'
                        : 'border-[#B794F6]/25 text-[#C6B6E8] hover:text-[#F5F0FF]'
                    }`}
                  >
                    {opt === 'portrait' ? t.poster.portrait : t.poster.square}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#C6B6E8] mb-2">{t.poster.style}</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: 'purple-night', label: 'Purple Night' },
                    { id: 'clean-light', label: 'Clean Light' },
                    { id: 'gold-celebration', label: 'Gold Celebration' },
                  ] as { id: PosterTemplate; label: string }[]
                ).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplate(tpl.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors border ${
                      template === tpl.id
                        ? 'bg-[#B794F6] text-[#14062B] border-[#B794F6]'
                        : 'border-[#B794F6]/25 text-[#C6B6E8] hover:text-[#F5F0FF]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B794F6] px-4 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>{t.common.downloadPng}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#B794F6]/30 bg-[#1A0B33] px-4 py-2.5 text-sm font-medium text-[#E8DCFF] hover:bg-[#2A1450] transition-colors"
              >
                <Share2 className="h-4 w-4" />
                <span>{t.poster.sharePoster}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
