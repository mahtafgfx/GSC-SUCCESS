import type { PosterTemplate } from '../../types';
import { POSTER_THEME_OPTIONS } from '../../lib/posterRenderer';

export function ThemeSwatches({
  value,
  onChange,
  showUniversityTemplate = false,
}: {
  value: PosterTemplate;
  onChange: (template: PosterTemplate) => void;
  showUniversityTemplate?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Poster theme"
      className="flex gap-2 overflow-x-auto overscroll-x-contain pb-2"
    >
      {POSTER_THEME_OPTIONS.filter(
        (theme) => showUniversityTemplate || theme.id !== 'university-custom'
      ).map((theme) => (
        <button
          key={theme.id}
          type="button"
          title={theme.label}
          aria-label={`Use ${theme.label} theme`}
          aria-pressed={value === theme.id}
          onClick={() => onChange(theme.id)}
          className={`flex min-w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors ${
            value === theme.id
              ? 'border-[#D3BCFF] bg-[#2A1450]/75 ring-1 ring-[#D3BCFF]/50'
              : 'border-[#B794F6]/20 bg-[#1A0B33]/40 hover:border-[#B794F6]/50'
          }`}
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-11 items-center justify-center rounded-md border border-white/20"
            style={{ backgroundColor: theme.background }}
          >
            <span
              className="h-3 w-3 rounded-full border"
              style={{ backgroundColor: theme.accent, borderColor: theme.text }}
            />
          </span>
          <span className="whitespace-nowrap text-[10px] leading-tight text-[#E8DCFF]">
            {theme.label}
          </span>
        </button>
      ))}
    </div>
  );
}
