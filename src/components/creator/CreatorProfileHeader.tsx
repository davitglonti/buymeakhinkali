import { LiveBadge } from '../LiveBadge';
import { VerifiedBadge } from '../VerifiedBadge';
import type { ApiCreator } from '../../lib/api';

interface CreatorProfileHeaderProps {
  creator: ApiCreator;
  copiedLink: boolean;
  onShare: () => void;
  variant: 'mobile' | 'desktop';
}

export function CreatorProfileHeader({
  creator,
  copiedLink,
  onShare,
  variant,
}: CreatorProfileHeaderProps) {
  const isLive = Boolean(creator.isLive && creator.liveUrl);

  if (variant === 'mobile') {
    return (
      <div className="flex lg:hidden flex-col items-center gap-[8px] w-full pt-[4px]">
        <div className="relative">
          {creator.avatarUrl ? (
            <img
              src={creator.avatarUrl}
              alt={creator.name}
              className={`size-[88px] rounded-full object-cover shrink-0 ${
                isLive ? 'ring-3 ring-[#c8312b] ring-offset-2 ring-offset-[#fff6e9]' : ''
              }`}
            />
          ) : (
            <div
              className={`size-[88px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0 ${
                isLive ? 'ring-3 ring-[#c8312b] ring-offset-2 ring-offset-[#fff6e9]' : ''
              }`}
            >
              <span className="font-bold text-white text-[36.96px] leading-none">
                {creator.initial}
              </span>
            </div>
          )}
        </div>
        {isLive && (
          <a
            href={creator.liveUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-[8px] no-underline mt-[2px]"
          >
            <LiveBadge platform={creator.livePlatform} viewerCount={creator.liveViewerCount} />
            <span className="text-[13px] font-bold text-[#c8312b] underline">უყურე ლაივს ↗</span>
          </a>
        )}
        <h1 className="m-0 font-extrabold text-[#2b1b14] text-[26px] leading-tight text-center max-w-full px-[8px]">
          <span className="inline-flex flex-wrap items-center justify-center gap-1.5 max-w-full">
            <span className="break-words">{creator.name}</span>
            {creator.verified && <VerifiedBadge size="md" />}
          </span>
        </h1>
        <p className="m-0 font-normal text-[#7a675b] text-[15px] leading-normal text-center">
          {creator.tagline}
        </p>
        {isLive && creator.liveTitle && (
          <p className="m-0 text-[13px] font-semibold text-[#6b5a4e] text-center max-w-[340px] line-clamp-1">
            {creator.liveTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="hidden lg:flex items-center justify-between gap-[20px]">
      <div className="flex items-center gap-[24px] min-w-0">
        {creator.avatarUrl ? (
          <img
            src={creator.avatarUrl}
            alt={creator.name}
            className={`size-[112px] rounded-full object-cover shrink-0 ${
              isLive ? 'ring-4 ring-[#c8312b] ring-offset-2 ring-offset-[#fff6e9]' : ''
            }`}
          />
        ) : (
          <div
            className={`size-[112px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0 ${
              isLive ? 'ring-4 ring-[#c8312b] ring-offset-2 ring-offset-[#fff6e9]' : ''
            }`}
          >
            <span className="font-bold text-white text-[47.04px] leading-none">
              {creator.initial}
            </span>
          </div>
        )}
        <div className="flex flex-col gap-[6px] min-w-0">
          <div className="flex flex-wrap items-center gap-[10px]">
            <h1 className="m-0 font-extrabold text-[#2b1b14] text-[36px] leading-tight">
              <span className="inline-flex flex-wrap items-center gap-1.5 max-w-full">
                <span className="break-words">{creator.name}</span>
                {creator.verified && <VerifiedBadge size="lg" />}
              </span>
            </h1>
            {isLive && (
              <LiveBadge platform={creator.livePlatform} viewerCount={creator.liveViewerCount} />
            )}
          </div>
          <p className="m-0 font-normal text-[#7a675b] text-[18px] leading-normal">
            {creator.tagline}
          </p>
          {isLive && creator.liveTitle && (
            <p className="m-0 text-[14px] font-semibold text-[#6b5a4e] truncate">
              ახლა ლაივში: {creator.liveTitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-[10px] shrink-0">
        {isLive && (
          <a
            href={creator.liveUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="rounded-[999px] bg-[#c8312b] text-white px-[18px] py-[10px] text-[14px] font-bold hover:bg-[#b02823] no-underline transition-colors whitespace-nowrap"
          >
            უყურე ლაივს ↗
          </a>
        )}
        <button
          type="button"
          onClick={onShare}
          className="rounded-[999px] border border-[#d9c3a5] bg-white px-[18px] py-[10px] text-[14px] font-bold text-[#2b1b14] hover:bg-[#fffdf9] shrink-0"
        >
          {copiedLink ? 'ბმული დაკოპირდა' : 'გააზიარე'}
        </button>
      </div>
    </div>
  );
}
