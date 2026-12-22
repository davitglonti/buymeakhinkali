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
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 2;
  }
  ctx.font = `${weight} ${minSize}px "Noto Sans Georgian", sans-serif`;
  return minSize;
}

export async function downloadStoryCardPng(params: {
  supporterName: string;
  creatorName: string;
  creatorSlug: string;
  khinkaliCount: number;
  totalGel: number;
  tierLabel?: string;
}) {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient (warm cream -> soft peach)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#fff6e9');
  bg.addColorStop(1, '#fbe9cf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative top red arc
  ctx.fillStyle = '#c8312b';
  ctx.beginPath();
  ctx.arc(width / 2, -160, 420, 0, Math.PI * 2);
  ctx.fill();

  // Brand header
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px "Noto Sans Georgian", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BuyMeAKhinkali', width / 2, 148);

  // White centered card
  const cardX = 80;
  const cardY = 370;
  const cardW = width - 160; // 920px
  const cardH = 1160;
  const radius = 56;
  const innerMaxW = cardW - 104; // 816px safe content width

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#e6d3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Soft peach illustration circle
  ctx.fillStyle = '#fbe9cf';
  ctx.beginPath();
  ctx.arc(width / 2, cardY + 235, 145, 0, Math.PI * 2);
  ctx.fill();

  // Draw khinkali SVG onto canvas
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.drawImage(img, width / 2 - 105, cardY + 130, 210, 210);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = '/assets/khinkali-hero-150.svg';
  });

  // Headline
  ctx.fillStyle = '#2b1b14';
  fitFontSize(ctx, 'მე მხარი დავუჭირე!', 900, 56, 36, innerMaxW);
  ctx.fillText('მე მხარი დავუჭირე!', width / 2, cardY + 480);

  // Creator name (auto-fit)
  ctx.fillStyle = '#c8312b';
  fitFontSize(ctx, params.creatorName, 900, 62, 34, innerMaxW);
  ctx.fillText(params.creatorName, width / 2, cardY + 580);

  // Dynamic Highlight Pill (auto-width + auto-font so text never overflows)
  const amountText = params.tierLabel
    ? `${params.tierLabel} · ${params.totalGel} ₾`
    : `${params.khinkaliCount} ხინკალი · ${params.totalGel} ₾`;
  const pillPadX = 56;
  const maxPillW = innerMaxW;
  fitFontSize(ctx, amountText, 800, 42, 24, maxPillW - pillPadX * 2);
  const measuredAmountW = ctx.measureText(amountText).width;
  const pillW = Math.min(maxPillW, Math.max(460, measuredAmountW + pillPadX * 2));
  const pillH = 120;
  const pillX = (width - pillW) / 2;
  const pillY = cardY + 665;

  ctx.fillStyle = '#fbe9cf';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 32);
  ctx.fill();

  ctx.fillStyle = '#2b1b14';
  ctx.fillText(amountText, width / 2, pillY + pillH / 2 + 2);

  // Supporter signature (auto-fit)
  const supporterText = `— ${params.supporterName}`;
  ctx.fillStyle = '#7a675b';
  fitFontSize(ctx, supporterText, 600, 36, 24, innerMaxW);
  ctx.fillText(supporterText, width / 2, cardY + 875);

  // Dynamic URL CTA Pill (auto-width + auto-font)
  const urlText = `buymeakhinkali.ge/${params.creatorSlug}`;
  const urlPadX = 52;
  fitFontSize(ctx, urlText, 800, 34, 22, maxPillW - urlPadX * 2);
  const measuredUrlW = ctx.measureText(urlText).width;
  const urlW = Math.min(maxPillW, Math.max(520, measuredUrlW + urlPadX * 2));
  const urlH = 96;
  const urlX = (width - urlW) / 2;
  const urlY = cardY + 965;

  ctx.fillStyle = '#c8312b';
  ctx.beginPath();
  ctx.roundRect(urlX, urlY, urlW, urlH, 48);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillText(urlText, width / 2, urlY + urlH / 2 + 2);

  // Bottom caption
  ctx.fillStyle = '#7a675b';
  fitFontSize(ctx, 'მხარი დაუჭირე ავტორს — ერთი ხინკლით', 600, 32, 22, width - 140);
  ctx.fillText('მხარი დაუჭირე ავტორს — ერთი ხინკლით', width / 2, height - 155);

  const link = document.createElement('a');
  link.download = `buymeakhinkali-${params.creatorSlug}-story.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
