import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeProps {
  slug: string;
}

export function QrCode({ slug }: QrCodeProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');

  useEffect(() => {
    if (!slug) {
      setSvgMarkup('');
      return;
    }
    const url = `https://buymeakhinkali.ge/${slug}`;
    QRCode.toString(url, {
      type: 'svg',
      width: 216,
      margin: 2,
      color: {
        dark: '#2b1b14',
        light: '#ffffff',
      },
    })
      .then(setSvgMarkup)
      .catch(() => setSvgMarkup(''));
  }, [slug]);

  return (
    <div
      className="bg-white border-2 border-[#2b1b14] overflow-hidden relative shrink-0 size-[220px] flex items-center justify-center"
      aria-label={`QR კოდი buymeakhinkali.ge/${slug}`}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}

export async function downloadQrSvg(slug: string) {
  const url = `https://buymeakhinkali.ge/${slug}`;
  const svg = await QRCode.toString(url, {
    type: 'svg',
    width: 320,
    margin: 2,
    color: {
      dark: '#2b1b14',
      light: '#ffffff',
    },
  });
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `buymeakhinkali-${slug}-qr.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}
