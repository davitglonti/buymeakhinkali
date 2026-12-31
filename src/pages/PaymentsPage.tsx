import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

export function PaymentsPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();

  const [holder, setHolder] = useState('');
  const [iban, setIban] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
  }, [user, authLoading, navigate, refreshDashboard]);

  useEffect(() => {
    if (!dashboard?.creator) return;
    setHolder(dashboard.creator.accountHolder);
    setIban(dashboard.creator.iban);
  }, [dashboard]);

  const stats = dashboard?.stats;
  const payouts = dashboard?.payouts ?? [];

  const handleSaveBank = async () => {
    if (!holder.trim() || !iban.trim()) return;
    setError(null);
    try {
      await api.updateBank({ accountHolder: holder.trim(), iban: iban.trim() });
      await refreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'რეკვიზიტების შენახვა ვერ მოხერხდა');
    }
  };

  const handleWithdraw = async () => {
    setSubmitting(true);
    setError(null);
    try {
      if (holder.trim() && iban.trim()) {
        await api.updateBank({ accountHolder: holder.trim(), iban: iban.trim() });
      }
      await api.requestPayout();
      await refreshDashboard();
      setToast('თანხის გატანის მოთხოვნა გაიგზავნა.');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'თანხის გატანა ვერ შესრულდა');
    } finally {
      setSubmitting(false);
    }
  };

  const sidebarItems = getDashboardNav('/dashboard/payments');

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col gap-[4px]">
        <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
          გადახდები
        </h1>
        <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
          გატანის ისტორია და საბანკო რეკვიზიტები.
        </p>
      </div>

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/20 text-[#3f7d4e] rounded-[18px] px-[20px] py-[12px] text-[15px] font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[18px] px-[20px] py-[12px] text-[15px] font-bold">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px] items-start w-full">
        <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[8px] items-start">
          <span className="text-[15px] text-[#7a675b]">გასატანი თანხა</span>
          <span className="font-black text-[40px] leading-normal text-[#c8312b]">
            {stats?.availableBalanceGel ?? 0} ₾
          </span>
          <Button
            onClick={handleWithdraw}
            disabled={submitting || (stats?.availableBalanceGel ?? 0) <= 0}
            className="disabled:opacity-50"
          >
            {submitting ? 'იგზავნება...' : 'თანხის გატანა'}
          </Button>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[8px]">
          <span className="text-[15px] text-[#7a675b]">მიმდინარე გატანა</span>
          <span className="font-black text-[40px] leading-normal text-[#2b1b14]">
            {stats?.pendingPayoutGel ?? 0} ₾
          </span>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[8px]">
          <span className="text-[15px] text-[#7a675b]">სულ მიღებული</span>
          <span className="font-black text-[40px] leading-normal text-[#2b1b14]">
            {(stats?.totalReceivedGel ?? 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₾
          </span>
        </div>
      </div>

      {/* Bank details */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px] w-full">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal">
          საბანკო რეკვიზიტები
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] w-full">
          <div className="flex flex-col gap-[8px]">
            <label htmlFor="bank-holder" className="font-bold text-[#2b1b14] text-[14px]">
              ანგარიშის მფლობელი
            </label>
            <input
              id="bank-holder"
              type="text"
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              onBlur={handleSaveBank}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="bank-iban" className="font-bold text-[#2b1b14] text-[14px]">
              IBAN
            </label>
            <input
              id="bank-iban"
              type="text"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              onBlur={handleSaveBank}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>
        </div>
      </div>

      {/* Payout history table / mobile cards */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-hidden w-full">
        <div className="px-[20px] md:px-[28px] py-[18px] md:py-[20px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal">
            გატანის ისტორია
          </h2>
        </div>

        {/* Mobile stacked cards */}
        <div className="md:hidden flex flex-col divide-y divide-[#e6d3b8] border-t border-[#e6d3b8]">
          {payouts.map((p) => (
            <div key={p.id} className="px-[20px] py-[16px] flex flex-col gap-[8px]">
              <div className="flex items-center justify-between gap-[10px]">
                <span className="font-bold text-[#2b1b14] text-[15px]">{p.date}</span>
                <span
                  className={`inline-flex font-bold text-[12px] px-[10px] py-[3px] rounded-[999px] whitespace-nowrap shrink-0 ${
                    p.status === 'გადარიცხულია'
                      ? 'bg-[#e3f2e7] text-[#3f7d4e]'
                      : p.status === 'უარყოფილია'
                        ? 'bg-[#fdecea] text-[#c8312b]'
                        : 'bg-[#fbe9cf] text-[#c8312b]'
                  }`}
                >
                  {p.status}
                </span>
              </div>
              <div className="flex items-center justify-between gap-[10px] text-[14px]">
                <span className="text-[#7a675b] truncate">{p.account}</span>
                <span className="font-black text-[#2b1b14] whitespace-nowrap">{p.amount} ₾</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
              <div className="w-[200px] shrink-0">თარიღი</div>
              <div className="w-[140px] shrink-0">თანხა</div>
              <div className="flex-1 min-w-0">ანგარიში</div>
              <div className="w-[160px] shrink-0">სტატუსი</div>
            </div>

            {payouts.map((p) => (
              <div key={p.id}>
                <div className="bg-[#e6d3b8] h-px w-full" />
                <div className="flex gap-[16px] items-center px-[28px] py-[16px]">
                  <div className="w-[200px] shrink-0 font-bold text-[#2b1b14] text-[16px]">
                    {p.date}
                  </div>
                  <div className="w-[140px] shrink-0 text-[#2b1b14] text-[16px]">{p.amount} ₾</div>
                  <div className="flex-1 min-w-0 text-[#2b1b14] text-[16px]">{p.account}</div>
                  <div className="w-[160px] shrink-0 flex">
                    <span
                      className={`inline-flex font-bold text-[13px] px-[12px] py-[4px] rounded-[999px] whitespace-nowrap ${
                        p.status === 'გადარიცხულია'
                          ? 'bg-[#e3f2e7] text-[#3f7d4e]'
                          : p.status === 'უარყოფილია'
                            ? 'bg-[#fdecea] text-[#c8312b]'
                            : 'bg-[#fbe9cf] text-[#c8312b]'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SidebarShell>
  );
}
