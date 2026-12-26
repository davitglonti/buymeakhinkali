import type { ApiTopDonor } from '../lib/api';
import { SupraIllustration } from './SupraIllustration';
import { findSupraDish, isTamadaVip } from '../data/supraCatalog';

interface TopDonorsCardProps {
  donors: ApiTopDonor[];
  limit?: number;
}

export function TopDonorsCard({ donors, limit = 5 }: TopDonorsCardProps) {
  const list = donors.slice(0, limit);
  if (list.length === 0) return null;

  const badgeStyle = (index: number, isVip: boolean) => {
    if (isVip) return 'bg-gradient-to-br from-[#e2a92c] to-[#b57909] text-white ring-2 ring-[#ffd166]';
    if (index === 0) return 'bg-[#f2a93b] text-white';
    if (index === 1) return 'bg-[#fbe9cf] text-[#2b1b14] border border-[#e6d3b8]';
    if (index === 2) return 'bg-[#fdecea] text-[#c8312b]';
    return 'bg-[#fffdf9] text-[#7a675b] border border-[#e6d3b8]';
  };

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] md:px-[32px] md:py-[28px] flex flex-col gap-[16px] items-start w-full">
      <div className="flex items-center justify-between w-full gap-[8px]">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal">
          ტოპ დონატორები
        </h2>
        <span className="text-[13px] font-bold text-[#7a675b]">ჯამური მხარდაჭერით</span>
      </div>

      <div className="flex flex-col gap-[12px] w-full">
        {list.map((donor, idx) => {
          const items = donor.items && donor.items.length > 0 ? donor.items : null;
          const isVip = Boolean(
            donor.totalGel >= 250 ||
              items?.some((it) => isTamadaVip(it.label))
          );
          return (
            <div
              key={`${donor.name}-${idx}`}
              className={`flex items-center justify-between gap-[12px] rounded-[16px] px-[16px] py-[12px] w-full ${
                isVip
                  ? 'bg-gradient-to-r from-[#fffaf0] to-[#fdeec8] border-2 border-[#d49617]/75 shadow-[0_6px_18px_rgba(212,150,23,0.12)]'
                  : 'bg-[#fffdf9] border border-[#e6d3b8]/70'
              }`}
            >
              <div className="flex items-center gap-[12px] min-w-0">
                <div
                  className={`size-[34px] rounded-full flex items-center justify-center shrink-0 font-black text-[14px] ${badgeStyle(
                    idx,
                    isVip
                  )}`}
                >
                  {isVip ? '👑' : idx + 1}
                </div>
                <div className="flex flex-col gap-[4px] min-w-0">
                  <div className="flex items-center gap-[8px] flex-wrap">
                    <span className="font-bold text-[#2b1b14] text-[15px] md:text-[16px] truncate">
                      {donor.name}
                    </span>
                    {isVip && (
                      <span className="inline-flex items-center rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[8px] py-[2px] text-[10px] font-black tracking-wide">
                        თამადა
                      </span>
                    )}
                    {donor.donationsCount > 1 && (
                      <span className="text-[11px] font-bold text-[#7a675b]">
                        · {donor.donationsCount} მხარდაჭერა
                      </span>
                    )}
                  </div>

                  {items ? (
                    <div className="flex flex-wrap items-center gap-[6px]">
                      {items.map((item) => {
                        const dish = findSupraDish(item.isDish ? item.label : 'ხინკალი');
                        return (
                          <span
                            key={`${item.isDish ? 'd' : 'k'}-${item.label}`}
                            className="inline-flex items-center gap-[4px] rounded-[999px] bg-[#fbe9cf]/75 border border-[#e6d3b8] px-[8px] py-[2px] text-[12px] font-bold text-[#2b1b14]"
                          >
                            {dish ? (
                              <SupraIllustration id={dish.id} size={16} />
                            ) : (
                              <img
                                src="/assets/khinkali-hero-150.svg"
                                alt=""
                                className="size-[14px] block shrink-0"
                              />
                            )}
                            <span>
                              {item.isDish
                                ? `${item.count > 1 ? `${item.count}× ` : ''}${item.label}`
                                : `${item.count} ხინკალი`}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[12px] text-[#7a675b]">
                      {donor.totalKhinkali} ხინკალი
                    </span>
                  )}
                </div>
              </div>

              <span className="inline-flex bg-[#fbe9cf] text-[#c8312b] font-black text-[14px] px-[12px] py-[5px] rounded-[999px] whitespace-nowrap shrink-0">
                {donor.totalGel} ₾
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
