import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { SkeletonBlock } from '../components/Skeleton';
import { QuickGoalModal } from '../components/QuickGoalModal';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

export function CreatorDashboardPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [sharedOnce, setSharedOnce] = useState(() => {
    try {
      return localStorage.getItem('bmak_shared_once') === '1';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [quickGoalOpen, setQuickGoalOpen] = useState(false);
  const [lastCreatedGoalUrl, setLastCreatedGoalUrl] = useState<string | null>(null);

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
  const pageUrl = profile?.slug ? `buymeakhinkali.ge/${profile.slug}` : 'buymeakhinkali.ge/...';

  const checklistSteps = profile
    ? [
        { label: 'პირადი ბმულის შექმნა', done: Boolean(profile.slug), to: '/dashboard/settings' },
        {
          label: 'ფოტოს ან აღწერის დამატება',
          done: Boolean(profile.avatarUrl || (profile.tagline && profile.tagline !== 'ავტორი, საქართველო')),
          to: '/dashboard/profile',
        },
        {
          label: 'პირველი მიზნის შექმნა',
          done: Boolean((profile.weeklyGoal ?? 0) > 0),
          to: '/dashboard/goal',
        },
        {
          label: 'IBAN-ის დამატება',
          done: Boolean(profile.iban && !profile.iban.includes('0000 0000')),
          to: '/dashboard/payments',
        },
        {
          label: 'ბმულის კოპირება / გაზიარება',
          done: sharedOnce,
          to: '/dashboard/profile',
        },
      ]
    : [];
  const checklistDone = checklistSteps.filter((s) => s.done).length;
  const showChecklist = Boolean(profile && checklistDone < checklistSteps.length);

  const handleCopy = async () => {
    if (!profile?.slug) return;
    try {
      await navigator.clipboard.writeText(`https://${pageUrl}`);
    } catch {
      // Fallback silently
    }
    setCopied(true);
    setSharedOnce(true);
    try {
      localStorage.setItem('bmak_shared_once', '1');
    } catch {
      // Ignore storage errors
    }
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWithdraw = async () => {
    setWithdrawing(true);
    setError(null);
    try {
      await api.requestPayout();
      await refreshDashboard();
      setLastCreatedGoalUrl(null);
      setToast('თანხის გატანის მოთხოვნა გაიგზავნა და მოლოდინშია.');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'გატანა ვერ შესრულდა');
    } finally {
      setWithdrawing(false);
    }
  };

  const sidebarItems = getDashboardNav('/dashboard', profile);

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-[16px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            {profile?.shortName ? `გამარჯობა, ${profile.shortName}` : 'გამარჯობა'}
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
            ეს არის შენი გვერდის სტატისტიკა ამ თვეში.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[12px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[999px] px-[18px] py-[12px]">
            <span className="text-[15px] text-[#2b1b14] whitespace-nowrap">{pageUrl}</span>
          </div>
          <Button variant="secondary" onClick={handleCopy} disabled={!profile?.slug}>
            {copied ? 'დაკოპირდა' : 'კოპირება'}
          </Button>
          <Button onClick={() => setQuickGoalOpen(true)}>+ მიზანი</Button>
        </div>
      </div>

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/20 text-[#3f7d4e] rounded-[18px] px-[20px] py-[12px] text-[15px] font-bold flex flex-wrap items-center justify-between gap-[10px]">
          <span>{toast}</span>
          {lastCreatedGoalUrl && (
            <div className="flex items-center gap-[10px]">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(lastCreatedGoalUrl);
                    setToast('OBS ბმული დაკოპირდა!');
                  } catch {
                    // ignore
                  }
                }}
                className="rounded-[999px] bg-white border border-[#3f7d4e]/30 px-[12px] py-[4px] text-[13px] font-bold text-[#3f7d4e] cursor-pointer"
              >
                OBS ბმულის კოპირება
              </button>
              <Link
                to="/dashboard/goal"
                className="text-[13px] font-bold text-[#2b1b14] underline"
              >
                მიზნების ნახვა →
              </Link>
            </div>
          )}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[18px] px-[20px] py-[12px] text-[15px] font-bold">
          {error}
        </div>
      )}

      {/* Smart Setup Checklist */}
      {showChecklist && (
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] sm:p-[24px] flex flex-col gap-[14px] w-full">
          <div className="flex items-center justify-between gap-[12px] flex-wrap">
            <div>
              <h2 className="m-0 font-bold text-[#2b1b14] text-[17px]">
                გვერდი {Math.round((checklistDone / checklistSteps.length) * 100)}%-ით მზადაა
              </h2>
              <p className="m-0 text-[13px] text-[#7a675b]">
                შეასრულე დარჩენილი ნაბიჯები მაქსიმალური შედეგისთვის.
              </p>
            </div>
            <span className="rounded-[999px] bg-[#fbe9cf] text-[#c8312b] px-[12px] py-[4px] text-[13px] font-black">
              {checklistDone} / {checklistSteps.length}
            </span>
          </div>

          <div className="h-[8px] w-full rounded-[999px] bg-[#fbe9cf] overflow-hidden">
            <div
              className="h-[8px] rounded-[999px] bg-[#3f7d4e] transition-all"
              style={{ width: `${Math.round((checklistDone / checklistSteps.length) * 100)}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[8px]">
            {checklistSteps.map((step) => {
              const cls = `flex items-center gap-[8px] rounded-[12px] px-[12px] py-[9px] text-[13px] font-bold no-underline border transition-colors text-left w-full ${
                step.done
                  ? 'bg-[#e3f2e7]/65 border-[#3f7d4e]/25 text-[#3f7d4e]'
                  : 'bg-[#fffdf9] border-[#e6d3b8] text-[#2b1b14] hover:border-[#c8312b]/50 cursor-pointer'
              }`;
              if (step.to === '/dashboard/goal' && !step.done) {
                return (
                  <button
                    key={step.label}
                    type="button"
                    onClick={() => setQuickGoalOpen(true)}
                    className={cls}
                  >
                    <span className="shrink-0">○</span>
                    <span className="truncate">{step.label}</span>
                  </button>
                );
              }
              return (
                <Link key={step.label} to={step.to} className={cls}>
                  <span className="shrink-0">{step.done ? '✓' : '○'}</span>
                  <span className={`truncate ${step.done ? 'line-through opacity-80' : ''}`}>
                    {step.label}
                  </span>
                </Link>
              );
            })}
          </div>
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
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[8px]">
            <span className="text-[15px] text-[#7a675b]">ხინკალი ამ თვეს</span>
            <span className="font-black text-[40px] leading-normal text-[#2b1b14]">
              {stats?.monthlyKhinkali ?? 0}
            </span>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[8px]">
            <span className="text-[15px] text-[#7a675b]">შემოსავალი</span>
            <span className="font-black text-[40px] leading-normal text-[#2b1b14]">
              {stats?.monthlyIncomeGel ?? 0} ₾
            </span>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[8px] items-start">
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

      {/* Table / Mobile Cards */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-hidden w-full">
        <div className="px-[20px] md:px-[28px] py-[18px] md:py-[20px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal">
            ბოლო მხარდაჭერა
          </h2>
        </div>

        {/* Mobile stacked cards */}
        <div className="md:hidden flex flex-col divide-y divide-[#e6d3b8] border-t border-[#e6d3b8]">
          {supporters.map((s) => (
            <div key={s.id} className="px-[20px] py-[16px] flex flex-col gap-[8px]">
              <div className="flex items-center justify-between gap-[10px]">
                <span className="font-bold text-[#2b1b14] text-[16px] truncate">{s.name}</span>
                <span className="inline-flex bg-[#e3f2e7] text-[#3f7d4e] font-bold text-[12px] px-[10px] py-[3px] rounded-[999px] whitespace-nowrap shrink-0">
                  {s.status}
                </span>
              </div>
              <div className="text-[14px] font-bold text-[#c8312b]">{s.count} ხინკალი</div>
              {s.message && <p className="m-0 text-[14px] text-[#7a675b] leading-snug">{s.message}</p>}
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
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
      </div>

      <QuickGoalModal
        open={quickGoalOpen}
        onClose={() => setQuickGoalOpen(false)}
        defaultIsPrimary={!profile?.weeklyGoal}
        onCreated={async (_goals, created) => {
          await refreshDashboard();
          const origin =
            typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
          if (created && profile?.slug && profile?.overlayKey) {
            setLastCreatedGoalUrl(
              `${origin}/overlay/${profile.slug}/goal/${created.id}?key=${profile.overlayKey}`,
            );
          } else {
            setLastCreatedGoalUrl(null);
          }
          setToast(
            created ? `მიზანი „${created.title}“ შეიქმნა!` : 'ახალი მიზანი შეიქმნა!',
          );
        }}
      />
    </SidebarShell>
  );
}
