import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { SkeletonBlock } from '../components/Skeleton';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

export function CreatorDashboardPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
  }, [user, authLoading, navigate, refreshDashboard]);

  const profile = dashboard?.creator;
  const stats = dashboard?.stats;
  const supporters = dashboard?.supporters ?? [];
  const pageUrl = `buymeakhinkali.ge/${profile?.slug || 'nika'}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${pageUrl}`);
    } catch {
      // Fallback silently
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWithdraw = async () => {
    setWithdrawing(true);
    setError(null);
    try {
      await api.requestPayout();
      await refreshDashboard();
      setToast('თანხის გატანის მოთხოვნა გაიგზავნა და მოლოდინშია.');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'გატანა ვერ შესრულდა');
    } finally {
      setWithdrawing(false);
    }
  };

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard', active: true },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
    { label: 'მიზნები', to: '/dashboard/goal' },
    { label: 'ანალიტიკა', to: '/dashboard/analytics' },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
    { label: 'პარამეტრები', to: '/dashboard/settings' },
  ];

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-[16px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            გამარჯობა, {profile?.shortName || 'ნიკა'}
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
            ეს არის შენი გვერდის სტატისტიკა ამ თვეში.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[12px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[999px] px-[18px] py-[12px]">
            <span className="text-[15px] text-[#2b1b14] whitespace-nowrap">{pageUrl}</span>
          </div>
          <Button variant="secondary" onClick={handleCopy}>
            {copied ? 'დაკოპირდა' : 'კოპირება'}
          </Button>
        </div>
      </div>

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/20 text-[#3f7d4e] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
          {error}
        </div>
      )}

      {/* Stats */}
      {!dashboard ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px] items-start w-full">
          <SkeletonBlock className="h-[132px]" />
          <SkeletonBlock className="h-[132px]" />
          <SkeletonBlock className="h-[190px]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px] items-start w-full">
          <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[24px] flex flex-col gap-[8px]">
            <span className="text-[15px] text-[#7a675b]">ხინკალი ამ თვეს</span>
            <span className="font-black text-[40px] leading-normal text-[#2b1b14]">
              {stats?.monthlyKhinkali ?? 0}
            </span>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[24px] flex flex-col gap-[8px]">
            <span className="text-[15px] text-[#7a675b]">შემოსავალი</span>
            <span className="font-black text-[40px] leading-normal text-[#2b1b14]">
              {stats?.monthlyIncomeGel ?? 0} ₾
            </span>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[24px] flex flex-col gap-[8px] items-start">
            <span className="text-[15px] text-[#7a675b]">გასატანი თანხა</span>
            <span className="font-black text-[40px] leading-normal text-[#c8312b]">
              {stats?.availableBalanceGel ?? 0} ₾
            </span>
            <Button
              onClick={handleWithdraw}
              disabled={withdrawing || (stats?.availableBalanceGel ?? 0) <= 0}
              className="disabled:opacity-50"
            >
              {withdrawing ? 'იგზავნება...' : 'თანხის გატანა'}
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
        <div className="px-[28px] py-[20px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal">
            ბოლო მხარდაჭერა
          </h2>
        </div>

        <div className="min-w-[680px]">
          <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
            <div className="w-[200px] shrink-0">მხარდამჭერი</div>
            <div className="w-[120px] shrink-0">ხინკალი</div>
            <div className="flex-1 min-w-0">შეტყობინება</div>
            <div className="w-[120px] shrink-0">სტატუსი</div>
          </div>

          {supporters.map((s) => (
            <div key={s.id}>
              <div className="bg-[#e6d3b8] h-px w-full" />
              <div className="flex gap-[16px] items-center px-[28px] py-[18px]">
                <div className="w-[200px] shrink-0 font-bold text-[#2b1b14] text-[16px]">
                  {s.name}
                </div>
                <div className="w-[120px] shrink-0 text-[#2b1b14] text-[16px]">
                  {s.count} ხინკალი
                </div>
                <div className="flex-1 min-w-0 text-[#7a675b] text-[16px]">{s.message}</div>
                <div className="w-[120px] shrink-0 flex">
                  <span className="inline-flex bg-[#e3f2e7] text-[#3f7d4e] font-bold text-[13px] px-[12px] py-[4px] rounded-[999px] whitespace-nowrap">
                    {s.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SidebarShell>
  );
}
