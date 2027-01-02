import { useState } from 'react';
import type { ApiTopDonor } from '../lib/api';
import { SupraIllustration } from './SupraIllustration';
import { findSupraDish, isTamadaVip } from '../data/supraCatalog';
import { CLUB_TIER_META } from '../utils/clubTier';

interface TopDonorsCardProps {
  donors: ApiTopDonor[];
  weeklyDonors?: ApiTopDonor[];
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

export function TopDonorsCard({ donors, weeklyDonors, limit = 5 }: TopDonorsCardProps) {
  const hasWeeklySupport = weeklyDonors !== undefined;
  const [period, setPeriod] = useState<'week' | 'all'>(
    hasWeeklySupport && weeklyDonors.length > 0 ? 'week' : 'all'
  );

  const activePeriod = hasWeeklySupport ? period : 'all';
  const sourceList = activePeriod === 'week' ? weeklyDonors ?? [] : donors;
  const list = sourceList.slice(0, limit);

  if (donors.length === 0 && (!weeklyDonors || weeklyDonors.length === 0)) {
    return null;
  }

  const weeklyLeader = weeklyDonors && weeklyDonors.length > 0 ? weeklyDonors[0] : null;
  const weeklyRunnerUp = weeklyDonors && weeklyDonors.length > 1 ? weeklyDonors[1] : null;
  const gapToThrone =
    weeklyLeader && weeklyRunnerUp ? Math.max(1, weeklyLeader.totalGel - weeklyRunnerUp.totalGel + 1) : null;

  const badgeStyle = (index: number, isVip: boolean, isGoldClub: boolean, isWeeklyThrone: boolean) => {
    if (isWeeklyThrone || isVip || isGoldClub) {
      return 'bg-gradient-to-br from-[#e2a92c] to-[#b57909] text-white ring-2 ring-[#ffd166]';
    }
    if (index === 0) return 'bg-[#f2a93b] text-white';
    if (index === 1) return 'bg-[#fbe9cf] text-[#2b1b14] border border-[#e6d3b8]';
    if (index === 2) return 'bg-[#fdecea] text-[#c8312b]';
    return 'bg-[#fffdf9] text-[#7a675b] border border-[#e6d3b8]';
  };

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[18px] sm:p-[20px] md:px-[32px] md:py-[28px] flex flex-col gap-[16px] items-start w-full">
      <div className="flex flex-wrap items-center justify-between w-full gap-[10px]">
        <div className="flex flex-col gap-[2px] min-w-0">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal whitespace-nowrap">
            {activePeriod === 'week' ? '👑 კვირის თამადის ტახტი' : 'ტოპ დონატორები'}
          </h2>
          <span className="text-[12px] sm:text-[13px] font-bold text-[#7a675b]">
            {activePeriod === 'week'
              ? weeklyLeader
                ? gapToThrone
                  ? `ტახტზე ასასვლელად საჭიროა ${weeklyLeader.totalGel + 1} ₾ (+${gapToThrone} ₾ მე-2 ადგილიდან)`
                  : 'ამ კვირის ლიდერი — განახლდება ორშაბათს 00:00'
                : 'ახალი კვირა დაიწყო — გახდი პირველი თამადა!'
              : 'ჯამური მხარდაჭერით'}
          </span>
        </div>

        {hasWeeklySupport && (
          <div className="inline-flex items-center bg-[#fff6e9] border border-[#e6d3b8] rounded-[999px] p-[3px] shrink-0">
            <button
              type="button"
              onClick={() => setPeriod('week')}
              className={`rounded-[999px] px-[11px] py-[4px] text-[12px] font-bold border-0 cursor-pointer transition-colors whitespace-nowrap ${
                activePeriod === 'week'
                  ? 'bg-[#2b1b14] text-[#ffd166]'
                  : 'bg-transparent text-[#7a675b] hover:text-[#2b1b14]'
              }`}
            >
              ამ კვირას
            </button>
            <button
              type="button"
              onClick={() => setPeriod('all')}
              className={`rounded-[999px] px-[11px] py-[4px] text-[12px] font-bold border-0 cursor-pointer transition-colors whitespace-nowrap ${
                activePeriod === 'all'
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-transparent text-[#7a675b] hover:text-[#2b1b14]'
              }`}
            >
              სულ
            </button>
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <div className="w-full rounded-[18px] bg-[#fffaf0] border border-dashed border-[#d49617]/55 px-[16px] py-[18px] text-center flex flex-col items-center gap-[4px]">
          <span className="text-[22px] leading-none" aria-hidden="true">
            👑
          </span>
          <p className="m-0 font-bold text-[#2b1b14] text-[14px]">
            ამ კვირის თამადის ტახტი თავისუფალია
          </p>
          <p className="m-0 text-[12px] text-[#7a675b]">
            გაუგზავნე პირველი ხინკალი და დაიკავე კვირის პირველი ადგილი.
          </p>
        </div>
      ) : (
      <div className="flex flex-col gap-[12px] w-full">
        {list.map((donor, idx) => {
          const items = donor.items && donor.items.length > 0 ? donor.items : null;
          const isVip = Boolean(
            donor.isTamada ?? items?.some((it) => isTamadaVip(it.label))
          );
          const isWeeklyThrone = activePeriod === 'week' && idx === 0;
          const clubTier = donor.clubTier ?? null;
          const clubMeta = clubTier ? CLUB_TIER_META[clubTier] : null;
          const isGoldClub = clubTier === 'gold';
          const visibleItems = items ? items.slice(0, 3) : null;
          const hiddenCount = items && items.length > 3 ? items.length - 3 : 0;

          return (
            <div
              key={`${donor.name}-${idx}`}
              className={`flex items-start sm:items-center justify-between gap-[10px] rounded-[18px] px-[14px] sm:px-[16px] py-[12px] w-full ${
                isWeeklyThrone || isVip || isGoldClub
                  ? 'bg-gradient-to-r from-[#fffaf0] to-[#fdeec8] border-2 border-[#d49617]/75 shadow-[0_6px_18px_rgba(212,150,23,0.12)]'
                  : 'bg-[#fffdf9] border border-[#e6d3b8]/70'
              }`}
            >
              <div className="flex items-start sm:items-center gap-[10px] sm:gap-[12px] min-w-0 flex-1">
                <div
                  className={`size-[32px] sm:size-[34px] rounded-full flex items-center justify-center shrink-0 font-black text-[13px] sm:text-[14px] mt-[2px] sm:mt-0 ${badgeStyle(
                    idx,
                    isVip,
                    isGoldClub,
                    isWeeklyThrone
                  )}`}
                >
                  {isWeeklyThrone || isVip || isGoldClub ? '👑' : idx + 1}
                </div>
                <div className="flex flex-col gap-[5px] min-w-0 flex-1">
                  <div className="flex items-center gap-[6px] flex-wrap">
                    <span className="font-bold text-[#2b1b14] text-[15px] md:text-[16px] truncate max-w-full">
                      {donor.name}
                    </span>
                    {isWeeklyThrone && (
                      <span className="inline-flex items-center rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[8px] py-[2px] text-[10px] font-black tracking-wide whitespace-nowrap">
                        კვირის თამადა
                      </span>
                    )}
                    {clubMeta && (
                      <span
                        className={`inline-flex items-center rounded-[999px] px-[7px] py-[1px] text-[10px] font-black whitespace-nowrap ${clubMeta.badgeClass}`}
                      >
                        {clubMeta.badge}
                      </span>
                    )}
                    {isVip && !isWeeklyThrone && (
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
      )}
    </div>
  );
}
