import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish } from '../data/supraCatalog';

interface LiveAlert {
  id: string;
  supporterName: string;
  khinkaliCount: number;
  amountGel: number;
  message: string;
  tierLabel?: string;
  ttsEnabled: boolean;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.38);
    });
  } catch {
    // Ignore autoplay restriction in headless contexts
  }
}

function speakAlert(alert: LiveAlert) {
  if (!alert.ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const text = `${alert.supporterName} გამოგიგზავნა ${alert.khinkaliCount} ხინკალი. ${alert.message}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ka-GE';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore TTS failures
  }
}

export function OverlayAlertPage() {
  const { slug = 'nika' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key') || '';
  const preview = searchParams.get('preview') === '1';

  const [currentAlert, setCurrentAlert] = useState<LiveAlert | null>(
    preview
      ? {
          id: 'preview',
          supporterName: 'გიო',
          khinkaliCount: 5,
          amountGel: 5,
          message: 'მაგარი სტრიმია! ხინკალი ჩემგან!',
          ttsEnabled: false,
        }
      : null
  );
  const queueRef = useRef<LiveAlert[]>([]);
  const showingRef = useRef(false);

  // Transparent background for OBS Browser Source
  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'transparent';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  useEffect(() => {
    const processQueue = () => {
      if (showingRef.current || queueRef.current.length === 0) return;
      const next = queueRef.current.shift()!;
      showingRef.current = true;
      setCurrentAlert(next);
      playChime();
      speakAlert(next);

      setTimeout(() => {
        setCurrentAlert(null);
        setTimeout(() => {
          showingRef.current = false;
          processQueue();
        }, 400);
      }, 6500);
    };

    const url = `/api/overlay/${encodeURIComponent(slug)}/stream?key=${encodeURIComponent(key)}`;
    const es = new EventSource(url);

    es.addEventListener('donation', (e) => {
      try {
        const parsed = JSON.parse((e as MessageEvent).data) as LiveAlert;
        queueRef.current.push(parsed);
        processQueue();
      } catch {
        // Ignore malformed event
      }
    });

    return () => {
      es.close();
    };
  }, [slug, key]);

  if (!currentAlert) {
    return <div className="min-h-screen w-full bg-transparent" />;
  }

  const supraDish = findSupraDish(currentAlert.tierLabel);

  return (
    <div className="min-h-screen w-full bg-transparent flex items-center justify-center p-[24px]">
      <div className="w-full max-w-[540px] bg-white/95 border-2 border-[#c8312b] rounded-[28px] p-[28px] shadow-[0_20px_50px_rgba(43,27,20,0.28)] flex flex-col items-center gap-[14px] text-center animate-[bounce_0.7s_ease-out_1]">
        <div className="size-[104px] rounded-[26px] bg-[#fbe9cf] flex items-center justify-center shadow-inner">
          {supraDish ? (
            <SupraIllustration id={supraDish.id} size={90} />
          ) : (
            <img
              src="/assets/khinkali-hero-150.svg"
              alt="ხინკალი"
              className="size-[72px] block"
            />
          )}
        </div>

        <div className="inline-flex items-center gap-[8px] rounded-[999px] bg-[#c8312b] text-white px-[18px] py-[6px] text-[16px] font-black">
          <span>
            {currentAlert.tierLabel
              ? `${currentAlert.tierLabel}`
              : `${currentAlert.khinkaliCount} ხინკალი`}
          </span>
          <span>·</span>
          <span>{currentAlert.amountGel} ₾</span>
        </div>

        <h1 className="m-0 font-black text-[#2b1b14] text-[28px] leading-tight">
          {currentAlert.supporterName} გამოგიგზავნა მხარდაჭერა!
        </h1>

        {currentAlert.message && (
          <p className="m-0 font-bold text-[#7a675b] text-[19px] leading-snug bg-[#fff6e9] border border-[#e6d3b8] rounded-[16px] px-[18px] py-[12px] w-full">
            „{currentAlert.message}“
          </p>
        )}
      </div>
    </div>
  );
}
