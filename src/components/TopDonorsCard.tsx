import type { ApiTopDonor } from '../lib/api';
import { SupraIllustration } from './SupraIllustration';
import { findSupraDish, isTamadaVip } from '../data/supraCatalog';
import { CLUB_TIER_META } from '../utils/clubTier';

interface TopDonorsCardProps {
  donors: ApiTopDonor[];
  limit?: number;
}

function formatCompactItemLabel(label: string, count: number, isDish: boolean): { text: string; isClub: boolean } {
  if (!isDish) {
    return { text: `${count} ხინკალი`, isClub: false };
  }
  const clean = label.trim();
  const isClub = clean.startsWith('👑') || clean.includes('კლუბ') || clean.includes('სუფრის წევრი');
  const display = isClub
    ? clean
        .replace(/^👑\s*/u, '')
        .replace(/\s*\(\d+\s*₾\/თვე\)/u, '')
        .replace(/\s*—\s*Upgrade/i, '')
        .trim()
    : clean;
  return {
    text: count > 1 && !isClub ? `${count}× ${display}` : display,
    isClub,
  };
}

export function TopDonorsCard({ donors, limit = 5 }: TopDonorsCardProps) {
  const list = donors.slice(0, limit);
  if (list.length === 0) return null;

  const badgeStyle = (index: number, isVip: boolean, isGoldClub: boolean) => {
    if (isVip || isGoldClub) {
      return 'bg-gradient-to-br from-[#e2a92c] to-[#b57909] text-white ring-2 ring-[#ffd166]';
    }
    if (index === 0) return 'bg-[#f2a93b] text-white';
    if (index === 1) return 'bg-[#fbe9cf] text-[#2b1b14] border border-[#e6d3b8]';
    if (index === 2) return 'bg-[#fdecea] text-[#c8312b]';
    return 'bg-[#fffdf9] text-[#7a675b] border border-[#e6d3b8]';
  };

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[18px] sm:p-[20px] md:px-[32px] md:py-[28px] flex flex-col gap-[16px] items-start w-full">
      <div className="flex flex-wrap items-baseline justify-between w-full gap-x-[12px] gap-y-[2px]">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal whitespace-nowrap">
          ტოპ დონატორები
        </h2>
        <span className="text-[12px] sm:text-[13px] font-bold text-[#7a675b] whitespace-nowrap">
          ჯამური მხარდაჭერით
        </span>
      </div>

      <div className="flex flex-col gap-[12px] w-full">
        {list.map((donor, idx) => {
          const items = donor.items && donor.items.length > 0 ? donor.items : null;
          const isVip = Boolean(
            donor.isTamada ?? items?.some((it) => isTamadaVip(it.label))
          );
          const clubTier = donor.clubTier ?? null;
          const clubMeta = clubTier ? CLUB_TIER_META[clubTier] : null;
          const isGoldClub = clubTier === 'gold';
          const visibleItems = items ? items.slice(0, 3) : null;
          const hiddenCount = items && items.length > 3 ? items.length - 3 : 0;

          return (
            <div
              key={`${donor.name}-${idx}`}
              className={`flex items-start sm:items-center justify-between gap-[10px] rounded-[18px] px-[14px] sm:px-[16px] py-[12px] w-full ${
                isVip || isGoldClub
                  ? 'bg-gradient-to-r from-[#fffaf0] to-[#fdeec8] border-2 border-[#d49617]/75 shadow-[0_6px_18px_rgba(212,150,23,0.12)]'
                  : 'bg-[#fffdf9] border border-[#e6d3b8]/70'
              }`}
            >
              <div className="flex items-start sm:items-center gap-[10px] sm:gap-[12px] min-w-0 flex-1">
                <div
                  className={`size-[32px] sm:size-[34px] rounded-full flex items-center justify-center shrink-0 font-black text-[13px] sm:text-[14px] mt-[2px] sm:mt-0 ${badgeStyle(
                    idx,
                    isVip,
                    isGoldClub
                  )}`}
                >
                  {isVip || isGoldClub ? '👑' : idx + 1}
                </div>
                <div className="flex flex-col gap-[5px] min-w-0 flex-1">
                  <div className="flex items-center gap-[6px] flex-wrap">
                    <span className="font-bold text-[#2b1b14] text-[15px] md:text-[16px] truncate max-w-full">
                      {donor.name}
                    </span>
                    {clubMeta && (
                      <span
                        className={`inline-flex items-center rounded-[999px] px-[7px] py-[1px] text-[10px] font-black whitespace-nowrap ${clubMeta.badgeClass}`}
                      >
                        {clubMeta.badge}
                      </span>
                    )}
                    {isVip && (
                      <span className="inline-flex items-center rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[8px] py-[2px] text-[10px] font-black tracking-wide whitespace-nowrap">
                        თამადა
                      </span>
                    )}
                    {donor.donationsCount > 1 && (
                      <span className="text-[11px] font-bold text-[#7a675b] whitespace-nowrap">
                        · {donor.donationsCount} მხარდაჭერა
                      </span>
                    )}
                  </div>

                  {visibleItems ? (
                    <div className="flex flex-wrap items-center gap-[5px]">
                      {visibleItems.map((item) => {
                        const formatted = formatCompactItemLabel(
                          item.label,
                          item.count,
                          item.isDish
                        );
                        const dish = !formatted.isClub
                          ? findSupraDish(item.isDish ? item.label : 'ხინკალი')
                          : undefined;
                        return (
                          <span
                            key={`${item.isDish ? 'd' : 'k'}-${item.label}`}
                            className={`inline-flex items-center gap-[4px] rounded-[999px] border px-[8px] py-[2px] text-[11px] sm:text-[12px] font-bold max-w-full ${
                              formatted.isClub
                                ? 'bg-[#2b1b14] border-[#d49617]/60 text-[#ffd166]'
                                : 'bg-[#fbe9cf]/75 border-[#e6d3b8] text-[#2b1b14]'
                            }`}
                          >
                            {formatted.isClub ? (
                              <span className="text-[11px] leading-none shrink-0">👑</span>
                            ) : dish ? (
                              <SupraIllustration id={dish.id} size={15} />
                            ) : (
                              <img
                                src="/assets/khinkali-hero-150.svg"
                                alt=""
                                className="size-[13px] block shrink-0"
                              />
                            )}
                            <span className="truncate">{formatted.text}</span>
                          </span>
                        );
                      })}
                      {hiddenCount > 0 && (
                        <span className="inline-flex items-center rounded-[999px] bg-[#f5eee4] border border-[#e6d3b8] px-[7px] py-[2px] text-[11px] font-bold text-[#7a675b] tabular-nums">
                          +{hiddenCount}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[12px] text-[#7a675b]">
                      {donor.totalKhinkali} ხინკალი
                    </span>
                  )}
                </div>
              </div>

              <span className="inline-flex bg-[#fbe9cf] text-[#c8312b] font-black text-[13px] sm:text-[14px] px-[10px] sm:px-[12px] py-[5px] rounded-[999px] whitespace-nowrap shrink-0 tabular-nums">
                {donor.totalGel} ₾
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
