import { GSCITC_LOGO_DARK_BG_URL, GSCITC_LOGO_LIGHT_BG_URL } from '../../data/catalogs';

export function GscitcLogo({
  className = 'h-8 w-8',
  variant = 'dark-bg',
  alt = 'GSCITC logo',
}: {
  className?: string;
  variant?: 'dark-bg' | 'light-bg';
  alt?: string;
}) {
  const src = variant === 'light-bg' ? GSCITC_LOGO_LIGHT_BG_URL : GSCITC_LOGO_DARK_BG_URL;
  return (
    <img
      src={src}
      alt={alt}
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
