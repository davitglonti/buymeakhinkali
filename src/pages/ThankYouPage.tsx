import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button, LinkButton } from '../components/Button';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish } from '../data/supraCatalog';
import { useApp } from '../context/AppContext';
import { downloadStoryCardPng } from '../utils/storyCard';

export function ThankYouPage() {
  const { lastSupport } = useApp();
  const [shared, setShared] = useState(false);
  const [downloadingStory, setDownloadingStory] = useState(false);

  if (!lastSupport) {
    return (
      <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[32px] items-center justify-center px-[20px] py-[40px]">
        <Logo size="lg" />
        <div className="w-full max-w-[520px] bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] sm:p-[40px] flex flex-col gap-[16px] items-center text-center">
          <img
            src="/assets/khinkali-card-120.svg"
            alt="ხინკალი"
            className="size-[110px] block shrink-0"
          />
          <h1 className="m-0 font-black text-[#2b1b14] text-[26px] sm:text-[30px] leading-normal">
            მადლობა მხარდაჭერისთვის!
          </h1>
          <p className="m-0 text-[#7a675b] text-[16px] leading-[25px]">
            ბოლო გადახდის დეტალები ამ სესიაში არ მოიძებნა. შეგიძლია აირჩიო საყვარელი ავტორი და გაუგზავნო ხინკალი.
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

  const orderedSupra = findSupraDish(lastSupport.tierLabel);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${lastSupport.creatorSlug}`);
    } catch {
      // Fallback silently
    }
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  const handleDownloadStory = async () => {
    setDownloadingStory(true);
    try {
      await downloadStoryCardPng({
        supporterName: lastSupport.name,
        creatorName: lastSupport.creatorName,
        creatorSlug: lastSupport.creatorSlug,
        khinkaliCount: lastSupport.count,
        totalGel: lastSupport.total,
        tierLabel: lastSupport.tierLabel,
      });
    } finally {
      setDownloadingStory(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[32px] items-center justify-center px-[20px] py-[40px]">
      <Logo size="lg" />

      <div className="w-full max-w-[560px] bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] sm:p-[40px] flex flex-col gap-[18px] items-center">
        {orderedSupra ? (
          <div className="bg-[#fbe9cf] rounded-[24px] size-[148px] flex items-center justify-center shrink-0">
            <SupraIllustration id={orderedSupra.id} size={132} />
          </div>
        ) : (
          <img
            src="/assets/khinkali-card-120.svg"
            alt="ხინკალი"
            className="size-[120px] block shrink-0"
          />
        )}

        <h1 className="m-0 font-black text-[#2b1b14] text-[28px] sm:text-[32px] leading-normal text-center w-full">
          მადლობა, {lastSupport.name}!
        </h1>

        <p className="m-0 font-normal text-[#7a675b] text-[17px] leading-[26px] text-center w-full">
          შენი {lastSupport.tierLabel ? lastSupport.tierLabel : `${lastSupport.count} ხინკალი`}{' '}
          {lastSupport.creatorName}ს წარმატებით გაეგზავნა.
        </p>

        <div className="bg-[#fbe9cf] rounded-[18px] px-[20px] py-[14px] flex items-center justify-between w-full font-bold text-[16px]">
          <span className="text-[#2b1b14]">
            {lastSupport.tierLabel || `${lastSupport.count} ხინკალი`}
          </span>
          <span className="text-[#c8312b]">{lastSupport.total} ₾</span>
        </div>

        {/* Personal Gift Page link when a Sadghegrdzelo greeting was ordered */}
        {lastSupport.giftPath && (
          <div className="w-full bg-[#fff6e9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
            <div className="flex items-center gap-[8px] font-black text-[#c8312b] text-[15px]">
              <span>🥂</span>
              <span>სასაჩუქრე გვერდი შეიქმნა!</span>
            </div>
            <p className="m-0 text-[#2b1b14] text-[14px] leading-[22px]">
              როგორც კი {lastSupport.creatorShortName} ატვირთავს ვიდეო-სადღეგრძელოს
              {lastSupport.greetingRecipient ? ` (${lastSupport.greetingRecipient})` : ''}
              {lastSupport.greetingTurnaroundDays
                ? ` — მაქსიმუმ ${lastSupport.greetingTurnaroundDays} დღეში`
                : ''}
              , ის ამ სასაჩუქრე ბმულზე გამოჩნდება:
            </p>
            <div className="flex flex-wrap items-center gap-[8px]">
              <Link
                to={lastSupport.giftPath}
                className="inline-flex items-center justify-center rounded-[999px] bg-[#c8312b] text-white font-bold text-[14px] px-[18px] py-[10px] no-underline hover:opacity-90"
              >
                სასაჩუქრე გვერდის გახსნა ↗
              </Link>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${window.location.origin}${lastSupport.giftPath}`
                    );
                  } catch {
                    // ignore
                  }
                  setShared(true);
                  setTimeout(() => setShared(false), 2000);
                }}
                className="rounded-[999px] bg-white border border-[#d9c3a5] text-[#2b1b14] font-bold text-[13px] px-[14px] py-[10px]"
              >
                {shared ? 'ბმული დაკოპირდა ✓' : 'ბმულის კოპირება'}
              </button>
            </div>
          </div>
        )}

        {/* Unlocked Digital Reward */}
        {lastSupport.unlockedReward && (
          <div className="w-full bg-[#e3f2e7] border border-[#3f7d4e]/30 rounded-[18px] p-[18px] flex flex-col gap-[10px]">
            <div className="flex items-center gap-[8px] font-black text-[#3f7d4e] text-[15px]">
              <span>🎁</span>
              <span>შენ გაგეხსნა ავტორის ბონუსი!</span>
            </div>
            <p className="m-0 font-bold text-[#2b1b14] text-[15px]">
              {lastSupport.unlockedReward.title}
            </p>
            <a
              href={lastSupport.unlockedReward.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-[999px] bg-[#3f7d4e] text-white font-bold text-[14px] px-[20px] py-[10px] no-underline hover:opacity-90 self-start"
            >
              ბონუსის გახსნა ↗
            </a>
          </div>
        )}

        <Button fullWidth onClick={handleDownloadStory} disabled={downloadingStory}>
          {downloadingStory ? 'მზადდება...' : 'გადმოწერე Story-სთვის (Instagram)'}
        </Button>

        <LinkButton to={`/${lastSupport.creatorSlug}`} variant="secondary" fullWidth>
          დაუბრუნდი {lastSupport.creatorShortName}ს გვერდს
        </LinkButton>

        <button
          type="button"
          onClick={handleShare}
          className="text-[14px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0"
        >
          {shared ? 'ბმული დაკოპირდა ✓' : 'ბმულის კოპირება'}
        </button>
      </div>
    </div>
  );
}
