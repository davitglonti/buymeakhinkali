import { Button } from '../Button';
import type { ApiAdminOverview } from '../../lib/api';

interface AdminPayoutsTabProps {
  requests: ApiAdminOverview['requests'];
  copiedIbanId: string | null;
  busyId: string | null;
  onCopyIban: (id: string, iban: string) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export function AdminPayoutsTab({
  requests,
  copiedIbanId,
  busyId,
  onCopyIban,
  onApprove,
  onReject,
}: AdminPayoutsTabProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
      <div className="px-[28px] py-[20px] flex items-center justify-between">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
          გატანის მოთხოვნები
        </h2>
        <span className="text-[13px] font-bold text-[#7a675b]">
          სულ: {requests.length}
        </span>
      </div>

      <div className="min-w-[820px]">
        <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
          <div className="w-[180px] shrink-0">ავტორი</div>
          <div className="w-[100px] shrink-0">თანხა</div>
          <div className="flex-1 min-w-0">IBAN / ანგარიში</div>
          <div className="w-[90px] shrink-0">თარიღი</div>
          <div className="w-[240px] shrink-0">მოქმედება</div>
        </div>

        {requests.map((req) => (
          <div key={req.id}>
            <div className="bg-[#e6d3b8] h-px w-full" />
            <div className="flex gap-[16px] items-center px-[28px] py-[16px]">
              <div className="w-[180px] shrink-0 font-bold text-[#2b1b14] text-[15px]">
                {req.author}
              </div>
              <div className="w-[100px] shrink-0 font-bold text-[#c8312b] text-[15px]">
                {req.amount} ₾
              </div>
              <div className="flex-1 min-w-0 flex items-center gap-[8px]">
                <span className="text-[14px] text-[#2b1b14] truncate">
                  {req.iban || req.account}
                </span>
                {req.iban && (
                  <button
                    type="button"
                    onClick={() => onCopyIban(req.id, req.iban)}
                    className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[10px] py-[3px] text-[12px] font-bold text-[#2b1b14] shrink-0"
                  >
                    {copiedIbanId === req.id ? '✓' : 'კოპირება'}
                  </button>
                )}
              </div>
              <div className="w-[90px] shrink-0 text-[#7a675b] text-[14px]">{req.date}</div>
              <div className="w-[240px] shrink-0 flex items-center gap-[8px]">
                {req.status === 'paid' || req.status === 'approved' ? (
                  <span className="inline-flex bg-[#e3f2e7] text-[#3f7d4e] font-bold text-[13px] px-[14px] py-[7px] rounded-[999px] whitespace-nowrap">
                    გადარიცხულია
                  </span>
                ) : req.status === 'rejected' ? (
                  <span className="inline-flex bg-[#fdecea] text-[#c8312b] font-bold text-[13px] px-[14px] py-[7px] rounded-[999px] whitespace-nowrap">
                    უარყოფილია
                  </span>
                ) : (
                  <>
                    <Button
                      onClick={() => onApprove(req.id)}
                      disabled={busyId === req.id}
                      className="px-[16px] py-[8px] text-[13px]"
                    >
                      დამტკიცება
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => onReject(req.id)}
                      disabled={busyId === req.id}
                      className="px-[14px] py-[8px] text-[13px]"
                    >
                      უარყოფა
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
