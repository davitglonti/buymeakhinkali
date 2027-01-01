import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SupraIllustration } from '../components/SupraIllustration';
import { GifBadge } from '../components/GifBadge';
import { renderMessageWithEmojis } from '../utils/brandEmojis';
import { findSupraDish, isTamadaVip } from '../data/supraCatalog';
import { CLUB_TIER_META, getClubTierLevel, type ClubTierLevel } from '../utils/clubTier';
import {
  ALERT_GAP_MS,
  computeAlertDurationMs,
  getAlertQueuePriority,
  insertAlertByPriority,
} from '../utils/alertTiming';
import type { AlertTier, AlertTierSound, AlertTierStyle } from '../lib/api';

interface LiveAlert {
  id: string;
  supporterName: string;
  khinkaliCount: number;
  amountGel: number;
  message: string;
  tierLabel?: string;
  gifUrl?: string;
  alertTier?: AlertTier | null;
  ttsEnabled: boolean;
  isVip?: boolean;
  clubTier?: ClubTierLevel | null;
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

const TIER_THEME_CLASSES: Record<
  AlertTierStyle,
  {
    card: string;
    topBadge: string;
    pill: string;
    heading: string;
    msg: string;
    iconBox: string;
  }
> = {
  classic: {
    card: 'max-w-[540px] bg-white/95 border-2 border-[#c8312b] shadow-[0_20px_50px_rgba(43,27,20,0.28)]',
    topBadge: 'bg-[#fbe9cf] text-[#c8312b]',
    pill: 'bg-[#c8312b] text-white',
    heading: 'text-[#2b1b14]',
    msg: 'text-[#7a675b] bg-[#fff6e9] border border-[#e6d3b8]',
    iconBox: 'bg-[#fbe9cf]',
  },
  emerald: {
    card: 'max-w-[560px] bg-gradient-to-b from-[#f3fbf5] to-[#e1f5e6] border-2 border-[#3f7d4e] shadow-[0_20px_50px_rgba(63,125,78,0.32)]',
    topBadge: 'bg-[#3f7d4e] text-white',
    pill: 'bg-[#2f6e3f] text-white',
    heading: 'text-[#1c3b24]',
    msg: 'text-[#2d5236] bg-white/90 border border-[#3f7d4e]/30',
    iconBox: 'bg-white/90',
  },
  ember: {
    card: 'max-w-[560px] bg-gradient-to-b from-[#fff5ef] to-[#ffe1cf] border-2 border-[#e65c2f] shadow-[0_20px_50px_rgba(230,92,47,0.34)]',
    topBadge: 'bg-[#e65c2f] text-white',
    pill: 'bg-gradient-to-r from-[#c8312b] to-[#e65c2f] text-white',
    heading: 'text-[#3b180d]',
    msg: 'text-[#5c2c1b] bg-white/90 border border-[#e65c2f]/30',
    iconBox: 'bg-white/90',
  },
  purple: {
    card: 'max-w-[580px] bg-gradient-to-b from-[#f7f2ff] to-[#ebe0ff] border-2 border-[#7c3aed] shadow-[0_20px_55px_rgba(124,58,237,0.35)]',
    topBadge: 'bg-[#7c3aed] text-white',
    pill: 'bg-gradient-to-r from-[#6d28d9] to-[#a855f7] text-white',
    heading: 'text-[#2e1065]',
    msg: 'text-[#4c1d95] bg-white/90 border border-[#7c3aed]/30',
    iconBox: 'bg-white/90',
  },
  dark: {
    card: 'max-w-[560px] bg-[#1b1614]/95 border-2 border-[#f2a93b] shadow-[0_22px_55px_rgba(0,0,0,0.55)]',
    topBadge: 'bg-[#f2a93b] text-[#2b1b14]',
    pill: 'bg-gradient-to-r from-[#c8312b] to-[#f2a93b] text-white',
    heading: 'text-[#fff6e9]',
    msg: 'text-[#e8d9c8] bg-white/10 border border-white/15',
    iconBox: 'bg-white/10',
  },
  gold: {
    card: 'max-w-[620px] bg-gradient-to-b from-[#fffaf0] via-[#fff2d6] to-[#fde4b0] border-[3px] border-[#d49617] shadow-[0_24px_65px_rgba(212,150,23,0.45)]',
    topBadge: 'bg-[#2b1b14] text-[#ffd166]',
    pill: 'bg-gradient-to-r from-[#b87d0e] via-[#d49617] to-[#b87d0e] text-white shadow',
    heading: 'text-[#2b1b14]',
    msg: 'text-[#4e3415] bg-white/85 border border-[#d49617]/50',
    iconBox: 'bg-white/85 ring-2 ring-[#d49617]/60',
  },
};

function playChime(sound: AlertTierSound = 'chime', isVip = false) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const effective: AlertTierSound = isVip ? 'epic' : sound;
    const notes =
      effective === 'epic'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : effective === 'fanfare'
          ? [440, 554.37, 659.25, 880]
          : effective === 'soft'
            ? [523.25, 659.25]
            : [523.25, 659.25, 783.99];
    const step = effective === 'epic' ? 0.11 : 0.09;
    const dur = effective === 'epic' ? 0.65 : effective === 'fanfare' ? 0.5 : 0.35;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = effective === 'soft' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * step);
      gain.gain.setValueAtTime(0.001, now + i * step);
      gain.gain.exponentialRampToValueAtTime(
        effective === 'epic' ? 0.2 : effective === 'soft' ? 0.09 : 0.14,
        now + i * step + 0.025
      );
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

function speakAlert(alert: LiveAlert, isVip: boolean, onDone?: () => void): boolean {
  if (!alert.ttsEnabled) return false;
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    window.speechSynthesis.cancel();
    const itemText = alert.tierLabel?.trim()
      ? alert.tierLabel.trim()
      : `${alert.khinkaliCount} ხინკალი`;
    const prefix = isVip
      ? `ყურადღება! სტრიმის თამადა! ${alert.supporterName} გიგზავნის ${itemText}, ${alert.amountGel} ლარი.`
      : `${alert.supporterName} გამოგიგზავნა ${itemText}.`;
    const spokenMessage = (alert.message || '').replace(/:[a-z0-9_]+:/g, '').trim();
    const text = `${prefix} ${spokenMessage}`.trim();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ka-GE';
    utter.rate = isVip ? 0.94 : 0.98;
    if (onDone) {
      utter.onend = () => onDone();
      utter.onerror = () => onDone();
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function OverlayAlertPage() {
  const { slug = '' } = useParams<{ slug: string }>();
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
          gifUrl: 'preset:party',
          ttsEnabled: false,
        }
      : null
  );
  const queueRef = useRef<LiveAlert[]>([]);
  const showingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'transparent';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  useEffect(() => {
    const clearTimers = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (nextTimerRef.current !== null) {
        window.clearTimeout(nextTimerRef.current);
        nextTimerRef.current = null;
      }
    };

    const processQueue = () => {
      if (showingRef.current || queueRef.current.length === 0) return;
      const next = queueRef.current.shift()!;
      const vip = Boolean(
        next.isVip || next.clubTier === 'gold' || isTamadaVip(next.tierLabel, next.amountGel)
      );
      const durationMs = computeAlertDurationMs({
        message: next.message,
        tierDurationSec: next.alertTier?.durationSec,
        isVip: vip,
        clubTier: next.clubTier,
      });

      showingRef.current = true;
      setCurrentAlert({ ...next, isVip: vip });
      playChime(next.alertTier?.sound || 'chime', vip);

      clearTimers();
      let dismissed = false;
      let timerDone = false;
      let ttsDone = true;

      const dismiss = () => {
        if (dismissed) return;
        dismissed = true;
        clearTimers();
        setCurrentAlert(null);
        nextTimerRef.current = window.setTimeout(() => {
          showingRef.current = false;
          processQueue();
        }, ALERT_GAP_MS);
      };

      const maybeFinish = () => {
        if (timerDone && ttsDone) {
          dismiss();
        }
      };

      const startedTts = speakAlert(next, vip, () => {
        window.setTimeout(() => {
          ttsDone = true;
          maybeFinish();
        }, 1200);
      });
      if (startedTts) {
        ttsDone = false;
        // Safety cap so a hung browser SpeechSynthesis can never freeze the queue
        nextTimerRef.current = window.setTimeout(dismiss, durationMs + 5000);
      }

      timerRef.current = window.setTimeout(() => {
        timerDone = true;
        maybeFinish();
      }, durationMs);
    };

    if (!slug) return;
    const url = `/api/overlay/${encodeURIComponent(slug)}/stream?key=${encodeURIComponent(key)}`;
    const es = new EventSource(url);

    es.addEventListener('donation', (e) => {
      try {
        const parsed = JSON.parse((e as MessageEvent).data) as LiveAlert;
        const vip = Boolean(
          parsed.isVip || parsed.clubTier === 'gold' || isTamadaVip(parsed.tierLabel, parsed.amountGel)
        );
        insertAlertByPriority(
          queueRef.current,
          { ...parsed, isVip: vip },
          (item) => getAlertQueuePriority({ isVip: item.isVip, clubTier: item.clubTier })
        );
        processQueue();
      } catch {
        // Ignore malformed event
      }
    });

    es.addEventListener('alert_skip', () => {
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore TTS cancel errors
      }
      clearTimers();
      setCurrentAlert(null);
      nextTimerRef.current = window.setTimeout(() => {
        showingRef.current = false;
        processQueue();
      }, 250);
    });

    return () => {
      clearTimers();
      es.close();
    };
  }, [slug, key]);

  if (!currentAlert) {
    return <div className="min-h-screen w-full bg-transparent" />;
  }

  const vip = Boolean(
    currentAlert.isVip || isTamadaVip(currentAlert.tierLabel, currentAlert.amountGel)
  );
  const styleKey: AlertTierStyle = vip ? 'gold' : currentAlert.alertTier?.style || 'classic';
  const theme = TIER_THEME_CLASSES[styleKey] || TIER_THEME_CLASSES.classic;
  const showConfetti = vip || styleKey === 'gold' || styleKey === 'purple';
  const supraDish = findSupraDish(currentAlert.tierLabel);

  return (
    <div className="min-h-screen w-full bg-transparent flex items-center justify-center p-[24px]">
      <div
        className={`relative overflow-hidden w-full rounded-[24px] p-[28px] flex flex-col items-center gap-[14px] text-center animate-[bounce_0.7s_ease-out_1] ${theme.card}`}
      >
        {showConfetti &&
          CONFETTI_PIECES.map((c, idx) => (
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

        {vip ? (
          <div
            className={`inline-flex items-center gap-[6px] rounded-[999px] px-[16px] py-[4px] text-[13px] font-black tracking-wide uppercase ${theme.topBadge}`}
          >
            👑 სტრიმის თამადა · VIP 15 წმ
          </div>
        ) : (
          currentAlert.alertTier?.label && (
            <div
              className={`inline-flex items-center gap-[6px] rounded-[999px] px-[14px] py-[3px] text-[12px] font-black tracking-wide ${theme.topBadge}`}
            >
              {currentAlert.alertTier.label}
            </div>
          )
        )}

        {(() => {
          const level =
            currentAlert.clubTier ||
            (currentAlert.tierLabel?.includes('/თვე')
              ? getClubTierLevel({
                  tierLabel: currentAlert.tierLabel,
                  monthlyGel: currentAlert.amountGel,
                  isClubMember: true,
                })
              : null);
          if (!level) return null;
          const meta = CLUB_TIER_META[level];
          return (
            <div
              className={`inline-flex items-center gap-[6px] rounded-[999px] px-[12px] py-[3px] text-[12px] font-black ${meta.badgeClass}`}
            >
              {meta.badge}
            </div>
          );
        })()}

        <div className="flex items-center justify-center gap-[14px] flex-wrap">
          <div
            className={`rounded-[24px] flex items-center justify-center shadow-inner ${
              vip ? 'size-[116px]' : 'size-[100px]'
            } ${theme.iconBox}`}
          >
            {supraDish ? (
              <SupraIllustration id={supraDish.id} size={vip ? 100 : 86} />
            ) : (
              <img
                src="/assets/khinkali-hero-150.svg"
                alt="ხინკალი"
                className="size-[70px] block"
              />
            )}
          </div>

          {currentAlert.gifUrl && <GifBadge gifUrl={currentAlert.gifUrl} size="lg" />}
        </div>

        <div
          className={`inline-flex items-center gap-[8px] rounded-[999px] px-[18px] py-[6px] text-[16px] font-black ${theme.pill}`}
        >
          <span>
            {currentAlert.tierLabel
              ? `${currentAlert.tierLabel}`
              : `${currentAlert.khinkaliCount} ხინკალი`}
          </span>
          <span>·</span>
          <span>{currentAlert.amountGel} ₾</span>
        </div>

        <h1 className={`m-0 font-black leading-tight text-[28px] ${theme.heading}`}>
          {vip
            ? `${currentAlert.supporterName} გახდა სტრიმის თამადა!`
            : `${currentAlert.supporterName} გამოგიგზავნა მხარდაჭერა!`}
        </h1>

        {currentAlert.message && (
          <p className={`m-0 font-bold leading-snug rounded-[18px] px-[18px] py-[12px] w-full text-[19px] ${theme.msg}`}>
            „{renderMessageWithEmojis(currentAlert.message, 26)}“
          </p>
        )}
      </div>
    </div>
  );
}
