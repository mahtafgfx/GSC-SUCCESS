import { COLLEGE_LOGO_URL } from '../../data/catalogs';

export function CollegeLogo({
  className = 'h-8 w-8',
  alt = 'Government Science College logo',
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={COLLEGE_LOGO_URL}
      alt={alt}
      width={64}
      height={64}
      loading="eager"
      decoding="async"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
