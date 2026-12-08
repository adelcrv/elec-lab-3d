/**
 * Signature typographic & geometric emblem renderer for "صنعة 2" (SANAA 2) electrical gear.
 * Used across both the main 3D Lab decals and Workshop dynamic component faceplates.
 */

export function drawSanaaBrandMark(ctx, x, y, width, height, opts = {}) {
  const {
    badgeBg = '#0f256e',
    accentGold = '#f59e0b',
    textColor = '#0f256e',
    numColor = '#ffffff',
    subColor = '#d97706',
    centered = false
  } = opts;

  ctx.save();
  const h = height;
  const badgeSize = h * 0.86;
  const radius = badgeSize * 0.24;

  const startX = centered ? x - width / 2 : x;
  const bx = startX;
  const by = y + (h - badgeSize) / 2;

  // Rounded deep-cobalt badge with gold lightning/2 emblem
  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.roundRect(bx, by, badgeSize, badgeSize, radius);
  ctx.fill();

  ctx.strokeStyle = accentGold;
  ctx.lineWidth = Math.max(2, h * 0.055);
  ctx.stroke();

  // Stylish bold "2" inside the badge
  ctx.fillStyle = numColor;
  ctx.font = `900 ${Math.round(badgeSize * 0.72)}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2', bx + badgeSize * 0.5, by + badgeSize * 0.54);

  // Small gold spark accent at top-right corner of badge
  ctx.fillStyle = accentGold;
  ctx.beginPath();
  ctx.arc(bx + badgeSize * 0.8, by + badgeSize * 0.22, badgeSize * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Signature Arabic brand typography "صنعة" next to badge
  const textX = bx + badgeSize + h * 0.18;
  ctx.fillStyle = textColor;
  ctx.font = `900 ${Math.round(h * 0.74)}px 'Segoe UI', Tahoma, Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('صنعة', textX, y + h * 0.44);

  // Subtle gold underline bar below "صنعة"
  const barW = Math.max(24, width - (textX - startX) - 6);
  if (barW > 18) {
    ctx.fillStyle = subColor;
    ctx.beginPath();
    ctx.roundRect(textX, y + h * 0.84, barW, Math.max(3, h * 0.08), 4);
    ctx.fill();
  }

  ctx.restore();
}
