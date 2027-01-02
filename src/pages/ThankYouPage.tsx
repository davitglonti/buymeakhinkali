import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button, LinkButton } from '../components/Button';
import { GiftCard } from '../components/GiftCard';
import { SkeletonBlock } from '../components/Skeleton';
import { matchBrandEmojiForLabel } from '../utils/brandEmojis';
import { toDativeName } from '../utils/georgianGrammar';
import { isTamadaVip } from '../data/supraCatalog';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { downloadStoryCardPng } from '../utils/storyCard';

function CheckIcon({ className = 'size-[14px]' }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0`}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.5l3 3 6-6.5" />
    </svg>
  );
}

function ExternalArrowIcon({ className = 'size-[13px]' }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0`}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 11L11 5M6.5 5H11v4.5" />
    </svg>
  );
}

interface DisplaySupport {
  receiptCode?: string;
  name: string;
  count: number;
  total: number;
  tierLabel?: string;
  message?: string;
  creatorName: string;
  creatorShortName: string;
  creatorSlug: string;
  date?: string;
  unlockedReward?: { title: string; url: string } | null;
  giftPath?: string;
  greetingRecipient?: string;
  greetingTurnaroundDays?: number;
}

export function ThankYouPage() {
  const { code } = useParams<{ code?: string }>();
  const { lastSupport } = useApp();
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied' | 'error'>('idle');
  const [giftShared, setGiftShared] = useState(false);
  const [downloadingStory, setDownloadingStory] = useState(false);
  const [remoteReceipt, setRemoteReceipt] = useState<DisplaySupport | null>(null);
  const [loading, setLoading] = useState(Boolean(code));
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!code) {
      setRemoteReceipt(null);
      setLoading(false);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    api
      .getReceipt(code)
      .then(({ receipt }) => {
        if (cancelled) return;
        setRemoteReceipt({
          receiptCode: receipt.receiptCode,
          name: receipt.supporterName,
          count: receipt.khinkaliCount,
          total: receipt.amountGel,
          tierLabel: receipt.tierLabel || undefined,
          message: receipt.message || undefined,
          creatorName: receipt.creatorName,
          creatorShortName: receipt.creatorShortName,
          creatorSlug: receipt.creatorSlug,
          date: receipt.date,
          unlockedReward: receipt.unlockedReward,
        });
        document.title = `${receipt.creatorName} — მადლობის ბარათი · BuyMeAKhinkali`;
      })
      .catch(() => {
        if (cancelled) return;
        setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [code]);

  const support: DisplaySupport | null = code
    ? remoteReceipt
    : lastSupport
      ? {
          name: lastSupport.name,
          count: lastSupport.count,
          total: lastSupport.total,
          tierLabel: lastSupport.tierLabel,
          message: lastSupport.message,
          creatorName: lastSupport.creatorName,
          creatorShortName: lastSupport.creatorShortName,
          creatorSlug: lastSupport.creatorSlug,
          unlockedReward: lastSupport.unlockedReward,
          giftPath: lastSupport.giftPath,
          greetingRecipient: lastSupport.greetingRecipient,
          greetingTurnaroundDays: lastSupport.greetingTurnaroundDays,
        }
      : null;

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[20px] sm:gap-[24px] items-center justify-center px-[16px] sm:px-[24px] py-[24px] sm:py-[36px]">
        <Link to="/" className="no-underline" aria-label="მთავარ გვერდზე დაბრუნება">
          <Logo size="lg" />
        </Link>
        <div className="w-full max-w-[780px] flex flex-col gap-[16px]">
          <SkeletonBlock className="h-[240px] rounded-[24px]" />
          <SkeletonBlock className="h-[180px] max-w-[560px] w-full mx-auto rounded-[24px]" />
        </div>
      </div>
    );
  }

  if (notFound || !support) {
    return (
      <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[24px] sm:gap-[32px] items-center justify-center px-[20px] py-[32px] sm:py-[40px]">
        <Link to="/" className="no-underline" aria-label="მთავარ გვერდზე დაბრუნება">
          <Logo size="lg" />
        </Link>
        <div className="w-full max-w-[520px] bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[40px] flex flex-col gap-[16px] items-center text-center">
          <img
            src="/assets/khinkali-card-120.svg"
            alt="ხინკალი"
            className="size-[110px] block shrink-0"
          />
          <h1 className="m-0 font-black text-[#2b1b14] text-[24px] sm:text-[30px] leading-normal">
            {notFound ? 'ბარათი ვერ მოიძებნა' : 'მადლობა მხარდაჭერისთვის!'}
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px] sm:text-[16px] leading-[24px]">
            {notFound
              ? 'ეს სასაჩუქრე ბარათის ბმული არასწორია ან გადახდა ჯერ არ დადასტურებულა.'
              : 'ბოლო გადახდის დეტალები ამ სესიაში არ მოიძებნა. შეგიძლია აირჩიო საყვარელი ავტორი და გაუგზავნო ხინკალი.'}
          </p>
          <LinkButton to="/authors" fullWidth>
            ავტორების ნახვა
          </LinkButton>
          <LinkButton to="/" variant="secondary" fullWidth>
            მთავარზე დაბრუნება
          </LinkButton>
        </div>
      </div>
    );
  }

  const shareUrl = support.receiptCode
    ? `${window.location.origin}/thank-you/${support.receiptCode}`
    : `${window.location.origin}/${support.creatorSlug}`;

  const creatorNameDative = toDativeName(support.creatorName);
  const creatorShortDative = toDativeName(support.creatorShortName || support.creatorName);
  const giftTitle = support.tierLabel
    ? `ვუყიდე ${support.tierLabel}!`
    : 'ვუყიდე ხინკალი!';
  const giftBadge = `${support.tierLabel || `${support.count} ხინკალი`} · ${support.total} ₾`;
  const isVipGift = isTamadaVip(support.tierLabel, support.total);

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback('copied');
      setTimeout(() => setShareFeedback('idle'), 2200);
    } catch {
      setShareFeedback('error');
      setTimeout(() => setShareFeedback('idle'), 2500);
    }
  };

  const handleShare = async () => {
    if (canNativeShare) {
      try {
        await navigator.share({
          title: `${support.creatorName} — BuyMeAKhinkali`,
          text: `${support.name}: ${giftBadge}`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    await handleCopyLink();
  };

  const handleDownloadStory = async () => {
    setDownloadingStory(true);
    try {
      await downloadStoryCardPng({
        supporterName: support.name,
        creatorName: support.creatorName,
        creatorSlug: support.creatorSlug,
        khinkaliCount: support.count,
        totalGel: support.total,
        tierLabel: support.tierLabel,
      });
    } finally {
      setDownloadingStory(false);
    }
  };

  const matchedSticker = matchBrandEmojiForLabel(support.tierLabel);
  const giftStickerId =
    matchedSticker && matchedSticker.id !== 'khinkali' ? matchedSticker.id : undefined;

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[16px] sm:gap-[24px] items-center justify-center px-[16px] sm:px-[24px] py-[20px] sm:py-[36px]">
      <Link to="/" className="no-underline" aria-label="მთავარ გვერდზე დაბრუნება">
        <Logo size="lg" />
      </Link>

      <div className="w-full max-w-[780px] flex flex-col gap-[14px] sm:gap-[16px]">
        <GiftCard
          title={giftTitle}
          badgeText={giftBadge}
          message={support.message}
          supporterName={support.name}
          creatorSlug={support.creatorSlug}
          stickerId={giftStickerId}
          isVip={isVipGift}
          receiptCode={support.receiptCode}
        />

        <div className="w-full max-w-[560px] mx-auto bg-white border border-[#e6d3b8] rounded-[24px] p-[18px] sm:p-[28px] flex flex-col gap-[12px] sm:gap-[14px] items-center">
          <div className="flex flex-col gap-[3px] items-center text-center">
            <p className="m-0 font-bold text-[#2b1b14] text-[15px] sm:text-[16px] leading-snug">
              მადლობა, {support.name}! {creatorNameDative} წარმატებით გაეგზავნა.
            </p>
            {support.date && (
              <span className="text-[12px] font-bold text-[#6b5a4e] tabular-nums">
                {support.date}
              </span>
            )}
          </div>

          {/* Personal Gift Page link when a Sadghegrdzelo greeting was ordered */}
          {support.giftPath && (
            <div className="w-full bg-[#fff6e9] border border-[#e6d3b8] rounded-[18px] p-[16px] flex flex-col gap-[10px]">
              <div className="flex items-center gap-[8px] font-black text-[#c8312b] text-[15px]">
                <span>🥂</span>
                <span>სასაჩუქრე გვერდი შეიქმნა!</span>
              </div>
              <p className="m-0 text-[#2b1b14] text-[14px] leading-[22px]">
                როგორც კი {support.creatorShortName} ატვირთავს ვიდეო-სადღეგრძელოს
                {support.greetingRecipient ? ` (${support.greetingRecipient})` : ''}
                {support.greetingTurnaroundDays
                  ? ` — მაქსიმუმ ${support.greetingTurnaroundDays} დღეში`
                  : ''}
                , ის ამ სასაჩუქრე ბმულზე გამოჩნდება:
              </p>
              <div className="flex flex-wrap items-center gap-[8px]">
                <Link
                  to={support.giftPath}
                  className="inline-flex items-center justify-center gap-[6px] rounded-[999px] bg-[#c8312b] text-white font-bold text-[14px] px-[18px] py-[10px] no-underline hover:opacity-90"
                >
                  <span>სასაჩუქრე გვერდის გახსნა</span>
                  <ExternalArrowIcon />
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        `${window.location.origin}${support.giftPath}`
                      );
                      setGiftShared(true);
                      setTimeout(() => setGiftShared(false), 2000);
                    } catch {
                      // ignore clipboard failures silently on restricted browsers
                    }
                  }}
                  className="inline-flex items-center gap-[5px] rounded-[999px] bg-white border border-[#d9c3a5] text-[#2b1b14] font-bold text-[13px] px-[14px] py-[10px] cursor-pointer"
                >
                  {giftShared ? (
                    <>
                      <span>ბმული დაკოპირდა</span>
                      <CheckIcon />
                    </>
                  ) : (
                    <span>ბმულის კოპირება</span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Unlocked Digital Reward */}
          {support.unlockedReward && (
            <div className="w-full bg-[#e3f2e7] border border-[#3f7d4e]/30 rounded-[18px] p-[16px] flex flex-col gap-[10px]">
              <div className="flex items-center gap-[8px] font-black text-[#3f7d4e] text-[15px]">
                <span>🎁</span>
                <span>შენ გაგეხსნა ავტორის ბონუსი!</span>
              </div>
              <p className="m-0 font-bold text-[#2b1b14] text-[15px]">
                {support.unlockedReward.title}
              </p>
              <a
                href={support.unlockedReward.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-[6px] rounded-[999px] bg-[#3f7d4e] text-white font-bold text-[14px] px-[20px] py-[10px] no-underline hover:opacity-90 self-start"
              >
                <span>ბონუსის გახსნა</span>
                <ExternalArrowIcon />
              </a>
            </div>
          )}

          <Button fullWidth onClick={handleDownloadStory} disabled={downloadingStory}>
            {downloadingStory ? 'მზადდება...' : 'გადმოწერე Story-სთვის (Instagram)'}
          </Button>

          <LinkButton to={`/${support.creatorSlug}`} variant="secondary" fullWidth>
            დაუბრუნდი {creatorShortDative} გვერდს
          </LinkButton>

          <div className="flex flex-wrap items-center justify-center gap-x-[16px] gap-y-[6px] pt-[2px]">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-[6px] text-[14px] font-bold text-[#6b5a4e] hover:text-[#2b1b14] bg-transparent border-0 cursor-pointer"
            >
              {shareFeedback === 'copied' ? (
                <>
                  <span className="text-[#2b5b36]">ბარათის ბმული დაკოპირდა</span>
                  <CheckIcon className="size-[14px] text-[#2b5b36]" />
                </>
              ) : shareFeedback === 'error' ? (
                <span className="text-[#c8312b]">კოპირება ვერ მოხერხდა</span>
              ) : (
                <span>
                  {canNativeShare
                    ? 'გააზიარე ბარათი'
                    : support.receiptCode
                      ? 'ბარათის ბმულის კოპირება'
                      : 'ბმულის კოპირება'}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
