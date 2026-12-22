import type { ApiTopDonor } from '../lib/api';

interface TopDonorsCardProps {
  donors: ApiTopDonor[];
  limit?: number;
}

export function TopDonorsCard({ donors, limit = 5 }: TopDonorsCardProps) {
  const list = donors.slice(0, limit);
  if (list.length === 0) return null;

  const badgeStyle = (index: number) => {
    if (index === 0) return 'bg-[#f2a93b] text-white';
    if (index === 1) return 'bg-[#fbe9cf] text-[#2b1b14] border border-[#e6d3b8]';
    if (index === 2) return 'bg-[#fdecea] text-[#c8312b]';
    return 'bg-[#fffdf9] text-[#7a675b] border border-[#e6d3b8]';
  };

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] md:px-[32px] md:py-[28px] flex flex-col gap-[16px] items-start w-full">
      <div className="flex items-center justify-between w-full">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal">
          ტოპ დონატორები
        </h2>
        <span className="text-[13px] font-bold text-[#7a675b]">ხინკლების მიხედვით</span>
      </div>

      <div className="flex flex-col gap-[12px] w-full">
        {list.map((donor, idx) => (
          <div
            key={`${donor.name}-${idx}`}
            className="flex items-center justify-between gap-[12px] rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8]/70 px-[16px] py-[12px] w-full"
          >
            <div className="flex items-center gap-[12px] min-w-0">
              <div
                className={`size-[34px] rounded-full flex items-center justify-center shrink-0 font-black text-[14px] ${badgeStyle(
                  idx
                )}`}
              >
                {idx + 1}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-[#2b1b14] text-[15px] md:text-[16px] truncate">
                  {donor.name}
                </span>
                {donor.donationsCount > 1 && (
                  <span className="text-[12px] text-[#7a675b]">
                    {donor.donationsCount} მხარდაჭერა
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-[10px] shrink-0">
              <span className="text-[14px] font-bold text-[#2b1b14] whitespace-nowrap">
                {donor.totalKhinkali} ხინკალი
              </span>
              <span className="inline-flex bg-[#fbe9cf] text-[#c8312b] font-bold text-[13px] px-[10px] py-[4px] rounded-[999px] whitespace-nowrap">
                {donor.totalGel} ₾
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
