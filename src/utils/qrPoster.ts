import QRCode from 'qrcode';

export type PosterTheme = 'cream' | 'red' | 'dark';
export type PosterSize = 'A5' | 'A6';

export interface QrPosterOptions {
  creatorName: string;
  tagline: string;
  slug: string;
  khinkaliPrice: number;
  headline: string;
  theme: PosterTheme;
  size: PosterSize;
  verified?: boolean;
}

export const POSTER_PRESETS = [
  { label: 'უნივერსალური', text: 'თუ მოგეწონა — დამპატიჟე ხინკალზე!' },
  { label: 'მუსიკოსი', text: 'მოგეწონა მუსიკა? დამპატიჟე ხინკალზე!' },
  { label: 'კაფე / ბარისტა', text: 'გემრიელი იყო? დატოვე ხინკალი!' },
  { label: 'გიდი / არტისტი', text: 'მოგეწონა ჩემი საქმე? დამპატიჟე ხინკალზე!' },
];

const THEME_PALETTES: Record<
  PosterTheme,
  {
    bgTop: string;
    bgBottom: string;
    accent: string;
    headerText: string;
    cardBg: string;
    cardBorder: string;
    ink: string;
    muted: string;
    pillBg: string;
    pillText: string;
    footerText: string;
  }
> = {
  cream: {
    bgTop: '#fff6e9',
    bgBottom: '#fbe9cf',
    accent: '#c8312b',
    headerText: '#ffffff',
    cardBg: '#ffffff',
    cardBorder: '#e6d3b8',
    ink: '#2b1b14',
    muted: '#7a675b',
    pillBg: '#c8312b',
    pillText: '#ffffff',
    footerText: '#7a675b',
  },
  red: {
    bgTop: '#c8312b',
    bgBottom: '#9f231e',
    accent: '#f2a93b',
    headerText: '#ffffff',
    cardBg: '#ffffff',
    cardBorder: '#fbe9cf',
    ink: '#2b1b14',
    muted: '#7a675b',
    pillBg: '#2b1b14',
    pillText: '#ffffff',
    footerText: '#ffe3df',
  },
  dark: {
    bgTop: '#2b1b14',
    bgBottom: '#1c110d',
    accent: '#f2a93b',
    headerText: '#fff6e9',
    cardBg: '#ffffff',
    cardBorder: '#f2a93b',
    ink: '#2b1b14',
    muted: '#7a675b',
    pillBg: '#c8312b',
    pillText: '#ffffff',
    footerText: '#d9c3a5',
  },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  maxSize: number,
  minSize: number,
  maxWidth: number
): number {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px "Noto Sans Georgian", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  ctx.font = `${weight} ${minSize}px "Noto Sans Georgian", sans-serif`;
  return minSize;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderQrPosterDataUrl(options: QrPosterOptions): Promise<string> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // 300 DPI print dimensions: A5 = 1748x2480, A6 = 1240x1748
  // We draw on a canonical 1240x1748 coordinate space and scale cleanly for A5!
  const baseW = 1240;
  const baseH = 1748;
  const scale = options.size === 'A5' ? 1748 / baseW : 1;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(baseW * scale);
  canvas.height = Math.round(baseH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);

  const p = THEME_PALETTES[options.theme];
  const url = `https://buymeakhinkali.ge/${options.slug}`;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, baseH);
  bg.addColorStop(0, p.bgTop);
  bg.addColorStop(1, p.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, baseW, baseH);

  // Subtle decorative top arc on cream theme
  if (options.theme === 'cream') {
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(baseW / 2, -260, 560, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brand header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.headerText;
  ctx.font = '900 50px "Noto Sans Georgian", sans-serif';
  ctx.fillText('BuyMeAKhinkali', baseW / 2, 138);

  // Outer white card
  const cardX = 86;
  const cardY = 260;
  const cardW = baseW - 172; // 1068
  const cardH = 1290;
  const innerMaxW = cardW - 120;

  ctx.save();
  ctx.fillStyle = p.cardBg;
  ctx.strokeStyle = p.cardBorder;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 56);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Headline (up to 2 lines, auto-sized)
  ctx.fillStyle = p.ink;
  let headSize = 54;
  ctx.font = `900 ${headSize}px "Noto Sans Georgian", sans-serif`;
  let headLines = wrapText(ctx, options.headline, innerMaxW, 2);
  while (
    headSize > 34 &&
    headLines.some((line) => ctx.measureText(line).width > innerMaxW)
  ) {
    headSize -= 2;
    ctx.font = `900 ${headSize}px "Noto Sans Georgian", sans-serif`;
    headLines = wrapText(ctx, options.headline, innerMaxW, 2);
  }
  const headStartY = headLines.length === 1 ? cardY + 125 : cardY + 98;
  headLines.forEach((line, idx) => {
    ctx.fillText(line, baseW / 2, headStartY + idx * (headSize + 14));
  });

  // Creator Name + Tagline
  const nameText = options.verified ? `${options.creatorName} ✓` : options.creatorName;
  ctx.fillStyle = '#c8312b';
  fitFontSize(ctx, nameText, 800, 44, 28, innerMaxW);
  ctx.fillText(nameText, baseW / 2, cardY + 245);

  if (options.tagline.trim()) {
    ctx.fillStyle = p.muted;
    fitFontSize(ctx, options.tagline, 500, 28, 20, innerMaxW);
    ctx.fillText(options.tagline, baseW / 2, cardY + 298);
  }

  // High-contrast scannable QR frame
  const qrBoxSize = 600;
  const qrBoxX = (baseW - qrBoxSize) / 2;
  const qrBoxY = cardY + 355;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2b1b14';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Generate high error-correction QR (level H so center badge never breaks scanning!)
  const qrDataUrl = await QRCode.toDataURL(url, {
    width: 540,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#2b1b14',
      light: '#ffffff',
    },
  });
  const qrImg = await loadImage(qrDataUrl);
  if (qrImg) {
    ctx.drawImage(qrImg, qrBoxX + 30, qrBoxY + 30, 540, 540);
  }

  // Center khinkali emblem inside QR (safe with level H!)
  const badgeR = 54;
  ctx.fillStyle = '#fff6e9';
  ctx.strokeStyle = '#2b1b14';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(baseW / 2, qrBoxY + qrBoxSize / 2, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const khinkaliImg = await loadImage('/assets/khinkali-logo-36.svg');
  if (khinkaliImg) {
    ctx.drawImage(khinkaliImg, baseW / 2 - 34, qrBoxY + qrBoxSize / 2 - 34, 68, 68);
  }

  // Scan instruction + price
  ctx.fillStyle = p.ink;
  ctx.font = '800 32px "Noto Sans Georgian", sans-serif';
  ctx.fillText(
    `დაასკანერე კამერით · 1 ხინკალი = ${options.khinkaliPrice} ₾`,
    baseW / 2,
    cardY + 1025
  );

  // Payment methods
  ctx.fillStyle = p.muted;
  ctx.font = '600 26px "Noto Sans Georgian", sans-serif';
  ctx.fillText('Apple Pay · Google Pay · ბარათი · რეგისტრაციის გარეშე', baseW / 2, cardY + 1078);

  // URL Pill
  const urlText = `buymeakhinkali.ge/${options.slug}`;
  fitFontSize(ctx, urlText, 800, 34, 22, innerMaxW - 88);
  const urlW = Math.min(innerMaxW, Math.max(540, ctx.measureText(urlText).width + 96));
  const urlH = 88;
  const urlX = (baseW - urlW) / 2;
  const urlY = cardY + 1142;

  ctx.fillStyle = p.pillBg;
  ctx.beginPath();
  ctx.roundRect(urlX, urlY, urlW, urlH, 44);
  ctx.fill();

  ctx.fillStyle = p.pillText;
  ctx.fillText(urlText, baseW / 2, urlY + urlH / 2 + 2);

  // Bottom footer
  ctx.fillStyle = p.footerText;
  ctx.font = '700 28px "Noto Sans Georgian", sans-serif';
  ctx.fillText('მხარი დაუჭირე ქართველ ავტორებს · BuyMeAKhinkali.ge', baseW / 2, baseH - 96);

  return canvas.toDataURL('image/png');
}

export async function downloadQrPosterPng(options: QrPosterOptions): Promise<void> {
  const dataUrl = await renderQrPosterDataUrl(options);
  if (!dataUrl) return;
  const a = document.createElement('a');
  a.download = `buymeakhinkali-${options.slug}-${options.size}-${options.theme}.png`;
  a.href = dataUrl;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function printQrPoster(options: QrPosterOptions): Promise<void> {
  const dataUrl = await renderQrPosterDataUrl(options);
  if (!dataUrl) return;
  const pageSizeCss = options.size === 'A5' ? 'A5 portrait' : 'A6 portrait';
  const win = window.open('', '_blank', 'width=800,height=1000');
  if (!win) return;
  win.document.write(`<!doctype html>
<html lang="ka">
<head>
  <meta charset="utf-8" />
  <title>BuyMeAKhinkali — დასაბეჭდი QR (${options.size})</title>
  <style>
    @page { size: ${pageSizeCss}; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; display: flex; align-items: center; justify-content: center; height: 100%; }
    img { width: 100%; height: 100%; object-fit: contain; display: block; }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="BuyMeAKhinkali QR Poster" onload="setTimeout(() => window.print(), 200)" />
</body>
</html>`);
  win.document.close();
}
