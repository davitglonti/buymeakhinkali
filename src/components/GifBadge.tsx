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
      ? 'p-[4px] rounded-[12px]'
      : size === 'lg'
        ? 'p-[12px] rounded-[24px]'
        : 'p-[8px] rounded-[18px]';

  const imgDims =
    size === 'sm'
      ? 'size-[34px]'
      : size === 'lg'
        ? 'size-[116px]'
        : 'size-[54px]';

  if (preset) {
    const isDark = preset.id === 'pro_king_kantsi';
    return (
      <div
        className={`inline-flex flex-col items-center justify-center bg-gradient-to-br ${preset.bgClass} ${
          preset.proOnly
            ? 'border-2 border-[#d49617] shadow-[0_6px_20px_rgba(212,150,23,0.3)]'
            : 'border border-black/10 shadow-sm'
        } ${dims}`}
      >
        <img
          src={size === 'lg' ? preset.png512 : preset.webp}
          alt={preset.label}
          className={`object-contain select-none ${imgDims} ${preset.animClass}`}
          loading={size === 'lg' ? 'eager' : 'lazy'}
        />
        {size !== 'sm' && (
          <span
            className={`mt-[4px] text-[11px] font-black leading-none whitespace-nowrap ${
              isDark ? 'text-[#ffd166]' : 'text-[#2b1b14]/85'
            }`}
          >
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
