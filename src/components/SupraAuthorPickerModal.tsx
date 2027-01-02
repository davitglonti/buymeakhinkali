import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SupraIllustration } from './SupraIllustration';
import { VerifiedBadge } from './VerifiedBadge';
import type { SupraDish } from '../data/supraCatalog';
import type { ApiCreator } from '../lib/api';

interface SupraAuthorPickerModalProps {
  dish: SupraDish | null;
  creators: ApiCreator[];
  mySlug?: string | null;
  onClose: () => void;
}

export function SupraAuthorPickerModal({
  dish,
  creators,
  mySlug,
  onClose,
}: SupraAuthorPickerModalProps) {
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSearch('');
  }, [dish?.id]);

  useEffect(() => {
    if (!dish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dish, onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.shortTagline || c.tagline || '').toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
    );
  }, [creators, search]);

  if (!dish) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2b1b14]/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center pt-[16px] px-0 pb-0 sm:p-[16px] bmak-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="supra-picker-title"
    >
      <div
        className="w-full sm:max-w-[560px] max-h-[85dvh] sm:max-h-[88dvh] bg-[#fff6e9] border border-[#e6d3b8] rounded-t-[24px] sm:rounded-[24px] shadow-[0_24px_64px_rgba(43,27,20,0.28)] flex flex-col overflow-hidden bmak-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with selected dish */}
        <div
          className={`shrink-0 p-[16px] sm:p-[22px] border-b border-[#e6d3b8] flex items-start gap-[12px] sm:gap-[14px] ${
            dish.isVip ? 'bg-gradient-to-r from-[#fffaf0] to-[#fdeec8]' : 'bg-white'
          }`}
        >
          <div
            className={`size-[60px] sm:size-[76px] rounded-[16px] sm:rounded-[18px] shrink-0 flex items-center justify-center p-[6px] ${
              dish.isVip ? 'bg-white border border-[#d49617]/50' : 'bg-[#fbe9cf]'
            }`}
          >
            <SupraIllustration id={dish.id} size={56} className="max-w-full max-h-full" />
          </div>

          <div className="min-w-0 flex-1 flex flex-col gap-[4px]">
            <div className="flex items-center gap-[8px] flex-wrap">
              <h3
                id="supra-picker-title"
                className="m-0 font-black text-[#2b1b14] text-[18px] sm:text-[21px] leading-tight"
              >
                {dish.name}
              </h3>
              {dish.badge && (
                <span className="rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[8px] py-[2px] text-[10px] font-black">
                  {dish.badge}
                </span>
              )}
            </div>
            <p className="m-0 text-[12.5px] sm:text-[13px] font-bold text-[#7a675b]">
              საბაზისო ფასი:{' '}
              <span className={dish.isVip ? 'text-[#b57909]' : 'text-[#c8312b]'}>
                {dish.defaultKhinkali} ხინკალი (≈ {dish.defaultKhinkali} ₾-დან)
              </span>
            </p>
            <p className="m-0 text-[12.5px] sm:text-[13px] text-[#7a675b]">
              აირჩიე ავტორი, ვისაც გინდა ეს კერძი გაუგზავნო.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="დახურვა"
            className="size-[34px] rounded-full bg-[#fff6e9] hover:bg-[#fbe9cf] border border-[#e6d3b8] text-[#2b1b14] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <svg
              className="size-[16px]"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        {/* Optional VIP benefits preview */}
        {dish.isVip && dish.benefits && dish.benefits.length > 0 && (
          <div className="shrink-0 px-[16px] sm:px-[22px] py-[10px] bg-[#fffaf0] border-b border-[#e6d3b8]/70">
            <ul className="m-0 pl-[18px] grid grid-cols-1 gap-[3px] text-[12px] text-[#5e4312]">
              {dish.benefits.slice(0, 3).map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Search + quick own-page link */}
        <div className="shrink-0 px-[16px] sm:px-[22px] pt-[12px] sm:pt-[14px] pb-[10px] flex flex-col gap-[10px]">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="მოძებნე ავტორი სახელით ან @ბმულით..."
            className="w-full bg-white border border-[#e6d3b8] rounded-[999px] px-[16px] py-[10px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />

          {mySlug && (
            <Link
              to={`/${mySlug}?dish=${dish.id}`}
              onClick={onClose}
              className="flex items-center justify-between gap-[10px] bg-[#e3f2e7]/80 hover:bg-[#e3f2e7] border border-[#3f7d4e]/30 rounded-[18px] px-[14px] py-[9px] text-[13px] font-bold text-[#2b5b36] no-underline transition-colors"
            >
              <span>ნახე / გატესტე შენს გვერდზე (/{mySlug})</span>
              <span>→</span>
            </Link>
          )}
        </div>

        {/* Creators list */}
        <div className="px-[16px] sm:px-[22px] pb-[14px] flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col gap-[8px] sm:max-h-[340px]">
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[22px] text-center">
              <p className="m-0 font-bold text-[#2b1b14] text-[14px]">ავტორი ვერ მოიძებნა</p>
              <p className="m-0 mt-[4px] text-[13px] text-[#7a675b]">
                სცადე სხვა სახელი ან გადადი სრულ კატალოგზე.
              </p>
            </div>
          ) : (
            filtered.slice(0, 20).map((c) => {
              const dishGel = dish.defaultKhinkali * c.khinkaliPrice;
              return (
                <Link
                  key={c.id}
                  to={`/${c.slug}?dish=${dish.id}`}
                  onClick={onClose}
                  className="group flex items-center gap-[12px] bg-white hover:bg-[#fffaf0] border border-[#e6d3b8] hover:border-[#c8312b]/60 rounded-[18px] p-[11px] no-underline transition-colors"
                >
                  {c.avatarUrl ? (
                    <img
                      src={c.avatarUrl}
                      alt={c.name}
                      className="size-[42px] rounded-full object-cover shrink-0 ring-2 ring-[#fbe9cf]"
                    />
                  ) : (
                    <div className="size-[42px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0 ring-2 ring-[#fbe9cf]">
                      <span className="font-bold text-white text-[17px] leading-none">
                        {c.initial}
                      </span>
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="m-0 font-bold text-[#2b1b14] text-[15px] leading-snug inline-flex items-center gap-[5px] max-w-full">
                      <span className="truncate">{c.name}</span>
                      {c.verified && <VerifiedBadge size="sm" />}
                    </p>
                    <p className="m-0 text-[12px] text-[#7a675b] truncate">
                      {c.shortTagline || `@${c.slug}`}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-[999px] bg-[#fbe9cf] group-hover:bg-[#c8312b] text-[#c8312b] group-hover:text-white px-[11px] py-[5px] text-[12px] font-black transition-colors tabular-nums">
                    {dishGel} ₾ →
                  </span>
                </Link>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-[16px] sm:px-[22px] pt-[12px] pb-[max(12px,env(safe-area-inset-bottom))] sm:py-[12px] bg-white border-t border-[#e6d3b8] flex items-center justify-between gap-[10px]">
          <Link
            to={`/authors?dish=${dish.id}`}
            onClick={onClose}
            className="text-[13px] font-bold text-[#c8312b] hover:underline no-underline"
          >
            ყველა ავტორის ნახვა →
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[999px] bg-[#fbe9cf] hover:bg-[#f5dcba] text-[#2b1b14] px-[14px] py-[6px] text-[13px] font-bold cursor-pointer transition-colors"
          >
            დახურვა
          </button>
        </div>
      </div>
    </div>
  );
}
