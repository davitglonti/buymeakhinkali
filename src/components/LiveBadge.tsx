interface LiveBadgeProps {
  platform?: string;
  viewerCount?: number;
  compact?: boolean;
  className?: string;
}

export function LiveBadge({
  platform,
  viewerCount,
  compact = false,
  className = '',
}: LiveBadgeProps) {
  const platformLabel =
    platform === 'twitch' ? 'Twitch' : platform === 'youtube' ? 'YouTube' : '';
  const showViewers = typeof viewerCount === 'number' && viewerCount > 0;

  return (
    <span
      className={`inline-flex items-center gap-[6px] rounded-[999px] bg-[#c8312b] text-white font-extrabold tracking-wide leading-none whitespace-nowrap tabular-nums ${
        compact ? 'px-[10px] py-[4px] text-[11px]' : 'px-[12px] py-[5px] text-[12px]'
      } ${className}`}
    >
      <span className="relative flex size-[7px] shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
        <span className="relative inline-flex rounded-full size-[7px] bg-white" />
      </span>
      <span>LIVE</span>
      {!compact && platformLabel && <span className="opacity-90 font-bold">· {platformLabel}</span>}
      {!compact && showViewers && (
        <span className="opacity-90 font-bold">· {viewerCount.toLocaleString('ka-GE')}</span>
      )}
    </span>
  );
}
