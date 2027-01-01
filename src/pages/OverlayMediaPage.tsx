import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { renderMessageWithEmojis } from '../utils/brandEmojis';

interface ActiveMedia {
  id: string;
  supporterName: string;
  amountGel: number;
  youtubeVideoId: string;
  startSeconds: number;
  durationSeconds: number;
  message: string;
}

export function OverlayMediaPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key') || '';
  const preview = searchParams.get('preview') === '1';

  const [active, setActive] = useState<ActiveMedia | null>(
    preview
      ? {
          id: 'preview',
          supporterName: 'გიო',
          amountGel: 10,
          youtubeVideoId: 'jfKfPfyJRdk',
          startSeconds: 0,
          durationSeconds: 30,
          message: 'მაგარი სიმღერაა სტრიმისთვის!',
        }
      : null
  );
  const [remaining, setRemaining] = useState<number>(preview ? 30 : 0);

  // Transparent background for OBS Browser Source
  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'transparent';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  // SSE subscription for live media_play & media_skip commands
  useEffect(() => {
    if (!slug) return;
    const es = new EventSource(
      `/api/overlay/${encodeURIComponent(slug)}/stream?key=${encodeURIComponent(key)}`
    );

    es.addEventListener('media_play', (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data) as ActiveMedia;
        setActive(evt);
        setRemaining(evt.durationSeconds);
      } catch {
        // Ignore
      }
    });

    es.addEventListener('media_skip', (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data) as { id?: string };
        setActive((prev) => {
          if (!prev) return null;
          if (evt.id && prev.id !== evt.id) return prev;
          setRemaining(0);
          return null;
        });
      } catch {
        setActive(null);
        setRemaining(0);
      }
    });

    return () => {
      es.close();
    };
  }, [slug, key]);

  // Countdown timer — automatically stops video when duration finishes
  useEffect(() => {
    if (!active) return;
    if (remaining <= 0) {
      setActive(null);
      return;
    }
    const timer = setTimeout(() => {
      setRemaining((r) => r - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [active, remaining]);

  if (!active) {
    return <div className="min-h-screen w-full bg-transparent" />;
  }

  const pct = Math.max(0, Math.min(100, Math.round((remaining / active.durationSeconds) * 100)));
  const embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(
    active.youtubeVideoId
  )}?autoplay=1&start=${active.startSeconds}&controls=0&rel=0&modestbranding=1`;

  return (
    <div className="min-h-screen w-full bg-transparent flex items-center justify-center p-[20px]">
      <div className="w-full max-w-[640px] bg-white/95 border-2 border-[#c8312b] rounded-[24px] overflow-hidden shadow-[0_24px_60px_rgba(43,27,20,0.35)] flex flex-col">
        {/* Top donor header */}
        <div className="bg-[#2b1b14] text-white px-[20px] py-[12px] flex items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[10px] min-w-0">
            <img src="/assets/khinkali-logo-32.svg" alt="" className="size-[26px] shrink-0" />
            <span className="font-black text-[16px] truncate">
              {active.supporterName} · {active.amountGel} ₾
            </span>
          </div>
          <span className="rounded-[999px] bg-[#c8312b] px-[12px] py-[4px] text-[13px] font-black whitespace-nowrap">
            {remaining} წმ
          </span>
        </div>

        {/* 16:9 YouTube Player */}
        <div className="relative w-full aspect-video bg-black">
          <iframe
            key={active.id}
            src={embedSrc}
            title="BuyMeAKhinkali Media Share"
            className="absolute inset-0 w-full h-full border-0"
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
        </div>

        {/* Shrinking progress bar */}
        <div className="bg-[#fbe9cf] h-[6px] w-full overflow-hidden">
          <div
            className="bg-[#c8312b] h-[6px] transition-all duration-1000 linear"
            style={{ width: `${pct}%` }}
          />
        </div>

        {active.message && (
          <div className="px-[20px] py-[12px] bg-[#fff6e9] text-[#2b1b14] font-bold text-[15px] text-center">
            „{renderMessageWithEmojis(active.message, 22)}“
          </div>
        )}
      </div>
    </div>
  );
}
