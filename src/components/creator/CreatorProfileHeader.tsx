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
  if (variant === 'mobile') {
    return (
      <div className="flex lg:hidden flex-col items-center gap-[8px] w-full pt-[4px]">
        {creator.avatarUrl ? (
          <img
            src={creator.avatarUrl}
            alt={creator.name}
            className="size-[88px] rounded-full object-cover shrink-0"
          />
        ) : (
          <div className="size-[88px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
            <span className="font-bold text-white text-[36.96px] leading-none">
              {creator.initial}
            </span>
          </div>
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
            className="size-[112px] rounded-full object-cover shrink-0"
          />
        ) : (
          <div className="size-[112px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
            <span className="font-bold text-white text-[47.04px] leading-none">
              {creator.initial}
            </span>
          </div>
        )}
        <div className="flex flex-col gap-[6px] min-w-0">
          <h1 className="m-0 font-extrabold text-[#2b1b14] text-[36px] leading-tight">
            <span className="inline-flex flex-wrap items-center gap-1.5 max-w-full">
              <span className="break-words">{creator.name}</span>
              {creator.verified && <VerifiedBadge size="lg" />}
            </span>
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[18px] leading-normal">
            {creator.tagline}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onShare}
        className="rounded-[999px] border border-[#d9c3a5] bg-white px-[18px] py-[10px] text-[14px] font-bold text-[#2b1b14] hover:bg-[#fffdf9] shrink-0"
      >
        {copiedLink ? 'ბმული დაკოპირდა' : 'გააზიარე'}
      </button>
    </div>
  );
}
