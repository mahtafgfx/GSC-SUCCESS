import { getPosterImageUrl } from '../config/cloudinary';
import {
  COLLEGE_LOGO_URL,
  GSCITC_LOGO_DARK_BG_URL,
  GSCITC_LOGO_LIGHT_BG_URL,
  formatNumber,
  getInstitutionShortName,
} from '../data/catalogs';
import type { PosterSize, PosterTemplate, Story, StoryCategory } from '../types';
import type { PageLogo } from '../types';
import { PAGE_LOGO_ASSETS, UNIVERSITY_TEMPLATE } from '../config/universityTemplate';
import type { UniversityTemplateSlot } from '../config/universityTemplate';
import {
  drawCategoryBackgroundArtwork,
  drawCategoryEmblemBadge,
  drawCategoryIconRow,
} from './posterArtwork';
import {
  computeSmartGridLayout,
  computeTop3MedalMap,
  getExamUnitLabel,
  getPosterDimensions,
  paginateForPoster,
  type CardSlot,
  type MedalInfo,
  type MedalRank,
} from './posterLayout';

export { getPosterDimensions, paginateForPoster };

interface TemplatePalette {
  bgStops: [string, string, string];
  titleGlow: string;
  bottomGlow: string;
  starColor: string;
  frameStroke: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cardFill: string;
  cardStroke: string;
  badgeFill: string;
  badgeText: string;
  divider: string;
  footerBg: string;
  logoRing: string;
  goldAccent: string;
  artworkPrimary: string;
  artworkSecondary: string;
  swatchAccent: string;
  isLight: boolean;
}

const TEMPLATES: Record<Exclude<PosterTemplate, 'university-custom'>, TemplatePalette> = {
  'purple-night': {
    bgStops: ['#0B0419', '#1A0B33', '#2B1254'],
    titleGlow: 'rgba(183, 148, 246, 0.30)',
    bottomGlow: 'rgba(106, 63, 181, 0.36)',
    starColor: 'rgba(211, 188, 255, ',
    frameStroke: 'rgba(183, 148, 246, 0.28)',
    textPrimary: '#F7F3FF',
    textSecondary: '#D6C7F7',
    textMuted: '#A795CC',
    cardFill: 'rgba(42, 20, 80, 0.84)',
    cardStroke: 'rgba(183, 148, 246, 0.28)',
    badgeFill: 'rgba(183, 148, 246, 0.18)',
    badgeText: '#E9DDFF',
    divider: 'rgba(183, 148, 246, 0.26)',
    footerBg: 'rgba(12, 5, 26, 0.78)',
    logoRing: 'rgba(211, 188, 255, 0.60)',
    goldAccent: '#F5C542',
    artworkPrimary: 'rgba(211, 188, 255, 0.28)',
    artworkSecondary: 'rgba(183, 148, 246, 0.24)',
    swatchAccent: '#B794F6',
    isLight: false,
  },
  'clean-light': {
    bgStops: ['#FCFBF8', '#F4F0FC', '#EAE1FA'],
    titleGlow: 'rgba(144, 97, 224, 0.14)',
    bottomGlow: 'rgba(183, 148, 246, 0.20)',
    starColor: 'rgba(106, 63, 181, ',
    frameStroke: 'rgba(106, 63, 181, 0.24)',
    textPrimary: '#1A0B33',
    textSecondary: '#4A2C82',
    textMuted: '#6E5A94',
    cardFill: 'rgba(255, 255, 255, 0.94)',
    cardStroke: 'rgba(106, 63, 181, 0.20)',
    badgeFill: 'rgba(106, 63, 181, 0.10)',
    badgeText: '#4A2C82',
    divider: 'rgba(106, 63, 181, 0.20)',
    footerBg: 'rgba(255, 255, 255, 0.72)',
    logoRing: 'rgba(106, 63, 181, 0.35)',
    goldAccent: '#D99E1B',
    artworkPrimary: 'rgba(74, 44, 130, 0.28)',
    artworkSecondary: 'rgba(106, 63, 181, 0.24)',
    swatchAccent: '#6A3FB5',
    isLight: true,
  },
  'gold-celebration': {
    bgStops: ['#0E051D', '#1B0A34', '#2A114B'],
    titleGlow: 'rgba(245, 197, 66, 0.22)',
    bottomGlow: 'rgba(144, 97, 224, 0.28)',
    starColor: 'rgba(250, 224, 142, ',
    frameStroke: 'rgba(245, 197, 66, 0.40)',
    textPrimary: '#FFFDF7',
    textSecondary: '#DDD0F7',
    textMuted: '#B3A0D4',
    cardFill: 'rgba(34, 15, 66, 0.88)',
    cardStroke: 'rgba(245, 197, 66, 0.30)',
    badgeFill: 'rgba(245, 197, 66, 0.15)',
    badgeText: '#F8DA7E',
    divider: 'rgba(245, 197, 66, 0.34)',
    footerBg: 'rgba(10, 4, 22, 0.80)',
    logoRing: 'rgba(245, 197, 66, 0.72)',
    goldAccent: '#F5C542',
    artworkPrimary: 'rgba(250, 224, 142, 0.28)',
    artworkSecondary: 'rgba(245, 197, 66, 0.24)',
    swatchAccent: '#F5C542',
    isLight: false,
  },
  'royal-navy-gold': {
    bgStops: ['#071629', '#102B4C', '#173B61'],
    titleGlow: 'rgba(236, 190, 82, 0.20)',
    bottomGlow: 'rgba(38, 89, 133, 0.35)',
    starColor: 'rgba(245, 220, 159, ',
    frameStroke: 'rgba(231, 190, 98, 0.44)',
    textPrimary: '#FFF9E9',
    textSecondary: '#E5D5AD',
    textMuted: '#B6AA8C',
    cardFill: 'rgba(8, 28, 49, 0.88)',
    cardStroke: 'rgba(225, 187, 95, 0.42)',
    badgeFill: 'rgba(225, 187, 95, 0.20)',
    badgeText: '#FFE9A6',
    divider: 'rgba(225, 187, 95, 0.38)',
    footerBg: 'rgba(5, 18, 32, 0.78)',
    logoRing: 'rgba(245, 220, 159, 0.70)',
    goldAccent: '#E5BC62',
    artworkPrimary: 'rgba(245, 220, 159, 0.28)',
    artworkSecondary: 'rgba(229, 188, 98, 0.24)',
    swatchAccent: '#E5BC62',
    isLight: false,
  },
  'emerald-luxe': {
    bgStops: ['#061B17', '#0B382C', '#155443'],
    titleGlow: 'rgba(106, 210, 163, 0.20)',
    bottomGlow: 'rgba(27, 112, 80, 0.36)',
    starColor: 'rgba(176, 239, 207, ',
    frameStroke: 'rgba(117, 209, 166, 0.40)',
    textPrimary: '#F1FFF8',
    textSecondary: '#C0E9D3',
    textMuted: '#91BBA5',
    cardFill: 'rgba(6, 35, 28, 0.88)',
    cardStroke: 'rgba(117, 209, 166, 0.38)',
    badgeFill: 'rgba(117, 209, 166, 0.19)',
    badgeText: '#D9FFEA',
    divider: 'rgba(117, 209, 166, 0.34)',
    footerBg: 'rgba(3, 23, 18, 0.78)',
    logoRing: 'rgba(176, 239, 207, 0.65)',
    goldAccent: '#A6E5C2',
    artworkPrimary: 'rgba(176, 239, 207, 0.28)',
    artworkSecondary: 'rgba(117, 209, 166, 0.24)',
    swatchAccent: '#75D1A6',
    isLight: false,
  },
  'rose-gold': {
    bgStops: ['#28171D', '#4A2932', '#68404A'],
    titleGlow: 'rgba(246, 190, 171, 0.20)',
    bottomGlow: 'rgba(178, 102, 105, 0.34)',
    starColor: 'rgba(255, 218, 204, ',
    frameStroke: 'rgba(232, 166, 145, 0.42)',
    textPrimary: '#FFF7F3',
    textSecondary: '#F2D2C7',
    textMuted: '#C9A8A0',
    cardFill: 'rgba(48, 26, 33, 0.88)',
    cardStroke: 'rgba(232, 166, 145, 0.38)',
    badgeFill: 'rgba(232, 166, 145, 0.20)',
    badgeText: '#FFE5D9',
    divider: 'rgba(232, 166, 145, 0.34)',
    footerBg: 'rgba(33, 19, 24, 0.78)',
    logoRing: 'rgba(255, 218, 204, 0.66)',
    goldAccent: '#E8A691',
    artworkPrimary: 'rgba(255, 218, 204, 0.28)',
    artworkSecondary: 'rgba(232, 166, 145, 0.24)',
    swatchAccent: '#E8A691',
    isLight: false,
  },
  'midnight-silver': {
    bgStops: ['#090C12', '#171C26', '#252D3A'],
    titleGlow: 'rgba(202, 214, 231, 0.18)',
    bottomGlow: 'rgba(83, 101, 126, 0.34)',
    starColor: 'rgba(223, 232, 244, ',
    frameStroke: 'rgba(191, 205, 225, 0.42)',
    textPrimary: '#F7FAFF',
    textSecondary: '#D0DAE8',
    textMuted: '#A5B0C0',
    cardFill: 'rgba(14, 18, 26, 0.90)',
    cardStroke: 'rgba(191, 205, 225, 0.38)',
    badgeFill: 'rgba(191, 205, 225, 0.18)',
    badgeText: '#E8F0FB',
    divider: 'rgba(191, 205, 225, 0.34)',
    footerBg: 'rgba(7, 10, 15, 0.80)',
    logoRing: 'rgba(223, 232, 244, 0.68)',
    goldAccent: '#D5DFED',
    artworkPrimary: 'rgba(223, 232, 244, 0.28)',
    artworkSecondary: 'rgba(191, 205, 225, 0.24)',
    swatchAccent: '#C4D0E0',
    isLight: false,
  },
  'ocean-teal': {
    bgStops: ['#061D25', '#0A3942', '#10535B'],
    titleGlow: 'rgba(113, 222, 216, 0.20)',
    bottomGlow: 'rgba(23, 126, 133, 0.36)',
    starColor: 'rgba(177, 244, 238, ',
    frameStroke: 'rgba(107, 213, 207, 0.42)',
    textPrimary: '#F1FFFE',
    textSecondary: '#C1EBE8',
    textMuted: '#91C3C2',
    cardFill: 'rgba(5, 35, 41, 0.90)',
    cardStroke: 'rgba(107, 213, 207, 0.38)',
    badgeFill: 'rgba(107, 213, 207, 0.19)',
    badgeText: '#D8FFFC',
    divider: 'rgba(107, 213, 207, 0.34)',
    footerBg: 'rgba(3, 24, 30, 0.80)',
    logoRing: 'rgba(177, 244, 238, 0.66)',
    goldAccent: '#78DAD4',
    artworkPrimary: 'rgba(177, 244, 238, 0.28)',
    artworkSecondary: 'rgba(107, 213, 207, 0.24)',
    swatchAccent: '#6BD5CF',
    isLight: false,
  },
};

const TEMPLATE_LABELS: Record<Exclude<PosterTemplate, 'university-custom'>, string> = {
  'purple-night': 'Purple Night',
  'clean-light': 'Clean Light',
  'gold-celebration': 'Gold Celebration',
  'royal-navy-gold': 'Royal Navy and Gold',
  'emerald-luxe': 'Emerald Luxe',
  'rose-gold': 'Rose Gold',
  'midnight-silver': 'Midnight Black and Silver',
  'ocean-teal': 'Ocean Teal',
};

export const POSTER_THEME_OPTIONS = [
  ...(Object.keys(TEMPLATES) as Exclude<PosterTemplate, 'university-custom'>[]).map((id) => ({
    id,
    label: TEMPLATE_LABELS[id],
    background: TEMPLATES[id].bgStops[1],
    accent: TEMPLATES[id].swatchAccent,
    text: TEMPLATES[id].textPrimary,
  })),
  {
    id: 'university-custom' as const,
    label: 'Custom Template',
    background: '#321083',
    accent: '#FFCC00',
    text: '#FFFFFF',
  },
];

const MEDAL_STYLES: Record<
  MedalRank,
  { border: string; ring: string; badgeBg: string; badgeText: string; tint: string }
> = {
  1: {
    border: '#F5C542',
    ring: '#F7D266',
    badgeBg: '#F5C542',
    badgeText: '#1A0B33',
    tint: 'rgba(245, 197, 66, 0.12)',
  },
  2: {
    border: '#D5DDEA',
    ring: '#E4EAF4',
    badgeBg: '#DCE3EE',
    badgeText: '#1A0B33',
    tint: 'rgba(213, 221, 234, 0.10)',
  },
  3: {
    border: '#E09A63',
    ring: '#E8AC7D',
    badgeBg: '#E09A63',
    badgeText: '#1A0B33',
    tint: 'rgba(224, 154, 99, 0.11)',
  },
};

// Only cache successfully loaded images so transient CORS/network hiccups can retry cleanly.
const imageCache = new Map<string, HTMLImageElement>();

export async function waitForFonts(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.all([
        document.fonts.load('400 24px "Inter"'),
        document.fonts.load('600 24px "Inter"'),
        document.fonts.load('700 32px "Inter"'),
        document.fonts.load('800 54px "Inter"'),
        document.fonts.load('500 24px "Noto Sans Bengali"'),
        document.fonts.load('600 24px "Noto Sans Bengali"'),
        document.fonts.load('700 36px "Noto Sans Bengali"'),
        document.fonts.load('800 48px "Noto Sans Bengali"'),
      ]);
      await document.fonts.ready;
    } catch {
      // continue if font load rejects
    }
  }
}

function tryLoadImage(url: string, crossOrigin: boolean, timeoutMs = 8000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      resolve(null);
    }, timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

async function loadImage(url: string, crossOrigin: boolean): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const cached = imageCache.get(url);
  if (cached) return cached;

  let img = await tryLoadImage(url, crossOrigin);
  // Retry once with a fresh cache-busted CORS request if first attempt hit a stale non-CORS entry
  if (!img && crossOrigin && /^https:\/\//i.test(url)) {
    const sep = url.includes('?') ? '&' : '?';
    img = await tryLoadImage(`${url}${sep}_r=${Date.now()}`, true, 8000);
  }
  if (img) {
    imageCache.set(url, img);
  }
  return img;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  boxSize: number
) {
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;
  const ratio = Math.min(boxSize / img.naturalWidth, boxSize / img.naturalHeight);
  const drawW = img.naturalWidth * ratio;
  const drawH = img.naturalHeight * ratio;
  ctx.drawImage(img, x + (boxSize - drawW) / 2, y + (boxSize - drawH) / 2, drawW, drawH);
}

function drawPosterBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: TemplatePalette,
  categories: StoryCategory[]
) {
  const grad = ctx.createLinearGradient(0, 0, width * 0.35, height);
  grad.addColorStop(0, palette.bgStops[0]);
  grad.addColorStop(0.55, palette.bgStops[1]);
  grad.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft light behind title
  const titleGlow = ctx.createRadialGradient(
    width * 0.5,
    130,
    20,
    width * 0.5,
    130,
    width * 0.58
  );
  titleGlow.addColorStop(0, palette.titleGlow);
  titleGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = titleGlow;
  ctx.fillRect(0, 0, width, height * 0.6);

  // Soft ambient bottom glow
  const bottomGlow = ctx.createRadialGradient(
    width * 0.8,
    height * 0.9,
    20,
    width * 0.8,
    height * 0.9,
    width * 0.52
  );
  bottomGlow.addColorStop(0, palette.bottomGlow);
  bottomGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle deterministic starfield
  const starCount = palette.isLight ? 20 : 48;
  for (let i = 0; i < starCount; i += 1) {
    const sx = (((i * 211 + 37) % 1000) / 1000) * width;
    const sy = (((i * 389 + 73) % 1000) / 1000) * height;
    const r = ((i * 17) % 3) * 0.55 + 0.7;
    const alpha = palette.isLight ? 0.07 + (i % 4) * 0.025 : 0.14 + (i % 5) * 0.045;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fillStyle = `${palette.starColor}${alpha.toFixed(2)})`;
    ctx.fill();
  }

  drawCategoryBackgroundArtwork(
    ctx,
    width,
    height,
    categories,
    palette.artworkPrimary,
    palette.artworkSecondary
  );

  // Wide margin outer frame line
  ctx.save();
  roundRect(ctx, 28, 28, width - 56, height - 56, 26);
  ctx.strokeStyle = palette.frameStroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * Fits text inside maxWidth without ellipsis cutting.
 * Shrinks smoothly, then wraps cleanly to 2 balanced lines if needed.
 */
function layoutTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxFontSize: number,
  minFontSize: number,
  fontWeight: number,
  maxLines = 2
): { fontSize: number; lines: string[] } {
  const clean = text.trim();
  if (!clean) return { fontSize: maxFontSize, lines: [] };

  for (let size = maxFontSize; size >= minFontSize; size -= 1) {
    ctx.font = `${fontWeight} ${size}px "Inter", "Noto Sans Bengali", sans-serif`;
    if (ctx.measureText(clean).width <= maxWidth) {
      return { fontSize: size, lines: [clean] };
    }
  }

  if (maxLines >= 2) {
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      for (let size = Math.max(minFontSize, maxFontSize - 2); size >= Math.max(11, minFontSize - 3); size -= 1) {
        ctx.font = `${fontWeight} ${size}px "Inter", "Noto Sans Bengali", sans-serif`;
        let bestSplit = -1;
        let bestDiff = Infinity;
        for (let i = 1; i < words.length; i += 1) {
          const l1 = words.slice(0, i).join(' ');
          const l2 = words.slice(i).join(' ');
          const w1 = ctx.measureText(l1).width;
          const w2 = ctx.measureText(l2).width;
          if (w1 <= maxWidth && w2 <= maxWidth) {
            const diff = Math.abs(w1 - w2);
            if (diff < bestDiff) {
              bestDiff = diff;
              bestSplit = i;
            }
          }
        }
        if (bestSplit !== -1) {
          return {
            fontSize: size,
            lines: [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')],
          };
        }
      }
    }
  }

  const fallbackSize = Math.max(11, minFontSize - 2);
  return { fontSize: fallbackSize, lines: [clean] };
}

function drawCroppedPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  fallbackName: string,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: 'rounded' | 'circle',
  radius: number,
  ringColor: string,
  ringWidth: number
) {
  ctx.save();
  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
    ctx.closePath();
  } else {
    roundRect(ctx, x, y, w, h, radius);
  }
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const targetRatio = w / h;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgRatio > targetRatio) {
      sw = img.naturalHeight * targetRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / targetRatio;
      sy = Math.max(0, (img.naturalHeight - sh) * 0.14);
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  } else {
    const avGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    avGrad.addColorStop(0, '#6A3FB5');
    avGrad.addColorStop(1, '#241046');
    ctx.fillStyle = avGrad;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#F5F0FF';
    ctx.font = `700 ${Math.round(Math.min(w, h) * 0.32)}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initialsOf(fallbackName), x + w / 2, y + h / 2 + 2);
  }
  ctx.restore();

  // Crisp inner ring
  ctx.save();
  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
  } else {
    roundRect(ctx, x, y, w, h, radius);
  }
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = ringWidth;
  ctx.stroke();
  ctx.restore();
}

function getWebsiteHost(siteDomainSetting?: string): string {
  const cleanDomain = (siteDomainSetting || '').trim();
  if (cleanDomain) {
    try {
      const normalized = cleanDomain.includes('://') ? cleanDomain : `https://${cleanDomain}`;
      return new URL(normalized).host;
    } catch {
      return cleanDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    }
  }
  const envUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim();
  if (envUrl) {
    try {
      return new URL(envUrl).host;
    } catch {
      return envUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    }
  }
  if (typeof window !== 'undefined' && window.location.host) {
    const host = window.location.host;
    // Never print long preview / dev sandbox URLs on shareable posters
    if (!host.includes('.run.app') && !host.startsWith('localhost') && !host.startsWith('127.')) {
      return host;
    }
  }
  return 'gscsuccess.org';
}

function deduplicateParts(parts: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const trimmed = (part || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function drawStudentCard(
  ctx: CanvasRenderingContext2D,
  slot: CardSlot,
  story: Story,
  img: HTMLImageElement | null,
  medal: MedalInfo | undefined,
  palette: TemplatePalette,
  lang: 'en' | 'bn',
  showCategoryBadge: boolean,
  studentCount: number
) {
  const { x, y, w, h, tier, shape } = slot;
  const medalStyle = medal ? MEDAL_STYLES[medal.rank] : null;
  const cardRadius = tier === 'hero' ? 28 : tier === 'compact' ? 18 : 22;

  // Card background
  ctx.save();
  roundRect(ctx, x, y, w, h, cardRadius);
  ctx.fillStyle = palette.cardFill;
  ctx.fill();
  if (medalStyle) {
    ctx.fillStyle = medalStyle.tint;
    ctx.fill();
  }
  ctx.strokeStyle = medalStyle ? medalStyle.border : palette.cardStroke;
  ctx.lineWidth = medalStyle ? 2.5 : 1.3;
  ctx.stroke();
  ctx.restore();

  // Top-left medal badge showing rank AND exam/unit (e.g. "#1 MBBS", "#1 BDS", "#2 BUET")
  if (medalStyle && medal) {
    const badgeLabel =
      story.category === 'Medical'
        ? `#${medal.rank}`
        : medal.unitLabel
          ? `#${medal.rank} ${medal.unitLabel}`
          : `#${medal.rank}`;
    const fontSize = tier === 'compact' ? 11 : 13;
    ctx.save();
    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;
    const bw = Math.min(w - (showCategoryBadge ? 54 : 24), ctx.measureText(badgeLabel).width + (tier === 'compact' ? 16 : 22));
    const bh = tier === 'compact' ? 22 : 26;
    const bx = x + 10;
    const by = y + 10;
    roundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = medalStyle.badgeBg;
    ctx.fill();
    ctx.fillStyle = medalStyle.badgeText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  // Optional category icon badge on mixed-category posters
  if (showCategoryBadge) {
    const badgeRadius = tier === 'compact' ? 13 : 16;
    drawCategoryEmblemBadge(
      ctx,
      story.category,
      x + w - badgeRadius - 10,
      y + badgeRadius + 10,
      badgeRadius,
      {
        fill: palette.bgStops[0],
        stroke: palette.cardStroke,
        icon: palette.textSecondary,
      }
    );
  }

  const displayName =
    lang === 'bn' && story.nameBn?.trim() ? story.nameBn.trim() : story.nameEn;
  const shortInst = getInstitutionShortName(story.institution);
  const meritText =
    typeof story.meritPosition === 'number' && story.meritPosition > 0
      ? lang === 'bn'
        ? `মেধাক্রম #${formatNumber(story.meritPosition, lang)}`
        : `Merit #${story.meritPosition}`
      : '';

  const padX = tier === 'compact' ? 12 : tier === 'hero' ? 38 : 18;
  const isDenseGrid = studentCount >= 9;
  const podiumTextReserve = isDenseGrid ? 110 : 136;
  const standardTextReserve = isDenseGrid ? 92 : 122;
  const compactTextReserve = isDenseGrid ? 64 : 88;
  const textReserve =
    tier === 'hero' ? 188
      : tier === 'podium' ? podiumTextReserve
        : tier === 'standard' ? standardTextReserve
          : compactTextReserve;
  const topPad = medalStyle ? (tier === 'compact' ? 36 : 42) : tier === 'hero' ? 34 : tier === 'compact' ? 14 : 20;
  const minPhotoH =
    !isDenseGrid && tier === 'compact' && medalStyle && story.category === 'Medical' ? 34 : 58;
  const maxPhotoH = Math.max(minPhotoH, h - topPad - textReserve);
  const maxPhotoW = w - padX * 2;

  let pw = maxPhotoW;
  let ph = maxPhotoH;
  if (shape === 'circle') {
    const side = Math.min(maxPhotoW, maxPhotoH);
    pw = side;
    ph = side;
  } else {
    const desiredRatio = 4 / 5;
    if (pw / ph > desiredRatio) {
      pw = ph * desiredRatio;
    } else {
      ph = pw / desiredRatio;
    }
  }
  const px = x + (w - pw) / 2;
  const py = y + topPad + (maxPhotoH - ph) / 2;

  drawCroppedPhoto(
    ctx,
    img,
    story.nameEn,
    px,
    py,
    pw,
    ph,
    shape,
    tier === 'hero' ? 24 : 16,
    medalStyle ? medalStyle.ring : palette.isLight ? 'rgba(106,63,181,0.32)' : 'rgba(211,188,255,0.45)',
    medalStyle ? 3.5 : 2
  );

  const cx = x + w / 2;
  const textMaxW = w - (tier === 'compact' ? 14 : 24);
  let cursorY = py + ph + (tier === 'hero' ? 22 : tier === 'compact' ? 8 : 12);

  const nameMax = tier === 'hero' ? 40 : tier === 'podium' ? 25 : tier === 'standard' ? 21 : 15;
  const nameMin = tier === 'hero' ? 24 : tier === 'podium' ? 15 : tier === 'standard' ? 13 : 11;
  const nameLayout = layoutTextLines(
    ctx,
    displayName,
    textMaxW,
    nameMax,
    nameMin,
    700,
    tier === 'compact' ? 1 : 2
  );

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${nameLayout.fontSize}px "Inter", "Noto Sans Bengali", sans-serif`;
  const lineStep = Math.round(nameLayout.fontSize * 1.18);
  for (const line of nameLayout.lines) {
    ctx.fillText(line, cx, cursorY);
    cursorY += lineStep;
  }

  cursorY += tier === 'hero' ? 7 : tier === 'compact' ? 2 : 3;

  const meritLineText =
    story.category === 'Medical'
      ? [meritText, getExamUnitLabel(story)].filter(Boolean).join(' · ')
      : meritText;
  if (meritLineText) {
    const meritSize = tier === 'hero' ? 22 : tier === 'podium' ? 17 : tier === 'standard' ? 15 : 13.5;
    ctx.fillStyle = palette.textMuted;
    ctx.font = `600 ${meritSize}px "Inter", "Noto Sans Bengali", sans-serif`;
    ctx.fillText(meritLineText, cx, cursorY);
    cursorY += meritSize + (tier === 'hero' ? 7 : 4);
  }

  const instSize = tier === 'hero' ? 26 : tier === 'podium' ? 18 : tier === 'standard' ? 15.5 : 12.5;
  ctx.fillStyle = palette.textSecondary;
  ctx.font = `700 ${instSize}px "Inter", "Noto Sans Bengali", sans-serif`;
  ctx.fillText(shortInst, cx, cursorY);
}

export async function renderGroupPoster(
  canvas: HTMLCanvasElement,
  options: {
    stories: Story[];
    layoutCount: number;
    allMatchingStories: Story[];
    year: number;
    categoriesLabel: string;
    categories?: StoryCategory[];
    size: PosterSize;
    template: PosterTemplate;
    pageLogo?: PageLogo;
    debug?: boolean;
    pageIndex: number;
    totalPages: number;
    lang: 'en' | 'bn';
    siteDomain?: string;
  }
): Promise<void> {
  if (options.template === 'university-custom') {
    if (
      options.layoutCount !== 1 ||
      options.stories.length !== 1
    ) {
      throw new Error('Custom Template requires exactly one student per page.');
    }
    await renderUniversityPoster(canvas, options.stories[0], {
      pageLogo: options.pageLogo ?? 'none',
      debug: options.debug ?? false,
    });
    return;
  }

  // Single student on page -> use the dedicated premium Individual Poster layout
  if (options.layoutCount === 1 && options.stories.length === 1) {
    await renderIndividualCard(canvas, options.stories[0], {
      size: options.size,
      template: options.template,
      lang: options.lang,
      siteDomain: options.siteDomain,
      pageIndicator:
        options.totalPages > 1
          ? options.lang === 'bn'
            ? `পৃষ্ঠা ${formatNumber(options.pageIndex + 1, 'bn')} / ${formatNumber(options.totalPages, 'bn')}`
            : `Page ${options.pageIndex + 1} of ${options.totalPages}`
          : undefined,
    });
    return;
  }

  await waitForFonts();
  const dims = getPosterDimensions(options.size);
  const { logicalWidth: W, logicalHeight: H, pixelWidth, pixelHeight, scale } = dims;
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const palette = TEMPLATES[options.template];
  const uniqueCategories = Array.from(
    new Set(
      options.categories && options.categories.length > 0
        ? options.categories
        : options.stories.map((s) => s.category)
    )
  );
  const isMixedCategories =
    uniqueCategories.filter(
      (c) =>
        c === 'Medical' ||
        c === 'University' ||
        c === 'Abroad University' ||
        c === 'Agriculture University' ||
        c === 'Engineering'
    ).length > 1;

  drawPosterBackground(ctx, W, H, palette, uniqueCategories);

  // Sort current page stories so top-3 medal holders lead the layout cleanly
  const medalMap = computeTop3MedalMap(options.allMatchingStories);
  const orderedStories = [...options.stories].sort((a, b) => {
    const ma = medalMap.get(a.id)?.rank ?? 99;
    const mb = medalMap.get(b.id)?.rank ?? 99;
    if (ma !== mb) return ma - mb;
    const am = typeof a.meritPosition === 'number' && a.meritPosition > 0 ? a.meritPosition : Number.MAX_SAFE_INTEGER;
    const bm = typeof b.meritPosition === 'number' && b.meritPosition > 0 ? b.meritPosition : Number.MAX_SAFE_INTEGER;
    return am - bm;
  });

  // Preload official crest + GSCITC logo + CORS-safe student photos in parallel
  const gscitcUrl = palette.isLight ? GSCITC_LOGO_LIGHT_BG_URL : GSCITC_LOGO_DARK_BG_URL;
  const [logoImg, gscitcImg, ...studentImgs] = await Promise.all([
    loadImage(COLLEGE_LOGO_URL, false),
    loadImage(gscitcUrl, false),
    ...orderedStories.map((s) =>
      loadImage(getPosterImageUrl(s.photoUrl, 520, 650), true)
    ),
  ]);

  // -------------------------------------------------------------------------
  // HEADER
  // -------------------------------------------------------------------------
  const padX = 64;
  drawContainImage(ctx, logoImg, padX, 54, 72);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 22px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText('Government Science College', padX + 88, 62);
  ctx.fillStyle = palette.textSecondary;
  ctx.font = '500 18px "Noto Sans Bengali", "Inter", sans-serif';
  ctx.fillText('সরকারি বিজ্ঞান কলেজ', padX + 88, 92);

  if (options.totalPages > 1) {
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.textSecondary;
    ctx.font = '600 19px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      options.lang === 'bn'
        ? `পৃষ্ঠা ${formatNumber(options.pageIndex + 1, 'bn')} / ${formatNumber(options.totalPages, 'bn')}`
        : `Page ${options.pageIndex + 1} of ${options.totalPages}`,
      W - padX,
      78
    );
    ctx.textAlign = 'left';
  }

  const titleText =
    options.lang === 'bn'
      ? `ভর্তি সাফল্য ${formatNumber(options.year, 'bn').replace(/,/g, '')}`
      : `Admission Success ${options.year}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '800 54px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(titleText, W / 2, 146);

  ctx.fillStyle = palette.textSecondary;
  ctx.font = '600 21px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(options.categoriesLabel, W / 2, 214);

  drawCategoryIconRow(
    ctx,
    uniqueCategories,
    W / 2,
    260,
    palette.artworkPrimary,
    palette.artworkSecondary
  );

  ctx.fillStyle = palette.divider;
  ctx.fillRect(padX, 284, W - padX * 2, 1.5);

  // -------------------------------------------------------------------------
  // SMART GRID BODY
  // -------------------------------------------------------------------------
  const footerHeight = 114;
  const bounds = {
    x: padX,
    y: 308,
    w: W - padX * 2,
    h: H - 308 - footerHeight - 36,
  };
  const hasTop3Spotlight = orderedStories.some((s) => medalMap.has(s.id));
  const slots = computeSmartGridLayout(
    options.layoutCount,
    bounds,
    options.size,
    hasTop3Spotlight
  );

  for (const slot of slots) {
    const story = orderedStories[slot.index];
    if (!story) continue;
    drawStudentCard(
      ctx,
      slot,
      story,
      studentImgs[slot.index] ?? null,
      medalMap.get(story.id),
      palette,
      options.lang,
      isMixedCategories,
      options.layoutCount
    );
  }

  // -------------------------------------------------------------------------
  // FOOTER
  // -------------------------------------------------------------------------
  const fy = H - footerHeight;
  ctx.fillStyle = palette.footerBg;
  ctx.fillRect(29, fy, W - 58, footerHeight - 29);
  ctx.fillStyle = palette.divider;
  ctx.fillRect(padX, fy, W - padX * 2, 1.5);

  const totalCount = options.allMatchingStories.length;
  const catCounts = {
    Medical: options.allMatchingStories.filter((s) => s.category === 'Medical').length,
    University: options.allMatchingStories.filter((s) => s.category === 'University').length,
    abroadUniversity: options.allMatchingStories.filter(
      (s) => s.category === 'Abroad University'
    ).length,
    agricultureUniversity: options.allMatchingStories.filter(
      (s) => s.category === 'Agriculture University'
    ).length,
    Engineering: options.allMatchingStories.filter((s) => s.category === 'Engineering').length,
  };
  const catParts: string[] = [];
  if (catCounts.Medical > 0) {
    catParts.push(
      options.lang === 'bn'
        ? `মেডিকেল ${formatNumber(catCounts.Medical, 'bn')}`
        : `Medical ${catCounts.Medical}`
    );
  }
  if (catCounts.University > 0) {
    catParts.push(
      options.lang === 'bn'
        ? `বিশ্ববিদ্যালয় ${formatNumber(catCounts.University, 'bn')}`
        : `University ${catCounts.University}`
    );
  }
  if (catCounts.abroadUniversity > 0) {
    catParts.push(
      options.lang === 'bn'
        ? `বিদেশি বিশ্ববিদ্যালয় ${formatNumber(catCounts.abroadUniversity, 'bn')}`
        : `Abroad University ${catCounts.abroadUniversity}`
    );
  }
  if (catCounts.agricultureUniversity > 0) {
    catParts.push(
      options.lang === 'bn'
        ? `কৃষি বিশ্ববিদ্যালয় ${formatNumber(catCounts.agricultureUniversity, 'bn')}`
        : `Agriculture University ${catCounts.agricultureUniversity}`
    );
  }
  if (catCounts.Engineering > 0) {
    catParts.push(
      options.lang === 'bn'
        ? `ইঞ্জিনিয়ারিং ${formatNumber(catCounts.Engineering, 'bn')}`
        : `Engineering ${catCounts.Engineering}`
    );
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '800 40px "Inter", sans-serif';
  const totalStr = options.lang === 'bn' ? formatNumber(totalCount, 'bn') : String(totalCount);
  ctx.fillText(totalStr, padX, fy + 40);
  const totalWidth = ctx.measureText(totalStr).width;

  ctx.fillStyle = palette.textSecondary;
  ctx.font = '600 17px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    options.lang === 'bn' ? 'মোট সফল শিক্ষার্থী' : 'Total Students',
    padX + totalWidth + 14,
    fy + 31
  );
  ctx.fillStyle = palette.textMuted;
  ctx.font = '500 15px "Inter", "Noto Sans Bengali", sans-serif';
  const categorySummaryX = padX + totalWidth + 14;
  ctx.fillText(
    catParts.join('  ·  ') || 'Government Science College',
    categorySummaryX,
    fy + 53,
    Math.max(80, W - padX * 2 - 330 - (categorySummaryX - padX))
  );

  const rightX = W - padX;
  const markSize = 36;
  const websiteHost = getWebsiteHost(options.siteDomain);
  ctx.font = '700 17px "Inter", sans-serif';
  const hostWidth = Math.min(ctx.measureText(websiteHost).width + 20, 286);
  roundRect(ctx, rightX - hostWidth, fy + 12, hostWidth, 30, 15);
  ctx.fillStyle = palette.badgeFill;
  ctx.fill();
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText(websiteHost, rightX - hostWidth / 2, fy + 27, hostWidth - 16);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.textSecondary;
  ctx.font = '600 16px "Inter", sans-serif';
  ctx.fillText('Credit: GSCITC', rightX - markSize - 8, fy + 54);
  drawContainImage(ctx, gscitcImg, rightX - markSize, fy + 54 - markSize / 2, markSize);
  ctx.textAlign = 'left';
}

export async function renderIndividualCard(
  canvas: HTMLCanvasElement,
  story: Story,
  options: {
    size: PosterSize;
    template: PosterTemplate;
    lang: 'en' | 'bn';
    siteDomain?: string;
    pageIndicator?: string;
  }
): Promise<void> {
  if (options.template === 'university-custom') {
    await renderUniversityPoster(canvas, story, { pageLogo: 'none', debug: false });
    return;
  }

  await waitForFonts();
  const dims = getPosterDimensions(options.size);
  const { logicalWidth: W, logicalHeight: H, pixelWidth, pixelHeight, scale } = dims;
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const palette = TEMPLATES[options.template];
  drawPosterBackground(ctx, W, H, palette, [story.category]);

  const gscitcUrl = palette.isLight ? GSCITC_LOGO_LIGHT_BG_URL : GSCITC_LOGO_DARK_BG_URL;
  const [logoImg, gscitcImg, studentImg] = await Promise.all([
    loadImage(COLLEGE_LOGO_URL, false),
    loadImage(gscitcUrl, false),
    loadImage(getPosterImageUrl(story.photoUrl, 760, 950), true),
  ]);

  const pad = 64;
  const isPortrait = options.size === 'portrait';

  // Header
  drawContainImage(ctx, logoImg, pad, isPortrait ? 56 : 46, 68);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 22px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText('Government Science College', pad + 84, isPortrait ? 64 : 54);
  ctx.fillStyle = palette.textSecondary;
  ctx.font = '500 18px "Noto Sans Bengali", "Inter", sans-serif';
  ctx.fillText('সরকারি বিজ্ঞান কলেজ', pad + 84, isPortrait ? 92 : 82);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.textSecondary;
  ctx.font = '700 24px "Inter", sans-serif';
  ctx.fillText(String(story.admissionYear), W - pad, isPortrait ? 68 : 56);
  if (options.pageIndicator) {
    ctx.fillStyle = palette.textMuted;
    ctx.font = '500 15px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(options.pageIndicator, W - pad, isPortrait ? 98 : 86);
  }

  drawCategoryIconRow(
    ctx,
    [story.category],
    W / 2,
    isPortrait ? 142 : 124,
    palette.artworkPrimary,
    palette.artworkSecondary
  );

  const congratulationsY = isPortrait ? 180 : 156;
  const congratulationsText = 'Congratulations';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 27px "Inter", sans-serif';
  const congratulationsW = ctx.measureText(congratulationsText).width;

  const lineLen = isPortrait ? 100 : 80;
  ctx.strokeStyle = palette.goldAccent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - congratulationsW / 2 - 22 - lineLen, congratulationsY);
  ctx.lineTo(W / 2 - congratulationsW / 2 - 22, congratulationsY);
  ctx.moveTo(W / 2 + congratulationsW / 2 + 22, congratulationsY);
  ctx.lineTo(W / 2 + congratulationsW / 2 + 22 + lineLen, congratulationsY);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = palette.isLight ? palette.textSecondary : palette.goldAccent;
  ctx.fillText(congratulationsText, W / 2, congratulationsY + 1);

  // Large 4:5 double-bordered photo frame (~55% of width on portrait, balanced on square)
  const pw = isPortrait ? Math.round(W * 0.54) : Math.round(W * 0.41);
  const ph = Math.round(pw * 1.25);
  const px = (W - pw) / 2;
  const py = isPortrait ? 228 : 184;

  // Soft outer glow behind frame
  ctx.save();
  const glowGrad = ctx.createRadialGradient(
    W / 2,
    py + ph / 2,
    pw * 0.3,
    W / 2,
    py + ph / 2,
    pw * 0.92
  );
  glowGrad.addColorStop(
    0,
    palette.titleGlow
  );
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(px - 100, py - 80, pw + 200, ph + 160);
  ctx.restore();

  // Outer double-border frame
  ctx.save();
  roundRect(ctx, px - 12, py - 12, pw + 24, ph + 24, 38);
  ctx.strokeStyle =
    palette.frameStroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Student photo inside inner crisp border
  drawCroppedPhoto(
    ctx,
    studentImg,
    story.nameEn,
    px,
    py,
    pw,
    ph,
    'rounded',
    28,
    palette.logoRing,
    4
  );

  // Small category emblem on bottom-right corner of the photo frame
  drawCategoryEmblemBadge(
    ctx,
    story.category,
    px + pw - 8,
    py + ph - 8,
    isPortrait ? 32 : 28,
    {
      fill: palette.bgStops[0],
      stroke: palette.cardStroke,
      icon: palette.textSecondary,
    }
  );

  // Dynamic balanced typography stack filling the space cleanly down to the footer
  const footerHeight = isPortrait ? 92 : 82;
  const contentTop = py + ph + (isPortrait ? 36 : 26);
  const contentBottom = H - footerHeight - 16;
  const availTextH = Math.max(180, contentBottom - contentTop);

  const displayName =
    options.lang === 'bn' && story.nameBn?.trim() ? story.nameBn.trim() : story.nameEn;
  const nameLayout = layoutTextLines(
    ctx,
    displayName,
    W - pad * 2,
    isPortrait ? 58 : 48,
    30,
    800,
    2
  );

  const fullInst = story.institution.trim();
  const instLayout = layoutTextLines(
    ctx,
    fullInst,
    W - pad * 2 - 40,
    isPortrait ? 32 : 27,
    20,
    700,
    2
  );

  const hasMerit = typeof story.meritPosition === 'number' && story.meritPosition > 0;
  const cleanUnit = (story.unit || '').trim();
  const meritLabel = hasMerit
    ? options.lang === 'bn'
      ? `মেধাক্রম #${formatNumber(story.meritPosition as number, 'bn')}`
      : `Merit #${story.meritPosition}`
    : '';
  const meritBadgeText = cleanUnit && meritLabel ? `${meritLabel}  ·  ${cleanUnit}` : meritLabel;

  // Deduplicated bottom metadata line (fixes repeated "MBBS · MBBS")
  const batchLabel =
    options.lang === 'bn' ? `এইচএসসি ${story.hscBatch}` : `HSC Batch ${story.hscBatch}`;
  const detailParts = deduplicateParts([story.subject, story.unit, batchLabel]);
  const detailLine = detailParts.join('  ·  ');

  const nameH = nameLayout.lines.length * Math.round(nameLayout.fontSize * 1.14);
  const instH = instLayout.lines.length * Math.round(instLayout.fontSize * 1.24);
  const badgeH = hasMerit ? (isPortrait ? 60 : 52) : 0;
  const detailH = isPortrait ? 28 : 24;
  const gap1 = isPortrait ? 14 : 10;
  const gap2 = isPortrait ? 24 : 16;
  const gap3 = isPortrait ? 22 : 14;
  const totalBlockH = nameH + gap1 + instH + (hasMerit ? gap2 + badgeH : 0) + gap3 + detailH;

  let cursorY = contentTop + Math.max(0, (availTextH - totalBlockH) / 2);

  // 1. Very large name
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `800 ${nameLayout.fontSize}px "Inter", "Noto Sans Bengali", sans-serif`;
  for (const line of nameLayout.lines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += Math.round(nameLayout.fontSize * 1.14);
  }
  cursorY += gap1;

  // 2. Full institution name
  ctx.fillStyle = palette.textSecondary;
  ctx.font = `700 ${instLayout.fontSize}px "Inter", "Noto Sans Bengali", sans-serif`;
  for (const line of instLayout.lines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += Math.round(instLayout.fontSize * 1.24);
  }

  // 3. Big merit badge
  if (hasMerit) {
    cursorY += gap2;
    const badgeFont = isPortrait ? 30 : 25;
    ctx.font = `800 ${badgeFont}px "Inter", "Noto Sans Bengali", sans-serif`;
    const bw = Math.min(W - pad * 2, ctx.measureText(meritBadgeText).width + (isPortrait ? 64 : 52));
    const bx = (W - bw) / 2;
    ctx.save();
    roundRect(ctx, bx, cursorY, bw, badgeH, badgeH / 2);
    ctx.fillStyle = palette.badgeFill;
    ctx.fill();
    ctx.fillStyle = palette.badgeText;
    ctx.textBaseline = 'middle';
    ctx.fillText(meritBadgeText, W / 2, cursorY + badgeH / 2 + 1);
    ctx.restore();
    ctx.textBaseline = 'top';
    cursorY += badgeH;
  }

  // 4. Small deduplicated line for subject & HSC batch
  cursorY += gap3;
  ctx.fillStyle = palette.textMuted;
  ctx.font = `500 ${isPortrait ? 22 : 19}px "Inter", "Noto Sans Bengali", sans-serif`;
  ctx.fillText(detailLine, W / 2, cursorY);

  // Footer
  const fy = H - footerHeight;
  ctx.fillStyle = palette.footerBg;
  ctx.fillRect(29, fy, W - 58, footerHeight - 29);
  ctx.fillStyle = palette.divider;
  ctx.fillRect(pad, fy, W - pad * 2, 1.5);

  const websiteHost = getWebsiteHost(options.siteDomain);
  const footerCenterY = fy + (footerHeight - 29) / 2;
  ctx.font = '700 20px "Inter", sans-serif';
  const websiteBadgeWidth = Math.min(
    ctx.measureText(websiteHost).width + 32,
    W - pad * 2 - 220
  );
  const websiteBadgeHeight = 38;
  ctx.save();
  roundRect(
    ctx,
    pad,
    footerCenterY - websiteBadgeHeight / 2,
    websiteBadgeWidth,
    websiteBadgeHeight,
    websiteBadgeHeight / 2
  );
  ctx.fillStyle = palette.badgeFill;
  ctx.fill();
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.badgeText;
  ctx.fillText(websiteHost, pad + 16, footerCenterY, websiteBadgeWidth - 32);
  ctx.restore();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.textSecondary;
  ctx.font = '600 17px "Inter", sans-serif';
  ctx.fillText('Credit: GSCITC', W - pad - 44, footerCenterY);
  drawContainImage(ctx, gscitcImg, W - pad - 36, footerCenterY - 18, 36);
  ctx.textAlign = 'left';
}

function slotPixels(slot: UniversityTemplateSlot) {
  return {
    x: slot.x * UNIVERSITY_TEMPLATE.width,
    y: slot.y * UNIVERSITY_TEMPLATE.height,
    width: slot.width * UNIVERSITY_TEMPLATE.width,
    height: slot.height * UNIVERSITY_TEMPLATE.height,
  };
}

function drawImageContentInSlot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  sourceBounds: { x: number; y: number; width: number; height: number },
  slot: UniversityTemplateSlot,
  scale = 1
) {
  if (!img) return;
  const bounds = slotPixels(slot);
  const targetWidth = bounds.width * scale;
  const targetHeight = bounds.height * scale;
  const sx = sourceBounds.x * img.naturalWidth;
  const sy = sourceBounds.y * img.naturalHeight;
  const sw = sourceBounds.width * img.naturalWidth;
  const sh = sourceBounds.height * img.naturalHeight;
  const fitScale = Math.min(targetWidth / sw, targetHeight / sh);
  const width = sw * fitScale;
  const height = sh * fitScale;
  ctx.drawImage(
    img,
    sx,
    sy,
    sw,
    sh,
    bounds.x + (bounds.width - width) / 2,
    bounds.y + (bounds.height - height) / 2,
    width,
    height
  );
}

function fitSlotText(
  ctx: CanvasRenderingContext2D,
  text: string,
  slot: UniversityTemplateSlot,
  maxWidth: number
) {
  const bounds = slotPixels(slot);
  const clean = text.trim();
  if (!clean) return;

  let fontSize = slot.fontSize;
  ctx.textAlign = slot.alignment;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = slot.color;
  while (fontSize > slot.minFontSize) {
    ctx.font = `${slot.weight} ${fontSize}px "${slot.font.split(',')[0].replace(/"/g, '')}", ${slot.font.split(',').slice(1).join(',')}`;
    if (ctx.measureText(clean).width <= maxWidth) break;
    fontSize -= 1;
  }
  ctx.font = `${slot.weight} ${fontSize}px "${slot.font.split(',')[0].replace(/"/g, '')}", ${slot.font.split(',').slice(1).join(',')}`;
  let display = clean;
  if (ctx.measureText(display).width > maxWidth) {
    while (display.length > 1 && ctx.measureText(`${display}...`).width > maxWidth) {
      display = display.slice(0, -1);
    }
    display = `${display.trimEnd()}...`;
  }
  ctx.fillText(display, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, maxWidth);
}

function universityPosterName(institution: string): string {
  const name = institution.trim();
  if (/^(?:the )?university of dhaka$/i.test(name) || /dhaka university/i.test(name)) {
    return 'DHAKA UNIVERSITY';
  }
  const ofMatch = name.match(/^(?:the )?university of (.+)$/i);
  return (ofMatch ? `${ofMatch[1]} University` : name).toUpperCase();
}

function universityUnit(story: Story): string {
  const unit = story.unit?.trim() ?? '';
  const letter = unit.match(/^([A-Za-z])\s*(?:Unit\b.*)?$/i);
  if (letter) return `${letter[1].toUpperCase()} UNIT`;
  return (unit || story.subject || '').trim().toUpperCase();
}

function drawUniversityPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  story: Story
) {
  const slot = UNIVERSITY_TEMPLATE.slots.photo;
  const frame = slotPixels(slot);
  const radius = 58;
  const insetX = 19;
  const insetY = 15;
  const x = frame.x + insetX;
  const y = frame.y + insetY;
  const width = frame.width - insetX * 2;
  const height = frame.height - insetY * 2;
  const photoBlue =
    story.category === 'Medical'
      ? UNIVERSITY_TEMPLATE.colors.medicalPhotoBlue
      : UNIVERSITY_TEMPLATE.colors.photoBlue;
  const photoBlueHighlight =
    story.category === 'Medical'
      ? UNIVERSITY_TEMPLATE.colors.medicalPhotoBlueHighlight
      : UNIVERSITY_TEMPLATE.colors.photoBlueHighlight;

  ctx.save();
  roundRect(ctx, frame.x, frame.y, frame.width, frame.height, radius);
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  const border = ctx.createLinearGradient(frame.x, frame.y, frame.x + frame.width, frame.y);
  border.addColorStop(0, photoBlue);
  border.addColorStop(0.38, photoBlue);
  border.addColorStop(0.49, photoBlueHighlight);
  border.addColorStop(0.5, UNIVERSITY_TEMPLATE.colors.photoOrangeHighlight);
  border.addColorStop(0.64, UNIVERSITY_TEMPLATE.colors.photoOrange);
  border.addColorStop(1, UNIVERSITY_TEMPLATE.colors.photoOrange);
  ctx.fillStyle = border;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, x, y, width, height, radius - insetX);
  ctx.clip();
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const targetRatio = width / height;
    const imageRatio = img.naturalWidth / img.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imageRatio > targetRatio) {
      sw = img.naturalHeight * targetRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / targetRatio;
      sy = Math.max(0, (img.naturalHeight - sh) * 0.1);
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
  } else {
    const fallback = ctx.createLinearGradient(x, y, x + width, y + height);
    fallback.addColorStop(0, '#241046');
    fallback.addColorStop(1, '#100622');
    ctx.fillStyle = fallback;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#F5F0FF';
    ctx.font = '700 84px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initialsOf(story.nameEn), x + width / 2, y + height / 2);
  }
  ctx.restore();

  ctx.save();
  roundRect(ctx, x, y, width, height, radius - insetX);
  ctx.strokeStyle = UNIVERSITY_TEMPLATE.colors.photoShadow;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawUniversityDebug(ctx: CanvasRenderingContext2D) {
  const slots = UNIVERSITY_TEMPLATE.slots;
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  Object.entries(slots).forEach(([name, slot], index) => {
    const bounds = slotPixels(slot);
    ctx.strokeStyle = `hsl(${(index * 47) % 360} 100% 65%)`;
    ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
    ctx.setLineDash([]);
    ctx.font = '600 14px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(name, bounds.x, Math.max(0, bounds.y - 16));
    ctx.setLineDash([6, 4]);
  });
  ctx.restore();
}

async function renderUniversityPoster(
  canvas: HTMLCanvasElement,
  story: Story,
  options: { pageLogo: PageLogo; debug: boolean }
): Promise<void> {
  await waitForFonts();
  const imageUrls = [
    story.category === 'Medical'
      ? UNIVERSITY_TEMPLATE.medicalImageUrl
      : UNIVERSITY_TEMPLATE.imageUrl,
    COLLEGE_LOGO_URL,
    story.photoUrl ? getPosterImageUrl(story.photoUrl, 920, 920) : '',
    options.pageLogo === 'none' ? '' : PAGE_LOGO_ASSETS[options.pageLogo],
  ];
  const [templateImg, collegeLogo, studentImg, pageLogo] = await Promise.all(
    imageUrls.map((url) => loadImage(url, /^https?:\/\//i.test(url)))
  );
  if (!templateImg) {
    const templateUrl =
      story.category === 'Medical'
        ? UNIVERSITY_TEMPLATE.medicalImageUrl
        : UNIVERSITY_TEMPLATE.imageUrl;
    throw new Error(`Could not load local poster template: ${templateUrl}`);
  }

  const width = UNIVERSITY_TEMPLATE.width;
  const height = UNIVERSITY_TEMPLATE.height;
  canvas.width = width * UNIVERSITY_TEMPLATE.scale;
  canvas.height = height * UNIVERSITY_TEMPLATE.scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create the university poster canvas.');
  ctx.setTransform(UNIVERSITY_TEMPLATE.scale, 0, 0, UNIVERSITY_TEMPLATE.scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(templateImg, 0, 0, width, height);

  drawUniversityPhoto(ctx, studentImg, story);
  const slots = UNIVERSITY_TEMPLATE.slots;
  const underline = slotPixels(slots.underline);
  ctx.fillStyle = UNIVERSITY_TEMPLATE.colors.yellow;
  ctx.fillRect(underline.x, underline.y, underline.width, underline.height + 2);

  fitSlotText(ctx, story.nameEn.toUpperCase(), slots.name, width * slots.name.width);
  if (!UNIVERSITY_TEMPLATE.admissionYearPrinted) {
    fitSlotText(
      ctx,
      String(story.admissionYear),
      slots.admissionYear,
      width * slots.admissionYear.width
    );
  }
  if (typeof story.meritPosition === 'number' && story.meritPosition > 0) {
    fitSlotText(
      ctx,
      `MERIT: ${String(story.meritPosition).padStart(2, '0')}`,
      slots.merit,
      width * slots.merit.width * 0.9
    );
  }
  fitSlotText(
    ctx,
    universityPosterName(story.institution) || story.institution.toUpperCase(),
    slots.universityName,
    width * slots.universityName.width * 0.96
  );
  const unit = universityUnit(story);
  if (unit) {
    const unitBox = slotPixels(slots.unit);
    ctx.save();
    roundRect(ctx, unitBox.x, unitBox.y, unitBox.width, unitBox.height, unitBox.height / 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    fitSlotText(ctx, unit, slots.unit, width * slots.unit.width * 0.9);
  }

  drawImageContentInSlot(
    ctx,
    collegeLogo,
    UNIVERSITY_TEMPLATE.imageContent.collegeLogo,
    slots.collegeLogo,
    UNIVERSITY_TEMPLATE.imageContent.logoScale.college
  );
  if (options.pageLogo !== 'none' && pageLogo) {
    const logoScale =
      options.pageLogo === 'gsc-planet'
        ? UNIVERSITY_TEMPLATE.imageContent.logoScale.page *
          UNIVERSITY_TEMPLATE.imageContent.logoScale.gscPlanet
        : UNIVERSITY_TEMPLATE.imageContent.logoScale.page;
    drawImageContentInSlot(
      ctx,
      pageLogo,
      UNIVERSITY_TEMPLATE.imageContent.pageLogos[options.pageLogo],
      slots.pageLogo,
      logoScale
    );
  }
  if (options.debug) drawUniversityDebug(ctx);
}

export function canvasToBlob(canvas: HTMLCanvasElement, outputScale = 1): Promise<Blob> {
  if (outputScale !== 1) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.round(canvas.width * outputScale);
    scaled.height = Math.round(canvas.height * outputScale);
    const ctx = scaled.getContext('2d');
    if (!ctx) return Promise.reject(new Error('Could not create the scaled export canvas.'));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
    canvas = scaled;
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Failed to export PNG.'));
        else resolve(blob);
      },
      'image/png',
      1
    );
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
