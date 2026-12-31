import { findGifPreset, isExternalGifUrl } from '../data/gifLibrary';

interface GifBadgeProps {
  gifUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function GifBadge({ gifUrl, size = 'md' }: GifBadgeProps) {
  if (!gifUrl) return null;
  const preset = findGifPreset(gifUrl);

  const dims =
    size === 'sm'
      ? 'h-[40px] px-[10px] text-[22px] rounded-[12px]'
      : size === 'lg'
        ? 'h-[110px] px-[20px] text-[56px] rounded-[18px]'
        : 'h-[68px] px-[16px] text-[36px] rounded-[18px]';

  if (preset) {
    return (
      <div
        className={`inline-flex flex-col items-center justify-center bg-gradient-to-br ${preset.bgClass} border border-black/10 shadow-sm ${dims}`}
      >
        <span className={`${preset.animClass} leading-none`}>{preset.emoji}</span>
        {size !== 'sm' && (
          <span className="mt-[4px] text-[11px] font-black text-[#2b1b14]/80 leading-none">
            {preset.label}
          </span>
        )}
      </div>
    );
  }

  if (isExternalGifUrl(gifUrl)) {
    const imgSize =
      size === 'sm'
        ? 'max-h-[40px] max-w-[64px] rounded-[8px]'
        : size === 'lg'
          ? 'max-h-[150px] max-w-[260px] rounded-[18px]'
          : 'max-h-[84px] max-w-[140px] rounded-[12px]';
    return (
      <img
        src={gifUrl}
        alt="GIF"
        loading="lazy"
        className={`object-cover border border-[#e6d3b8] shadow-sm ${imgSize}`}
      />
    );
  }

  return null;
}
