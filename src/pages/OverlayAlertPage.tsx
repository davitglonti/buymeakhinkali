import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish, isTamadaVip } from '../data/supraCatalog';

interface LiveAlert {
  id: string;
  supporterName: string;
  khinkaliCount: number;
  amountGel: number;
  message: string;
  tierLabel?: string;
  ttsEnabled: boolean;
  isVip?: boolean;
}

const CONFETTI_PIECES = [
  { left: '6%', top: '8%', bg: '#f2a93b', delay: '0s', size: '10px' },
  { left: '16%', top: '18%', bg: '#c8312b', delay: '0.2s', size: '9px' },
  { left: '28%', top: '6%', bg: '#ffd166', delay: '0.1s', size: '11px' },
  { left: '42%', top: '14%', bg: '#f2a93b', delay: '0.35s', size: '8px' },
  { left: '58%', top: '7%', bg: '#c8312b', delay: '0.15s', size: '10px' },
  { left: '72%', top: '16%', bg: '#ffd166', delay: '0.28s', size: '9px' },
  { left: '86%', top: '9%', bg: '#f2a93b', delay: '0.05s', size: '11px' },
  { left: '92%', top: '24%', bg: '#c8312b', delay: '0.4s', size: '8px' },
];

function playChime(isVip = false) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = isVip
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98] // Royal fanfare C5->G6
      : [523.25, 659.25, 783.99]; // Warm chime C5-E5-G5
    const step = isVip ? 0.11 : 0.09;
    const dur = isVip ? 0.65 : 0.35;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isVip ? 'triangle' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * step);
      gain.gain.setValueAtTime(0.001, now + i * step);
      gain.gain.exponentialRampToValueAtTime(isVip ? 0.2 : 0.14, now + i * step + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * step + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * step);
      osc.stop(now + i * step + dur + 0.05);
    });
  } catch {
    // Ignore autoplay restriction in headless contexts
  }
}

function speakAlert(alert: LiveAlert, isVip: boolean) {
  if (!alert.ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const itemText = alert.tierLabel?.trim()
      ? alert.tierLabel.trim()
      : `${alert.khinkaliCount} ხინკალი`;
    const prefix = isVip
      ? `ყურადღება! სტრიმის თამადა! ${alert.supporterName} გიგზავნის ${itemText}, ${alert.amountGel} ლარი.`
      : `${alert.supporterName} გამოგიგზავნა ${itemText}.`;
    const text = `${prefix} ${alert.message}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ka-GE';
    utter.rate = isVip ? 0.94 : 0.98;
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
      const vip = Boolean(next.isVip || isTamadaVip(next.tierLabel, next.amountGel));
      showingRef.current = true;
      setCurrentAlert({ ...next, isVip: vip });
      playChime(vip);
      speakAlert(next, vip);

      setTimeout(
        () => {
          setCurrentAlert(null);
          setTimeout(() => {
            showingRef.current = false;
            processQueue();
          }, 400);
        },
        vip ? 15000 : 6500
      );
    };

    const url = `/api/overlay/${encodeURIComponent(slug)}/stream?key=${encodeURIComponent(key)}`;
    const es = new EventSource(url);

    es.addEventListener('donation', (e) => {
      try {
        const parsed = JSON.parse((e as MessageEvent).data) as LiveAlert;
        const vip = Boolean(parsed.isVip || isTamadaVip(parsed.tierLabel, parsed.amountGel));
        if (vip) {
          // Priority Queue: VIP Tamada jumps straight to the front
          queueRef.current.unshift({ ...parsed, isVip: true });
        } else {
          queueRef.current.push(parsed);
        }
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

  const vip = Boolean(
    currentAlert.isVip || isTamadaVip(currentAlert.tierLabel, currentAlert.amountGel)
  );
  const supraDish = findSupraDish(currentAlert.tierLabel);

  return (
    <div className="min-h-screen w-full bg-transparent flex items-center justify-center p-[24px]">
      <div
        className={`relative overflow-hidden w-full rounded-[28px] p-[28px] flex flex-col items-center gap-[14px] text-center animate-[bounce_0.7s_ease-out_1] ${
          vip
            ? 'max-w-[620px] bg-gradient-to-b from-[#fffaf0] via-[#fff2d6] to-[#fde4b0] border-[3px] border-[#d49617] shadow-[0_24px_65px_rgba(212,150,23,0.45)]'
            : 'max-w-[540px] bg-white/95 border-2 border-[#c8312b] shadow-[0_20px_50px_rgba(43,27,20,0.28)]'
        }`}
      >
        {vip && (
          <>
            {CONFETTI_PIECES.map((c, idx) => (
              <span
                key={idx}
                className="pointer-events-none absolute rounded-full animate-ping"
                style={{
                  left: c.left,
                  top: c.top,
                  width: c.size,
                  height: c.size,
                  backgroundColor: c.bg,
                  animationDelay: c.delay,
                  animationDuration: '1.8s',
                  opacity: 0.75,
                }}
              />
            ))}
            <div className="inline-flex items-center gap-[6px] rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[16px] py-[4px] text-[13px] font-black tracking-wide uppercase">
              👑 სტრიმის თამადა · VIP 15 წმ
            </div>
          </>
        )}

        <div
          className={`rounded-[26px] flex items-center justify-center shadow-inner ${
            vip ? 'size-[122px] bg-white/85 ring-2 ring-[#d49617]/60' : 'size-[104px] bg-[#fbe9cf]'
          }`}
        >
          {supraDish ? (
            <SupraIllustration id={supraDish.id} size={vip ? 106 : 90} />
          ) : (
            <img
              src="/assets/khinkali-hero-150.svg"
              alt="ხინკალი"
              className="size-[72px] block"
            />
          )}
        </div>

        <div
          className={`inline-flex items-center gap-[8px] rounded-[999px] px-[18px] py-[6px] text-[16px] font-black ${
            vip
              ? 'bg-gradient-to-r from-[#b87d0e] via-[#d49617] to-[#b87d0e] text-white shadow'
              : 'bg-[#c8312b] text-white'
          }`}
        >
          <span>
            {currentAlert.tierLabel
              ? `${currentAlert.tierLabel}`
              : `${currentAlert.khinkaliCount} ხინკალი`}
          </span>
          <span>·</span>
          <span>{currentAlert.amountGel} ₾</span>
        </div>

        <h1
          className={`m-0 font-black leading-tight ${
            vip ? 'text-[#2b1b14] text-[30px]' : 'text-[#2b1b14] text-[28px]'
          }`}
        >
          {vip
            ? `${currentAlert.supporterName} გახდა სტრიმის თამადა!`
            : `${currentAlert.supporterName} გამოგიგზავნა მხარდაჭერა!`}
        </h1>

        {currentAlert.message && (
          <p
            className={`m-0 font-bold leading-snug rounded-[16px] px-[18px] py-[12px] w-full ${
              vip
                ? 'text-[#4e3415] text-[20px] bg-white/85 border border-[#d49617]/50'
                : 'text-[#7a675b] text-[19px] bg-[#fff6e9] border border-[#e6d3b8]'
            }`}
          >
            „{currentAlert.message}“
          </p>
        )}
      </div>
    </div>
  );
}
