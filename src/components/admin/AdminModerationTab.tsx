import { Link } from 'react-router-dom';
import { Button } from '../Button';
import type { ApiAdminOverview } from '../../lib/api';

interface AdminModerationTabProps {
  disputedGreetings: ApiAdminOverview['disputedGreetings'];
  supports: ApiAdminOverview['supports'];
  busyId: string | null;
  onResolveDispute: (id: string, action: 'confirm' | 'refund') => void;
  onToggleSupport: (id: string, hidden: boolean) => void;
}

export function AdminModerationTab({
  disputedGreetings,
  supports,
  busyId,
  onResolveDispute,
  onToggleSupport,
}: AdminModerationTabProps) {
  return (
    <div className="flex flex-col gap-[24px] w-full">
      {disputedGreetings.length > 0 && (
        <div className="bg-white border-2 border-[#c8312b]/40 rounded-[24px] p-[24px] flex flex-col gap-[14px]">
          <h2 className="m-0 font-bold text-[#c8312b] text-[20px]">
            ⚠ გასაჩივრებული სადღეგრძელოები ({disputedGreetings.length})
          </h2>
          {disputedGreetings.map((g) => (
            <div
              key={g.id}
              className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[16px] flex flex-col md:flex-row md:items-center justify-between gap-[12px]"
            >
              <div className="flex flex-col gap-[4px]">
                <div className="flex flex-wrap items-center gap-[8px] text-[14px]">
                  <strong className="text-[#2b1b14]">{g.creatorName}</strong>
                  <span className="text-[#7a675b]">· {g.occasion}</span>
                  <span className="font-black text-[#c8312b]">{g.amountGel} ₾</span>
                  <Link
                    to={`/g/${g.code}`}
                    target="_blank"
                    className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
                  >
                    ვიდეოს ნახვა ↗
                  </Link>
                </div>
                <span className="text-[13px] text-[#7a675b]">
                  {g.buyerName} → {g.recipientName} ({g.date})
                </span>
                <span className="text-[14px] text-[#2b1b14] font-bold">
                  მიზეზი: „{g.disputeReason}“
                </span>
              </div>
              <div className="flex flex-wrap gap-[8px] shrink-0">
                <Button
                  variant="secondary"
                  disabled={busyId === g.id}
                  onClick={() => onResolveDispute(g.id, 'confirm')}
                  className="px-[14px] py-[8px] text-[13px]"
                >
                  ✓ ავტორს ჩარიცხვა
                </Button>
                <Button
                  variant="primary"
                  disabled={busyId === g.id}
                  onClick={() => onResolveDispute(g.id, 'refund')}
                  className="px-[14px] py-[8px] text-[13px]"
                >
                  მყიდველს დაბრუნება
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
        <div className="px-[28px] py-[20px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            შეტყობინებების მოდერაცია
          </h2>
        </div>
        <div className="min-w-[720px]">
          <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
            <div className="w-[160px] shrink-0">მხარდამჭერი</div>
            <div className="w-[160px] shrink-0">ავტორი</div>
            <div className="flex-1 min-w-0">შეტყობინება</div>
            <div className="w-[150px] shrink-0">მოქმედება</div>
          </div>
          {supports.map((s) => (
            <div key={s.id}>
              <div className="bg-[#e6d3b8] h-px w-full" />
              <div className="flex gap-[16px] items-center px-[28px] py-[16px]">
                <div className="w-[160px] shrink-0 font-bold text-[#2b1b14] text-[15px]">
                  {s.supporterName} · {s.count}
                </div>
                <div className="w-[160px] shrink-0 text-[#7a675b] text-[15px]">
                  {s.creatorName}
                </div>
                <div
                  className={`flex-1 min-w-0 text-[15px] ${
                    s.hidden ? 'line-through text-[#a89686]' : 'text-[#2b1b14]'
                  }`}
                >
                  {s.message}
                </div>
                <div className="w-[150px] shrink-0">
                  <Button
                    variant={s.hidden ? 'secondary' : 'primary'}
                    disabled={busyId === s.id}
                    onClick={() => onToggleSupport(s.id, s.hidden)}
                    className="px-[16px] py-[8px] text-[13px]"
                  >
                    {s.hidden ? 'აღდგენა' : 'დამალვა'}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
