import type { PageLogo } from '../../types';

const OPTIONS: { value: PageLogo; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'gsc-planet', label: 'GSC Planet' },
  { value: 'gscian-system', label: 'GSCian System' },
  { value: 'gsc-radiantz', label: 'GSC Radiantz' },
];

export function PageLogoSelector({
  value,
  onChange,
}: {
  value: PageLogo;
  onChange: (logo: PageLogo) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-[#C6B6E8]">Page logo</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as PageLogo)}
        className="cosmic-input min-h-[44px] py-2.5 text-sm"
        aria-label="Page logo"
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#1A0B33]">
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
