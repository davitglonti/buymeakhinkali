import { Link } from 'react-router-dom';
import { VerifiedBadge } from '../VerifiedBadge';
import type { ApiAdminOverview } from '../../lib/api';

interface AdminAuthorsTabProps {
  authors: ApiAdminOverview['authors'];
  busyId: string | null;
  onToggleVerify: (id: string) => void;
  onToggleSuspend: (id: string) => void;
  onDeleteCreator: (id: string, name: string) => void;
}

export function AdminAuthorsTab({
  authors,
  busyId,
  onToggleVerify,
  onToggleSuspend,
  onDeleteCreator,
}: AdminAuthorsTabProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
      <div className="px-[28px] py-[20px]">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
          რეგისტრირებული ავტორები ({authors.length})
        </h2>
      </div>
      <div className="min-w-[900px]">
        <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
          <div className="w-[210px] shrink-0">ავტორი</div>
          <div className="w-[190px] shrink-0">ელფოსტა / ბმული</div>
          <div className="w-[100px] shrink-0">ბალანსი</div>
          <div className="w-[110px] shrink-0">სტატუსი</div>
          <div className="flex-1 min-w-0">მოქმედებები</div>
        </div>
        {authors.map((a) => (
          <div key={a.id}>
            <div className="bg-[#e6d3b8] h-px w-full" />
            <div className="flex gap-[16px] items-center px-[28px] py-[16px]">
              <div className="w-[210px] shrink-0 flex items-center gap-[6px]">
                <Link
                  to={`/${a.slug}`}
                  className="font-bold text-[#2b1b14] hover:text-[#c8312b] text-[15px] no-underline truncate"
                >
                  {a.name}
                </Link>
                {a.verified && <VerifiedBadge size="sm" />}
              </div>
              <div className="w-[190px] shrink-0 flex flex-col min-w-0">
                <span className="text-[13px] text-[#2b1b14] truncate">{a.email}</span>
                <span className="text-[12px] text-[#7a675b] truncate">/{a.slug}</span>
              </div>
              <div className="w-[100px] shrink-0 font-bold text-[#2b1b14] text-[15px]">
                {a.availableBalanceGel} ₾
              </div>
              <div className="w-[110px] shrink-0">
                {a.suspended ? (
                  <span className="inline-flex bg-[#fdecea] text-[#c8312b] font-bold text-[12px] px-[10px] py-[4px] rounded-[999px]">
                    დაბლოკილი
                  </span>
                ) : (
                  <span className="inline-flex bg-[#e3f2e7] text-[#3f7d4e] font-bold text-[12px] px-[10px] py-[4px] rounded-[999px]">
                    აქტიური
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-wrap gap-[8px]">
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => onToggleVerify(a.id)}
                  className="rounded-[999px] bg-[#fbe9cf] text-[#2b1b14] font-bold text-[12px] px-[12px] py-[6px] hover:bg-[#f2a93b] hover:text-white transition-colors"
                >
                  {a.verified ? '✓ მოხსნა' : 'ვერიფიკაცია ✓'}
                </button>
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => onToggleSuspend(a.id)}
                  className="rounded-[999px] bg-white border border-[#d9c3a5] text-[#2b1b14] font-bold text-[12px] px-[12px] py-[6px] hover:border-[#c8312b]"
                >
                  {a.suspended ? 'განბლოკვა' : 'დაბლოკვა'}
                </button>
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => onDeleteCreator(a.id, a.name)}
                  className="rounded-[999px] bg-[#fdecea] text-[#c8312b] font-bold text-[12px] px-[12px] py-[6px] hover:bg-[#c8312b] hover:text-white transition-colors"
                >
                  წაშლა
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
