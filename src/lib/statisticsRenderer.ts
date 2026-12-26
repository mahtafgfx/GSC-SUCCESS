import {
  COLLEGE_LOGO_URL,
  GSCITC_LOGO_DARK_BG_URL,
  formatNumber,
} from '../data/catalogs';
import { canvasToBlob, downloadBlob, waitForFonts } from './posterRenderer';

export interface YearStatRow {
  year: number;
  Medical: number;
  University: number;
  'Abroad University': number;
  'Agriculture University': number;
  Engineering: number;
  Other: number;
}

export interface CategoryStatItem {
  key:
    | 'Medical'
    | 'University'
    | 'Abroad University'
    | 'Agriculture University'
    | 'Engineering'
    | 'Other';
  name: string;
  value: number;
}

export interface InstitutionStatItem {
  name: string;
  count: number;
}

export interface StatisticsExportData {
  byYear: YearStatRow[];
  byCategory: CategoryStatItem[];
  topInstitutions: InstitutionStatItem[];
  total: number;
  lang: 'en' | 'bn';
  categoryLabels: Record<
    | 'Medical'
    | 'University'
    | 'Abroad University'
    | 'Agriculture University'
    | 'Engineering'
    | 'Other',
    string
  >;
}

const SCALE = 2;

const CATEGORY_COLORS: Record<
  | 'Medical'
  | 'University'
  | 'Abroad University'
  | 'Agriculture University'
  | 'Engineering'
  | 'Other',
  string
> = {
  Medical: '#D3BCFF',
  University: '#B794F6',
  'Abroad University': '#7F6AD6',
  'Agriculture University': '#9D7DD8',
  Engineering: '#9061E0',
  Other: '#6A3FB5',
};

const imageCache = new Map<string, HTMLImageElement | null>();

function loadLocalImage(url: string): Promise<HTMLImageElement | null> {
  if (imageCache.has(url)) return Promise.resolve(imageCache.get(url) ?? null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => {
      imageCache.set(url, null);
      resolve(null);
    };
    img.src = url;
  });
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

function drawContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  boxSize: number
) {
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;
  const ratio = Math.min(boxSize / img.naturalWidth, boxSize / img.naturalHeight);
  const w = img.naturalWidth * ratio;
  const h = img.naturalHeight * ratio;
  ctx.drawImage(img, x + (boxSize - w) / 2, y + (boxSize - h) / 2, w, h);
}

function getWebsiteHost(): string {
  const envUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim();
  if (envUrl) {
    try {
      return new URL(envUrl).host;
    } catch {
      return envUrl.replace(/^https?:\/\//, '');
    }
  }
  if (typeof window !== 'undefined' && window.location.host) {
    return window.location.host;
  }
  return 'gsc-success-stories';
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function drawFrameBackground(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const grad = ctx.createLinearGradient(0, 0, W * 0.35, H);
  grad.addColorStop(0, '#0B0419');
  grad.addColorStop(0.55, '#1A0B33');
  grad.addColorStop(1, '#26104B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, 80, 20, W * 0.5, 80, W * 0.55);
  glow.addColorStop(0, 'rgba(183, 148, 246, 0.2)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H * 0.5);

  const bottomGlow = ctx.createRadialGradient(W * 0.85, H * 0.9, 20, W * 0.85, H * 0.9, W * 0.45);
  bottomGlow.addColorStop(0, 'rgba(106, 63, 181, 0.24)');
  bottomGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, W, H);

  roundRect(ctx, 22, 22, W - 44, H - 44, 24);
  ctx.strokeStyle = 'rgba(183, 148, 246, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHeaderAndFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  title: string,
  subtitle: string,
  lang: 'en' | 'bn',
  collegeImg: HTMLImageElement | null,
  gscitcImg: HTMLImageElement | null
) {
  const padX = 56;

  // Transparent official Government Science College crest (no white background)
  drawContain(ctx, collegeImg, padX, 44, 62);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#F7F3FF';
  ctx.font = '700 20px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText('Government Science College', padX + 76, 51);
  ctx.fillStyle = '#C6B6E8';
  ctx.font = '500 15px "Noto Sans Bengali", "Inter", sans-serif';
  ctx.fillText('সরকারি বিজ্ঞান কলেজ', padX + 76, 77);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#D3BCFF';
  ctx.font = '700 26px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(title, W - padX, 48);
  ctx.fillStyle = '#A795CC';
  ctx.font = '500 14px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(subtitle, W - padX, 82);

  ctx.fillStyle = 'rgba(183, 148, 246, 0.2)';
  ctx.fillRect(padX, 120, W - padX * 2, 1.5);

  // Footer
  const fy = H - 78;
  ctx.fillStyle = 'rgba(183, 148, 246, 0.2)';
  ctx.fillRect(padX, fy, W - padX * 2, 1.5);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#A795CC';
  ctx.font = '500 14px "Inter", sans-serif';
  ctx.fillText(
    lang === 'bn'
      ? `${getWebsiteHost()}  ·  প্রকাশিত তথ্যের ভিত্তিতে`
      : `${getWebsiteHost()}  ·  Based on published stories`,
    padX,
    fy + 30
  );

  const markSize = 32;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#D6C7F7';
  ctx.font = '600 15px "Inter", sans-serif';
  ctx.fillText('Credit: GSCITC', W - padX - markSize - 8, fy + 30);
  drawContain(ctx, gscitcImg, W - padX - markSize, fy + 30 - markSize / 2, markSize);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  heading: string
) {
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(34, 15, 66, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(183, 148, 246, 0.22)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#F5F0FF';
  ctx.font = '700 20px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(heading, x + 26, y + 22);
}

function drawYearBarChart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  data: StatisticsExportData
) {
  const { byYear, lang, categoryLabels } = data;
  const heading = lang === 'bn' ? 'সালভিত্তিক সফল শিক্ষার্থী' : 'Achievers by year';
  drawPanel(ctx, x, y, w, h, heading);

  // Legend top-right of panel
  const series: Array<
    | 'Medical'
    | 'University'
    | 'Abroad University'
    | 'Agriculture University'
    | 'Engineering'
    | 'Other'
  > = [
    'Medical',
    'University',
    ...(byYear.some((r) => r['Abroad University'] > 0)
      ? (['Abroad University'] as const)
      : []),
    ...(byYear.some((r) => r['Agriculture University'] > 0)
      ? (['Agriculture University'] as const)
      : []),
    'Engineering',
    ...(byYear.some((r) => r.Other > 0) ? (['Other'] as const) : []),
  ];
  let lx = x + w - 26;
  ctx.textBaseline = 'middle';
  ctx.font = '500 13px "Inter", "Noto Sans Bengali", sans-serif';
  for (let i = series.length - 1; i >= 0; i -= 1) {
    const key = series[i];
    const label = categoryLabels[key];
    const lw = ctx.measureText(label).width;
    lx -= lw;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#C6B6E8';
    ctx.fillText(label, lx, y + 32);
    lx -= 18;
    roundRect(ctx, lx, y + 26, 12, 12, 3);
    ctx.fillStyle = CATEGORY_COLORS[key];
    ctx.fill();
    lx -= 18;
  }

  const plotX = x + 64;
  const plotY = y + 72;
  const plotW = w - 92;
  const plotH = h - 122;

  const totals = byYear.map(
    (r) =>
      r.Medical +
      r.University +
      r['Abroad University'] +
      r['Agriculture University'] +
      r.Engineering +
      r.Other
  );
  const rawMax = Math.max(1, ...totals);
  const step = Math.max(1, Math.ceil(rawMax / 4));
  const yMax = step * 4;

  // Horizontal grid + Y labels
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '500 13px "Inter", "Noto Sans Bengali", sans-serif';
  for (let i = 0; i <= 4; i += 1) {
    const val = i * step;
    const gy = plotY + plotH - (val / yMax) * plotH;
    ctx.strokeStyle = i === 0 ? 'rgba(183, 148, 246, 0.28)' : 'rgba(183, 148, 246, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, gy);
    ctx.lineTo(plotX + plotW, gy);
    ctx.stroke();

    ctx.fillStyle = '#9884BF';
    ctx.fillText(formatNumber(val, lang), plotX - 12, gy);
  }

  // Stacked bars
  const count = Math.max(1, byYear.length);
  const slotW = plotW / count;
  const barW = Math.min(82, Math.max(20, slotW * 0.56));

  byYear.forEach((row, idx) => {
    const bx = plotX + idx * slotW + (slotW - barW) / 2;
    let cursorY = plotY + plotH;
    const total =
      row.Medical +
      row.University +
      row['Abroad University'] +
      row['Agriculture University'] +
      row.Engineering +
      row.Other;

    series.forEach((key) => {
      const val = row[key];
      if (val <= 0) return;
      const segH = (val / yMax) * plotH;
      const segY = cursorY - segH;
      ctx.fillStyle = CATEGORY_COLORS[key];
      ctx.fillRect(bx, segY, barW, segH);
      cursorY = segY;
    });

    // Total count above bar
    if (total > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#F5F0FF';
      ctx.font = '700 13px "Inter", "Noto Sans Bengali", sans-serif';
      ctx.fillText(formatNumber(total, lang), bx + barW / 2, cursorY - 6);
    }

    // X year label
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#C6B6E8';
    ctx.font = '600 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      lang === 'bn' ? formatNumber(row.year, 'bn').replace(/,/g, '') : String(row.year),
      bx + barW / 2,
      plotY + plotH + 12
    );
  });
}

function drawCategoryDonut(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  data: StatisticsExportData
) {
  const { byCategory, total, lang } = data;
  const heading = lang === 'bn' ? 'বিভাগভিত্তিক অংশ' : 'Category share';
  drawPanel(ctx, x, y, w, h, heading);

  const legendH = byCategory.length * 28 + 20;
  const availH = h - 76 - legendH;
  const outerR = Math.max(54, Math.min(w * 0.31, availH * 0.46, 128));
  const innerR = outerR * 0.62;
  const cx = x + w / 2;
  const cy = y + 66 + availH / 2;

  let startAngle = -Math.PI / 2;
  const gapAngle = byCategory.length > 1 ? 0.045 : 0;

  byCategory.forEach((item) => {
    const sliceAngle = (item.value / Math.max(1, total)) * Math.PI * 2;
    const endAngle = startAngle + Math.max(0.01, sliceAngle - gapAngle);
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, endAngle);
    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = CATEGORY_COLORS[item.key];
    ctx.fill();
    startAngle += sliceAngle;
  });

  // Center total label
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F7F3FF';
  ctx.font = '800 32px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(formatNumber(total, lang), cx, cy - 8);
  ctx.fillStyle = '#A795CC';
  ctx.font = '500 13px "Inter", "Noto Sans Bengali", sans-serif';
  ctx.fillText(lang === 'bn' ? 'মোট' : 'Total', cx, cy + 19);

  // Clean breakdown rows below donut
  let ly = y + h - legendH - 8;
  const rowLeft = x + 32;
  const rowRight = x + w - 32;
  byCategory.forEach((item) => {
    const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
    roundRect(ctx, rowLeft, ly + 4, 12, 12, 3);
    ctx.fillStyle = CATEGORY_COLORS[item.key];
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#E8DCFF';
    ctx.font = '500 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(item.name, rowLeft + 22, ly + 1);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#D3BCFF';
    ctx.font = '700 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      `${formatNumber(item.value, lang)} (${formatNumber(pct, lang)}%)`,
      rowRight,
      ly + 1
    );
    ly += 28;
  });
}

function drawTopInstitutions(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  data: StatisticsExportData
) {
  const { topInstitutions, lang } = data;
  const heading = lang === 'bn' ? 'শীর্ষ প্রতিষ্ঠানসমূহ' : 'Top institutions';
  drawPanel(ctx, x, y, w, h, heading);

  const rows = topInstitutions.slice(0, 10);
  if (rows.length === 0) return;

  const maxCount = Math.max(1, ...rows.map((r) => r.count));
  const startY = y + 66;
  const rowH = Math.min(36, (h - 86) / Math.max(1, rows.length));
  const nameMaxW = Math.min(430, w * 0.46);
  const barX = x + 60 + nameMaxW + 20;
  const countReserve = 58;
  const barMaxW = Math.max(80, x + w - 28 - countReserve - barX);

  rows.forEach((row, idx) => {
    const ry = startY + idx * rowH;
    const centerY = ry + rowH * 0.48;

    // Rank number
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = idx < 3 ? '#F5C542' : '#9884BF';
    ctx.font = '700 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(formatNumber(idx + 1, lang), x + 28, centerY);

    // Institution name
    ctx.fillStyle = '#EDE4FF';
    ctx.font = '500 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(truncateText(ctx, row.name, nameMaxW), x + 60, centerY);

    // Track + filled bar
    const trackH = Math.max(10, Math.min(14, rowH * 0.4));
    roundRect(ctx, barX, centerY - trackH / 2, barMaxW, trackH, trackH / 2);
    ctx.fillStyle = 'rgba(183, 148, 246, 0.12)';
    ctx.fill();

    const fillW = Math.max(10, (row.count / maxCount) * barMaxW);
    const barGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
    barGrad.addColorStop(0, '#9061E0');
    barGrad.addColorStop(1, '#D3BCFF');
    roundRect(ctx, barX, centerY - trackH / 2, fillW, trackH, trackH / 2);
    ctx.fillStyle = barGrad;
    ctx.fill();

    // Count value
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F5F0FF';
    ctx.font = '700 15px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(formatNumber(row.count, lang), x + w - 28, centerY);
  });
}

function drawKpiStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  data: StatisticsExportData
) {
  const { total, byCategory, lang, categoryLabels } = data;
  const countOf = (key: CategoryStatItem['key']) =>
    byCategory.find((c) => c.key === key)?.value ?? 0;

  const cards = [
    { label: lang === 'bn' ? 'মোট শিক্ষার্থী' : 'Total Students', value: total, color: '#F7F3FF' },
    { label: categoryLabels.Medical, value: countOf('Medical'), color: '#D3BCFF' },
    { label: categoryLabels.University, value: countOf('University'), color: '#B794F6' },
    {
      label: categoryLabels['Abroad University'],
      value: countOf('Abroad University'),
      color: '#7F6AD6',
    },
    {
      label: categoryLabels['Agriculture University'],
      value: countOf('Agriculture University'),
      color: '#9D7DD8',
    },
    { label: categoryLabels.Engineering, value: countOf('Engineering'), color: '#9061E0' },
  ];

  const gap = 18;
  const cardW = (w - gap * (cards.length - 1)) / cards.length;
  const cardH = 88;

  cards.forEach((c, idx) => {
    const cx = x + idx * (cardW + gap);
    roundRect(ctx, cx, y, cardW, cardH, 16);
    ctx.fillStyle = 'rgba(42, 20, 80, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(183, 148, 246, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#B7A4DA';
    ctx.font = '500 13px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(c.label, cx + 22, y + 18);

    ctx.fillStyle = c.color;
    ctx.font = '800 32px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(formatNumber(c.value, lang), cx + 22, y + 38);
  });

  return cardH;
}

export type StatisticsFigureKind = 'full' | 'year' | 'category' | 'institutions';

export async function exportStatisticsFigure(
  kind: StatisticsFigureKind,
  data: StatisticsExportData
): Promise<void> {
  await waitForFonts();
  const [collegeImg, gscitcImg] = await Promise.all([
    loadLocalImage(COLLEGE_LOGO_URL),
    loadLocalImage(GSCITC_LOGO_DARK_BG_URL),
  ]);

  const dimsByKind: Record<StatisticsFigureKind, { W: number; H: number; file: string }> = {
    full: { W: 1200, H: 1120, file: 'gsc-statistics-overview.png' },
    year: { W: 1200, H: 680, file: 'gsc-achievers-by-year.png' },
    category: { W: 900, H: 760, file: 'gsc-category-share.png' },
    institutions: {
      W: 1200,
      H: Math.max(540, 290 + Math.min(10, data.topInstitutions.length) * 38),
      file: 'gsc-top-institutions.png',
    },
  };

  const { W, H, file } = dimsByKind[kind];
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas context.');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const padX = 56;
  const contentW = W - padX * 2;
  drawFrameBackground(ctx, W, H);

  const titles: Record<StatisticsFigureKind, string> = {
    full: data.lang === 'bn' ? 'ভর্তি পরিসংখ্যান' : 'Admission Statistics',
    year: data.lang === 'bn' ? 'সালভিত্তিক পরিসংখ্যান' : 'Achievers by Year',
    category: data.lang === 'bn' ? 'বিভাগভিত্তিক অংশ' : 'Category Share',
    institutions: data.lang === 'bn' ? 'শীর্ষ প্রতিষ্ঠান' : 'Top Institutions',
  };
  const subtitle =
    data.lang === 'bn'
      ? `মোট ${formatNumber(data.total, 'bn')} জন সফল শিক্ষার্থী`
      : `${data.total} published success stories`;

  drawHeaderAndFooter(ctx, W, H, titles[kind], subtitle, data.lang, collegeImg, gscitcImg);

  const bodyY = 148;
  const bodyH = H - bodyY - 102;

  if (kind === 'full') {
    const kpiH = drawKpiStrip(ctx, padX, bodyY, contentW, data);
    const chartsY = bodyY + kpiH + 24;
    const chartsH = 388;
    const gap = 22;
    const barW = Math.round(contentW * 0.63);
    const donutW = contentW - barW - gap;

    drawYearBarChart(ctx, padX, chartsY, barW, chartsH, data);
    drawCategoryDonut(ctx, padX + barW + gap, chartsY, donutW, chartsH, data);

    const instY = chartsY + chartsH + 24;
    const instH = bodyY + bodyH - instY;
    drawTopInstitutions(ctx, padX, instY, contentW, instH, data);
  } else if (kind === 'year') {
    drawYearBarChart(ctx, padX, bodyY, contentW, bodyH, data);
  } else if (kind === 'category') {
    drawCategoryDonut(ctx, padX, bodyY, contentW, bodyH, data);
  } else {
    drawTopInstitutions(ctx, padX, bodyY, contentW, bodyH, data);
  }

  const blob = await canvasToBlob(canvas);
  downloadBlob(blob, file);
}
