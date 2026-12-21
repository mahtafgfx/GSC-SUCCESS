import {
  isDhakaUniversity,
  matchEngineeringUniversity,
} from '../data/catalogs';
import type { PosterSize, Story } from '../types';

export const POSTER_SCALE = 2; // 2x sharp export: 2160x2160 (square) & 2160x2700 (portrait)
export const MAX_STUDENTS_PER_POSTER = 16;

export interface PosterDimensions {
  logicalWidth: number;
  logicalHeight: number;
  pixelWidth: number;
  pixelHeight: number;
  scale: number;
}

export function getPosterDimensions(size: PosterSize): PosterDimensions {
  const logicalWidth = 1080;
  const logicalHeight = size === 'portrait' ? 1350 : 1080;
  return {
    logicalWidth,
    logicalHeight,
    pixelWidth: logicalWidth * POSTER_SCALE,
    pixelHeight: logicalHeight * POSTER_SCALE,
    scale: POSTER_SCALE,
  };
}

export function paginateForPoster<T>(
  items: T[],
  _size: PosterSize,
  perPage: 'auto' | 1 | 4 | 6 | 9 | 12 | 16 = 'auto'
): T[][] {
  if (items.length === 0) return [];
  const limit = perPage === 'auto' ? MAX_STUDENTS_PER_POSTER : perPage;
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += limit) {
    pages.push(items.slice(i, i + limit));
  }
  return pages;
}

export type MedalRank = 1 | 2 | 3;

export interface MedalInfo {
  rank: MedalRank;
  unitLabel: string;
}

/**
 * Compact display unit label for medal badges so two "#1" cards in different
 * exams/units (e.g. "#1 MBBS" vs "#1 BDS" or "#1 BUET") are never confusing.
 */
export function getExamUnitLabel(story: Pick<Story, 'category' | 'institution' | 'unit'>): string {
  const unitRaw = (story.unit || '').trim();
  const unitUpper = unitRaw.toUpperCase();
  if (story.category === 'Medical') {
    return unitUpper.includes('BDS') ? 'BDS' : 'MBBS';
  }
  if (story.category === 'Engineering') {
    const engUni = matchEngineeringUniversity(story.institution);
    if (engUni) return engUni;
    if (unitRaw) return unitRaw.length <= 7 ? unitRaw : unitRaw.slice(0, 6);
    return 'Eng';
  }
  if (isDhakaUniversity(story.institution)) {
    const shortUnit = unitRaw.match(/^([A-Za-z]+)\s*Unit/i)?.[1] || unitRaw.split(/\s+/)[0] || '';
    return shortUnit ? `DU ${shortUnit}` : 'DU';
  }
  if (unitRaw) {
    const shortUnit = unitRaw.match(/^([A-Za-z]+)\s*Unit/i)?.[1] || unitRaw;
    return shortUnit.length <= 7 ? shortUnit : shortUnit.slice(0, 6);
  }
  return story.category === 'University' ? 'Uni' : '';
}

/**
 * Returns the exam/unit comparison bucket key so merit ranks are only ever
 * compared within the same exam and unit.
 */
export function getExamUnitBucket(story: Pick<Story, 'category' | 'institution' | 'unit'>): string {
  const unitKey = (story.unit || 'GENERAL').trim().toUpperCase();
  if (story.category === 'Medical') {
    return unitKey.includes('BDS') ? 'MEDICAL:BDS' : 'MEDICAL:MBBS';
  }
  if (story.category === 'Engineering') {
    const engUni = matchEngineeringUniversity(story.institution);
    return `ENG:${engUni || story.institution.trim().toUpperCase()}:${unitKey}`;
  }
  if (isDhakaUniversity(story.institution)) {
    return `DU:${unitKey}`;
  }
  return `UNI:${story.institution.trim().toUpperCase()}:${unitKey}`;
}

/**
 * Assigns medal rank 1 (gold), 2 (silver), or 3 (bronze) strictly to the top 3
 * valid merit achievers within each exam/unit bucket, including a short unit label.
 */
export function computeTop3MedalMap(
  stories: Pick<Story, 'id' | 'category' | 'institution' | 'unit' | 'meritPosition'>[]
): Map<string, MedalInfo> {
  const buckets = new Map<string, typeof stories>();
  for (const s of stories) {
    if (typeof s.meritPosition !== 'number' || s.meritPosition <= 0) continue;
    const key = getExamUnitBucket(s);
    const list = buckets.get(key) ?? [];
    list.push(s);
    buckets.set(key, list);
  }

  const medals = new Map<string, MedalInfo>();
  for (const list of buckets.values()) {
    const sorted = [...list].sort((a, b) => (a.meritPosition ?? 0) - (b.meritPosition ?? 0));
    sorted.slice(0, 3).forEach((s, idx) => {
      medals.set(s.id, {
        rank: (idx + 1) as MedalRank,
        unitLabel: getExamUnitLabel(s),
      });
    });
  }
  return medals;
}

export type CardTier = 'hero' | 'podium' | 'standard' | 'compact';

export interface CardSlot {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  tier: CardTier;
  shape: 'rounded' | 'circle';
  row: number;
  rowLength: number;
}

export interface SmartGridBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Breaks a count into visually balanced row sizes so there are no awkward gaps,
 * keeping every last row cleanly centered.
 */
function pickRowCounts(count: number, size: PosterSize, hasPodiumTopRow: boolean): number[] {
  if (count <= 0) return [];
  if (count === 1) return [1];
  if (count === 2) return [2];
  if (count === 3) return [3];
  if (count === 4) return [2, 2];

  // 5–9 students
  if (count <= 9) {
    if (hasPodiumTopRow && count >= 5) {
      const rest = count - 3;
      if (rest <= 4) return [3, rest];
      if (rest === 5) return [3, 3, 2];
      return [3, 3, 3];
    }
    if (count === 5) return [3, 2];
    if (count === 6) return size === 'portrait' ? [2, 2, 2] : [3, 3];
    if (count === 7) return [3, 4];
    if (count === 8) return [4, 4];
    return [3, 3, 3];
  }

  // 10–16 students (compact grid)
  if (count === 10) return size === 'portrait' ? [3, 4, 3] : [4, 4, 2];
  if (count === 11) return [4, 4, 3];
  if (count === 12) return size === 'portrait' ? [3, 3, 3, 3] : [4, 4, 4];
  if (count === 13) return [4, 4, 3, 2];
  if (count === 14) return [4, 4, 4, 2];
  if (count === 15) return [4, 4, 4, 3];
  return [4, 4, 4, 4];
}

/**
 * Pure geometry solver for 1, 2–4, 5–9, and 10–16 student poster layouts.
 * Always centers every row (especially the last row) and highlights top 3 with
 * larger podium cards when applicable.
 */
export function computeSmartGridLayout(
  count: number,
  bounds: SmartGridBounds,
  size: PosterSize,
  hasTop3Spotlight: boolean
): CardSlot[] {
  if (count <= 0) return [];

  // 1 student: large centered hero card
  if (count === 1) {
    const heroW = Math.min(bounds.w * 0.72, size === 'portrait' ? 680 : 620);
    const heroH = Math.min(bounds.h * 0.94, size === 'portrait' ? 760 : 540);
    return [
      {
        index: 0,
        x: bounds.x + (bounds.w - heroW) / 2,
        y: bounds.y + (bounds.h - heroH) / 2,
        w: heroW,
        h: heroH,
        tier: 'hero',
        shape: 'rounded',
        row: 0,
        rowLength: 1,
      },
    ];
  }

  // 3 students podium layout: #1 slightly taller/wider in the center on Square,
  // or #1 hero row on top + #2/#3 balanced side-by-side on Portrait.
  if (count === 3 && hasTop3Spotlight) {
    if (size === 'portrait') {
      const gap = 24;
      const topH = Math.round(bounds.h * 0.54);
      const botH = bounds.h - topH - gap;
      const topW = Math.min(bounds.w * 0.68, 560);
      const botW = Math.min((bounds.w - gap) / 2, 420);
      const totalBotW = botW * 2 + gap;
      return [
        {
          index: 0,
          x: bounds.x + (bounds.w - topW) / 2,
          y: bounds.y,
          w: topW,
          h: topH,
          tier: 'hero',
          shape: 'rounded',
          row: 0,
          rowLength: 1,
        },
        {
          index: 1,
          x: bounds.x + (bounds.w - totalBotW) / 2,
          y: bounds.y + topH + gap,
          w: botW,
          h: botH,
          tier: 'podium',
          shape: 'rounded',
          row: 1,
          rowLength: 2,
        },
        {
          index: 2,
          x: bounds.x + (bounds.w - totalBotW) / 2 + botW + gap,
          y: bounds.y + topH + gap,
          w: botW,
          h: botH,
          tier: 'podium',
          shape: 'rounded',
          row: 1,
          rowLength: 2,
        },
      ];
    }

    // Square 3-card podium: #2 left, #1 taller center, #3 right
    const gap = 22;
    const centerW = Math.round((bounds.w - gap * 2) * 0.37);
    const sideW = Math.round((bounds.w - gap * 2 - centerW) / 2);
    const centerH = Math.min(bounds.h * 0.94, 520);
    const sideH = Math.round(centerH * 0.87);
    const baseY = bounds.y + (bounds.h - centerH) / 2;
    const totalW = sideW * 2 + centerW + gap * 2;
    const startX = bounds.x + (bounds.w - totalW) / 2;

    return [
      {
        index: 0,
        x: startX + sideW + gap,
        y: baseY,
        w: centerW,
        h: centerH,
        tier: 'podium',
        shape: 'rounded',
        row: 0,
        rowLength: 3,
      },
      {
        index: 1,
        x: startX,
        y: baseY + (centerH - sideH),
        w: sideW,
        h: sideH,
        tier: 'podium',
        shape: 'rounded',
        row: 0,
        rowLength: 3,
      },
      {
        index: 2,
        x: startX + sideW + gap + centerW + gap,
        y: baseY + (centerH - sideH),
        w: sideW,
        h: sideH,
        tier: 'podium',
        shape: 'rounded',
        row: 0,
        rowLength: 3,
      },
    ];
  }

  const isCompact = count >= 10;
  const rows = pickRowCounts(count, size, hasTop3Spotlight && !isCompact && count >= 5);
  const gapX = isCompact ? 16 : 22;
  const gapY = isCompact ? 16 : 20;
  const rowCount = rows.length;
  const availH = bounds.h - gapY * (rowCount - 1);

  // Give spotlight top row slightly more height when highlighting Top 3 among 5–9 students
  const rowWeights = rows.map((_, rIdx) => {
    if (hasTop3Spotlight && !isCompact && count >= 5 && rIdx === 0) {
      return 1.24;
    }
    return 1;
  });
  const totalWeight = rowWeights.reduce((acc, v) => acc + v, 0);
  const rowHeights = rowWeights.map((w) => (availH * w) / totalWeight);

  const slots: CardSlot[] = [];
  let cursorY = bounds.y;
  let itemIndex = 0;

  for (let r = 0; r < rowCount; r += 1) {
    const cols = rows[r];
    const rowH = rowHeights[r];
    const maxColsInGrid = Math.max(...rows);

    // Keep card widths consistent across rows so centered partial rows don't balloon weirdly
    const baseCellW = (bounds.w - gapX * (maxColsInGrid - 1)) / maxColsInGrid;
    const cardW =
      count === 2
        ? Math.min((bounds.w - gapX) / 2, 430)
        : count === 4
          ? Math.min((bounds.w - gapX) / 2, 430)
          : cols < maxColsInGrid && !isCompact && r === 0 && hasTop3Spotlight
            ? Math.min((bounds.w - gapX * (cols - 1)) / cols, baseCellW * 1.16)
            : count <= 6 && maxColsInGrid === cols
              ? Math.min((bounds.w - gapX * (cols - 1)) / cols, 360)
              : baseCellW;

    const totalRowW = cardW * cols + gapX * (cols - 1);
    const startX = bounds.x + (bounds.w - totalRowW) / 2;

    const tier: CardTier =
      isCompact
        ? 'compact'
        : hasTop3Spotlight && r === 0 && count >= 5
          ? 'podium'
          : 'standard';
    const shape: 'rounded' | 'circle' = isCompact ? 'circle' : 'rounded';

    for (let c = 0; c < cols && itemIndex < count; c += 1) {
      slots.push({
        index: itemIndex,
        x: startX + c * (cardW + gapX),
        y: cursorY,
        w: cardW,
        h: rowH,
        tier,
        shape,
        row: r,
        rowLength: cols,
      });
      itemIndex += 1;
    }
    cursorY += rowH + gapY;
  }

  return slots;
}
