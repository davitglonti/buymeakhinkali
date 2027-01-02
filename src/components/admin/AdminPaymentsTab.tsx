import type { ApiAdminOverview } from '../../lib/api';

interface AdminPaymentsTabProps {
  supports: ApiAdminOverview['supports'];
  limit: number;
}

export function AdminPaymentsTab({ supports, limit }: AdminPaymentsTabProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
      <div className="px-[28px] py-[20px]">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
          ბოლო დონაციები ({supports.length})
        </h2>
      </div>
      <div className="min-w-[780px]">
        <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
          <div className="w-[150px] shrink-0">დონატორი</div>
          <div className="w-[150px] shrink-0">ავტორი</div>
          <div className="w-[110px] shrink-0">თანხა</div>
          <div className="flex-1 min-w-0">შეტყობინება</div>
          <div className="w-[120px] shrink-0">სტატუსი</div>
        </div>
        {supports.slice(0, limit).map((s) => (
          <div key={s.id}>
            <div className="bg-[#e6d3b8] h-px w-full" />
            <div className="flex gap-[16px] items-center px-[28px] py-[14px]">
              <div className="w-[150px] shrink-0 font-bold text-[#2b1b14] text-[15px] truncate">
                {s.supporterName}
              </div>
              <div className="w-[150px] shrink-0 text-[#7a675b] text-[14px] truncate">
                {s.creatorName}
              </div>
              <div className="w-[110px] shrink-0 font-bold text-[#c8312b] text-[15px]">
                {s.count} · {s.amountGel} ₾
              </div>
              <div className="flex-1 min-w-0 text-[#2b1b14] text-[14px] truncate">
                {s.message}
              </div>
              <div className="w-[120px] shrink-0">
                <span
                  className={`inline-flex font-bold text-[12px] px-[10px] py-[4px] rounded-[999px] ${
                    s.paymentStatus === 'paid'
                      ? 'bg-[#e3f2e7] text-[#3f7d4e]'
                      : s.paymentStatus === 'failed'
                        ? 'bg-[#fdecea] text-[#c8312b]'
                        : 'bg-[#fbe9cf] text-[#2b1b14]'
                  }`}
                >
                  {s.paymentStatus === 'paid'
                    ? 'გადახდილი'
                    : s.paymentStatus === 'failed'
                      ? 'უარყოფილი'
                      : 'მოლოდინში'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
