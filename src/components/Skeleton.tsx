export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-[#fbe9cf]/70 rounded-[12px] ${className}`} />;
}
