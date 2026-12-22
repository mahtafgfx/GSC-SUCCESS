import type { StoryCategory } from '../types';

function drawHeartbeatLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  amp: number
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w * 0.28, y);
  ctx.lineTo(x + w * 0.34, y - amp * 0.35);
  ctx.lineTo(x + w * 0.4, y + amp * 0.25);
  ctx.lineTo(x + w * 0.46, y - amp);
  ctx.lineTo(x + w * 0.54, y + amp * 0.72);
  ctx.lineTo(x + w * 0.6, y - amp * 0.2);
  ctx.lineTo(x + w * 0.66, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
}

function drawMedicalCross(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const t = size * 0.34;
  const r = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx - t / 2, cy - r);
  ctx.lineTo(cx + t / 2, cy - r);
  ctx.lineTo(cx + t / 2, cy - t / 2);
  ctx.lineTo(cx + r, cy - t / 2);
  ctx.lineTo(cx + r, cy + t / 2);
  ctx.lineTo(cx + t / 2, cy + t / 2);
  ctx.lineTo(cx + t / 2, cy + r);
  ctx.lineTo(cx - t / 2, cy + r);
  ctx.lineTo(cx - t / 2, cy + t / 2);
  ctx.lineTo(cx - r, cy + t / 2);
  ctx.lineTo(cx - r, cy - t / 2);
  ctx.lineTo(cx - t / 2, cy - t / 2);
  ctx.closePath();
  ctx.stroke();
}

function drawStethoscope(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Ear tubes U shape
  ctx.beginPath();
  ctx.moveTo(-22, -32);
  ctx.lineTo(-22, -8);
  ctx.arc(0, -8, 22, Math.PI, 0, true);
  ctx.lineTo(22, -32);
  ctx.stroke();

  // Earpiece caps
  ctx.beginPath();
  ctx.arc(-22, -34, 4, 0, Math.PI * 2);
  ctx.arc(22, -34, 4, 0, Math.PI * 2);
  ctx.stroke();

  // Hose curve down to chest piece
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(0, 42, 34, 44, 34, 18);
  ctx.stroke();

  // Chest piece circle
  ctx.beginPath();
  ctx.arc(34, 10, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(34, 10, 3.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawDnaHelix(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  height: number,
  amp: number,
  angleRad = -0.35
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  const half = height / 2;
  const steps = 40;

  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const y = -half + t * height;
    const x = Math.sin(t * Math.PI * 3.2) * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const y = -half + t * height;
    const x = -Math.sin(t * Math.PI * 3.2) * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Rungs
  for (let i = 2; i < steps; i += 4) {
    const t = i / steps;
    const y = -half + t * height;
    const x = Math.sin(t * Math.PI * 3.2) * amp;
    ctx.beginPath();
    ctx.moveTo(-x * 0.92, y);
    ctx.lineTo(x * 0.92, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGraduationCap(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angleRad = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  const s = size / 2;

  // Diamond mortarboard
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.56);
  ctx.lineTo(s, -s * 0.08);
  ctx.lineTo(0, s * 0.36);
  ctx.lineTo(-s, -s * 0.08);
  ctx.closePath();
  ctx.stroke();

  // Base cap
  ctx.beginPath();
  ctx.moveTo(-s * 0.52, s * 0.14);
  ctx.lineTo(-s * 0.52, s * 0.52);
  ctx.quadraticCurveTo(0, s * 0.78, s * 0.52, s * 0.52);
  ctx.lineTo(s * 0.52, s * 0.14);
  ctx.stroke();

  // Tassel
  ctx.beginPath();
  ctx.moveTo(s * 0.92, -s * 0.04);
  ctx.lineTo(s * 0.92, s * 0.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s * 0.92, s * 0.54, s * 0.08, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawOpenBook(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angleRad = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  const hw = w / 2;
  const hh = h / 2;

  // Left page
  ctx.beginPath();
  ctx.moveTo(0, -hh * 0.65);
  ctx.quadraticCurveTo(-hw * 0.5, -hh, -hw, -hh * 0.65);
  ctx.lineTo(-hw, hh * 0.65);
  ctx.quadraticCurveTo(-hw * 0.5, hh * 0.4, 0, hh * 0.75);
  ctx.closePath();
  ctx.stroke();

  // Right page
  ctx.beginPath();
  ctx.moveTo(0, -hh * 0.65);
  ctx.quadraticCurveTo(hw * 0.5, -hh, hw, -hh * 0.65);
  ctx.lineTo(hw, hh * 0.65);
  ctx.quadraticCurveTo(hw * 0.5, hh * 0.4, 0, hh * 0.75);
  ctx.closePath();
  ctx.stroke();

  // Page lines
  for (let i = 0; i < 3; i += 1) {
    const ly = -hh * 0.25 + i * (hh * 0.32);
    ctx.beginPath();
    ctx.moveTo(-hw * 0.78, ly);
    ctx.lineTo(-hw * 0.18, ly);
    ctx.moveTo(hw * 0.18, ly);
    ctx.lineTo(hw * 0.78, ly);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFountainPen(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angleRad = -0.6
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  const s = size / 2;

  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.36, -s * 0.15);
  ctx.lineTo(s * 0.22, s * 0.55);
  ctx.lineTo(-s * 0.22, s * 0.55);
  ctx.lineTo(-s * 0.36, -s * 0.15);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(0, -s * 0.05);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -s * 0.02, s * 0.09, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(-s * 0.24, s * 0.55, s * 0.48, s * 0.22);
  ctx.stroke();
  ctx.restore();
}

function drawLaurelBranch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  mirror: 1 | -1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(mirror, 1);

  // Curved stem
  ctx.beginPath();
  ctx.arc(0, 0, radius, Math.PI * 0.65, Math.PI * 1.38);
  ctx.stroke();

  // Leaves along stem
  const leafCount = 7;
  for (let i = 0; i < leafCount; i += 1) {
    const t = i / (leafCount - 1);
    const a = Math.PI * 0.72 + t * Math.PI * 0.62;
    const lx = Math.cos(a) * radius;
    const ly = Math.sin(a) * radius;
    const leafAngle = a + 0.5;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(leafAngle);
    ctx.beginPath();
    ctx.ellipse(0, -9, 4.2, 10, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 9, 4.2, 10, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth = 10
) {
  const innerR = outerR * 0.78;
  const step = (Math.PI * 2) / teeth;

  ctx.beginPath();
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.68;
    const a4 = a0 + step;
    if (i === 0) ctx.moveTo(Math.cos(a0) * innerR + cx, Math.sin(a0) * innerR + cy);
    ctx.lineTo(Math.cos(a1) * outerR + cx, Math.sin(a1) * outerR + cy);
    ctx.lineTo(Math.cos(a2) * outerR + cx, Math.sin(a2) * outerR + cy);
    ctx.lineTo(Math.cos(a3) * innerR + cx, Math.sin(a3) * innerR + cy);
    ctx.lineTo(Math.cos(a4) * innerR + cx, Math.sin(a4) * innerR + cy);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, outerR * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, outerR * 0.2, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCircuitLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);

  const paths: [number, number][][] = [
    [
      [0, 0],
      [60, 0],
      [90, 30],
      [148, 30],
    ],
    [
      [0, 26],
      [38, 26],
      [68, 56],
      [118, 56],
    ],
    [
      [0, 52],
      [22, 52],
      [52, 82],
      [96, 82],
    ],
  ];

  for (const pts of paths) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    const end = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(end[0] + 5, end[1], 4.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDraftingCompass(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angleRad = 0.22
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  const s = size / 2;

  ctx.beginPath();
  ctx.arc(0, -s * 0.65, s * 0.14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-s * 0.08, -s * 0.53);
  ctx.lineTo(-s * 0.58, s * 0.78);
  ctx.moveTo(s * 0.08, -s * 0.53);
  ctx.lineTo(s * 0.58, s * 0.78);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -s * 0.53, s * 0.65, Math.PI * 0.34, Math.PI * 0.66);
  ctx.stroke();
  ctx.restore();
}

function drawBlueprintGrid(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  step: number
) {
  ctx.beginPath();
  for (let x = 28; x <= W - 28; x += step) {
    ctx.moveTo(x, 28);
    ctx.lineTo(x, H - 28);
  }
  for (let y = 28; y <= H - 28; y += step) {
    ctx.moveTo(28, y);
    ctx.lineTo(W - 28, y);
  }
  ctx.stroke();
}

/**
 * Draws theme-coloured category artwork behind the poster content.
 */
export function drawCategoryBackgroundArtwork(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  categories: StoryCategory[],
  strokePrimary: string,
  strokeSubtle: string
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (categories.includes('Medical')) {
    ctx.strokeStyle = strokePrimary;
    ctx.lineWidth = 3.2;
    drawStethoscope(ctx, 128, 244, 1.55);
    drawDnaHelix(ctx, W - 96, H * 0.44, 340, 30, -0.22);
    drawMedicalCross(ctx, W - 112, 116, 62);
    drawMedicalCross(ctx, 92, H - 160, 50);

    ctx.strokeStyle = strokeSubtle;
    ctx.lineWidth = 3;
    drawHeartbeatLine(ctx, 38, H - 122, 320, 34);
    drawHeartbeatLine(ctx, W - 358, H - 122, 320, 34);
    drawMedicalCross(ctx, 162, 122, 28);
  }

  if (categories.includes('Engineering')) {
    ctx.strokeStyle = strokeSubtle;
    ctx.lineWidth = 1.4;
    drawBlueprintGrid(ctx, W, H, 64);

    ctx.strokeStyle = strokePrimary;
    ctx.lineWidth = 3;
    drawGear(ctx, W - 112, 118, 66, 10);
    drawGear(ctx, W - 184, 190, 38, 8);
    drawDraftingCompass(ctx, 104, H - 178, 112, 0.2);
    drawCircuitLines(ctx, 28, 190, 1, 1.15);
    drawCircuitLines(ctx, W - 28, H - 236, -1, 1.15);
  }

  if (
    categories.includes('University') ||
    categories.includes('Agriculture University')
  ) {
    ctx.strokeStyle = strokePrimary;
    ctx.lineWidth = 3;
    drawGraduationCap(ctx, W - 116, 112, 86, 0.14);
    drawOpenBook(ctx, 118, H - 168, 112, 72, -0.14);
    drawFountainPen(ctx, W - 108, H - 174, 86, -0.62);

    ctx.strokeStyle = strokeSubtle;
    ctx.lineWidth = 2.5;
    drawLaurelBranch(ctx, 96, 224, 70, 1);
    drawLaurelBranch(ctx, W - 96, 224, 70, -1);
    drawOpenBook(ctx, W - 122, 250, 68, 44, 0.12);
    drawGraduationCap(ctx, 104, 116, 58, -0.12);
  }

  ctx.restore();
}

export function drawCategoryIconRow(
  ctx: CanvasRenderingContext2D,
  categories: StoryCategory[],
  centerX: number,
  centerY: number,
  strokePrimary: string,
  strokeSecondary: string
) {
  const iconCategories: ('Medical' | 'Engineering' | 'University')[] = [];
  for (const category of categories) {
    const iconCategory =
      category === 'Agriculture University' ? 'University' : category;
    if (
      (iconCategory === 'Medical' ||
        iconCategory === 'Engineering' ||
        iconCategory === 'University') &&
      !iconCategories.includes(iconCategory)
    ) {
      iconCategories.push(iconCategory);
    }
  }
  const iconSize = 42;
  const gap = 60;
  const startX = centerX - ((iconCategories.length - 1) * gap) / 2;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  iconCategories.forEach((category, index) => {
    const cx = startX + index * gap;
    ctx.strokeStyle = index % 2 === 0 ? strokePrimary : strokeSecondary;
    if (category === 'Medical') {
      drawMedicalCross(ctx, cx, centerY, iconSize);
    } else if (category === 'Engineering') {
      drawGear(ctx, cx, centerY, iconSize / 2, 8);
    } else {
      drawGraduationCap(ctx, cx, centerY, iconSize, 0);
    }
  });
  ctx.restore();
}

/**
 * Draws a crisp circular corner emblem representing a student's category.
 */
export function drawCategoryEmblemBadge(
  ctx: CanvasRenderingContext2D,
  category: StoryCategory,
  cx: number,
  cy: number,
  radius: number,
  colors: { fill: string; stroke: string; icon: string }
) {
  ctx.save();

  // Outer medallion
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = colors.fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, radius * 0.1);
  ctx.strokeStyle = colors.stroke;
  ctx.stroke();

  // Inner icon
  ctx.strokeStyle = colors.icon;
  ctx.fillStyle = colors.icon;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.4, radius * 0.095);

  if (category === 'Medical') {
    drawMedicalCross(ctx, cx, cy, radius * 1.05);
  } else if (category === 'Engineering') {
    drawGear(ctx, cx, cy, radius * 0.56, 8);
  } else {
    drawGraduationCap(ctx, cx, cy + radius * 0.04, radius * 1.15, 0);
  }

  ctx.restore();
}
