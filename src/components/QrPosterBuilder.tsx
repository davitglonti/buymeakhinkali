import { useEffect, useState } from 'react';
import { Button } from './Button';
import {
  downloadQrPosterPng,
  POSTER_PRESETS,
  printQrPoster,
  renderQrPosterDataUrl,
  type PosterSize,
  type PosterTheme,
} from '../utils/qrPoster';

interface QrPosterBuilderProps {
  creatorName: string;
  tagline: string;
  slug: string;
  khinkaliPrice: number;
  verified?: boolean;
}

export function QrPosterBuilder({
  creatorName,
  tagline,
  slug,
  khinkaliPrice,
  verified,
}: QrPosterBuilderProps) {
  const [theme, setTheme] = useState<PosterTheme>('cream');
  const [size, setSize] = useState<PosterSize>('A5');
  const [headline, setHeadline] = useState(POSTER_PRESETS[0].text);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      renderQrPosterDataUrl({
        creatorName: creatorName || 'ავტორი',
        tagline: tagline || '',
        slug: slug || 'creator',
        khinkaliPrice: khinkaliPrice || 1,
        headline: headline.trim() || POSTER_PRESETS[0].text,
        theme,
        size: 'A6', // fast preview resolution
        verified,
      }).then((url) => {
        if (active) setPreviewUrl(url);
      });
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [creatorName, tagline, slug, khinkaliPrice, headline, theme, verified]);

  const currentOptions = {
    creatorName: creatorName || 'ავტორი',
    tagline: tagline || '',
    slug: slug || 'creator',
    khinkaliPrice: khinkaliPrice || 1,
    headline: headline.trim() || POSTER_PRESETS[0].text,
    theme,
    size,
    verified,
  };

  const handleDownload = async () => {
    setBusy(true);
    try {
      await downloadQrPosterPng(currentOptions);
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = async () => {
    setBusy(true);
    try {
      await printQrPoster(currentOptions);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[24px] w-full">
      <div className="flex flex-col gap-[4px]">
        <div className="flex items-center gap-[10px] flex-wrap">
          <h2 className="m-0 font-extrabold text-[#2b1b14] text-[22px]">
            დასაბეჭდი QR „დახლის ბარათი“
          </h2>
          <span className="inline-flex rounded-[999px] bg-[#fbe9cf] text-[#c8312b] px-[12px] py-[4px] text-[12px] font-bold">
            300 DPI · ოფლაინ ავტორებისთვის
          </span>
        </div>
        <p className="m-0 text-[#7a675b] text-[15px]">
          ქუჩის მუსიკოსებისთვის, კაფეებისთვის, მხატვრებისთვის და გიდებისთვის — დაბეჭდე და დადგი
          დახლზე ან გიტარის ჩანთაზე.
        </p>
      </div>

      <div className="flex flex-col xl:flex-row gap-[28px] items-stretch xl:items-start">
        {/* Controls */}
        <div className="flex-1 flex flex-col gap-[18px] min-w-0">
          {/* Theme selector */}
          <div className="flex flex-col gap-[8px]">
            <span className="font-bold text-[#2b1b14] text-[14px]">ბარათის სტილი</span>
            <div className="flex flex-wrap gap-[10px]">
              {(
                [
                  { id: 'cream', label: 'კრემისფერი', swatch: 'bg-[#fff6e9] border-[#c8312b]' },
                  { id: 'red', label: 'წითელი', swatch: 'bg-[#c8312b] border-[#c8312b]' },
                  { id: 'dark', label: 'მუქი ესპრესო', swatch: 'bg-[#2b1b14] border-[#f2a93b]' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`inline-flex items-center gap-[8px] rounded-[999px] px-[16px] py-[10px] text-[14px] font-bold transition-colors ${
                    theme === t.id
                      ? 'bg-[#fdecea] border-2 border-[#c8312b] text-[#c8312b]'
                      : 'bg-[#fffdf9] border border-[#e6d3b8] text-[#2b1b14] hover:border-[#d9c3a5]'
                  }`}
                >
                  <span className={`size-[14px] rounded-full border ${t.swatch}`} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Print Size */}
          <div className="flex flex-col gap-[8px]">
            <span className="font-bold text-[#2b1b14] text-[14px]">დასაბეჭდი ზომა</span>
            <div className="flex flex-wrap gap-[10px]">
              {(
                [
                  { id: 'A5', label: 'A5 სადგამი (148 × 210 მმ)' },
                  { id: 'A6', label: 'A6 დახლის ბარათი (105 × 148 მმ)' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSize(s.id)}
                  className={`rounded-[999px] px-[16px] py-[10px] text-[14px] font-bold transition-colors ${
                    size === s.id
                      ? 'bg-[#c8312b] text-white'
                      : 'bg-[#fffdf9] border border-[#e6d3b8] text-[#2b1b14] hover:bg-[#fbe9cf]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Headline presets */}
          <div className="flex flex-col gap-[8px]">
            <span className="font-bold text-[#2b1b14] text-[14px]">მზა ტექსტები</span>
            <div className="flex flex-wrap gap-[8px]">
              {POSTER_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setHeadline(p.text)}
                  className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[14px] py-[7px] text-[13px] font-bold text-[#2b1b14] hover:border-[#c8312b]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom headline */}
          <div className="flex flex-col gap-[8px]">
            <label htmlFor="poster-headline" className="font-bold text-[#2b1b14] text-[14px]">
              სათაური ბარათზე
            </label>
            <input
              id="poster-headline"
              type="text"
              maxLength={80}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-[12px] pt-[6px]">
            <Button type="button" onClick={handleDownload} disabled={busy}>
              {busy ? 'მზადდება...' : `გადმოწერა PNG (${size} · 300 DPI)`}
            </Button>
            <Button type="button" variant="secondary" onClick={handlePrint} disabled={busy}>
              პირდაპირ დაბეჭდვა / PDF
            </Button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="w-full xl:w-[320px] shrink-0 flex flex-col items-center gap-[10px]">
          <div className="w-full max-w-[300px] aspect-[1240/1748] rounded-[20px] overflow-hidden border border-[#e6d3b8] shadow-[0_14px_34px_rgba(43,27,20,0.12)] bg-[#fff6e9]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="დასაბეჭდი QR ბარათის პრევიუ"
                className="w-full h-full object-cover block"
              />
            ) : (
              <div className="w-full h-full animate-pulse bg-[#fbe9cf]/60" />
            )}
          </div>
          <span className="text-[13px] text-[#7a675b]">
            ლაივ-პრევიუ · სკანირდება 1+ მეტრიდან
          </span>
        </div>
      </div>
    </div>
  );
}
