export function VerifiedBadge({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim =
    size === 'sm' ? 'size-[16px] text-[10px]' : size === 'lg' ? 'size-[24px] text-[14px]' : 'size-[20px] text-[12px]';
  return (
    <span
      title="ვერიფიცირებული ავტორი"
      aria-label="ვერიფიცირებული ავტორი"
      className={`inline-flex items-center justify-center rounded-full bg-[#3f7d4e] text-white font-black shrink-0 ${dim}`}
    >
      ✓
    </span>
  );
}
