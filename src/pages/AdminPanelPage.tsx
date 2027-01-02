import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { SkeletonBlock } from '../components/Skeleton';
import { ConfirmModal } from '../components/ConfirmModal';
import { AdminPayoutsTab } from '../components/admin/AdminPayoutsTab';
import { AdminAuthorsTab } from '../components/admin/AdminAuthorsTab';
import { AdminPaymentsTab } from '../components/admin/AdminPaymentsTab';
import { AdminModerationTab } from '../components/admin/AdminModerationTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { useApp } from '../context/AppContext';
import { api, ApiError, type ApiAdminOverview } from '../lib/api';

type AdminTab = 'overview' | 'authors' | 'payments' | 'payouts' | 'moderation' | 'settings';

export function AdminPanelPage() {
  const { user, authLoading, refreshAuth } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: AdminTab =
    rawTab === 'overview' ||
    rawTab === 'authors' ||
    rawTab === 'payments' ||
    rawTab === 'payouts' ||
    rawTab === 'moderation' ||
    rawTab === 'settings'
      ? rawTab
      : 'overview';

  const [data, setData] = useState<ApiAdminOverview | null>(null);
  const [needsAdminAuth, setNeedsAdminAuth] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [copiedIbanId, setCopiedIbanId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<
    | { kind: 'cleanupDemo' }
    | { kind: 'deleteCreator'; id: string; name: string }
    | null
  >(null);

  // Admin login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Admin password change state
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Real platform settings state
  const [commissionPct, setCommissionPct] = useState('5');
  const [minPayoutGel, setMinPayoutGel] = useState('20');
  const [defaultPrice, setDefaultPrice] = useState('1');
  const [supportEmail, setSupportEmail] = useState('');
  const [savingPlatform, setSavingPlatform] = useState(false);
  const [cleaningDemo, setCleaningDemo] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.getAdminOverview();
      setData(res);
      if (res.settings) {
        setCommissionPct(String(res.settings.commissionPercent));
        setMinPayoutGel(String(res.settings.minPayoutGel));
        setDefaultPrice(String(res.settings.defaultKhinkaliPrice));
        setSupportEmail(res.settings.supportEmail);
      }
      setNeedsAdminAuth(false);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setNeedsAdminAuth(true);
      }
    }
  }, []);

  useEffect(() => {
    document.title = 'ადმინ-პანელი — BuyMeAKhinkali';
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login&next=/admin', { replace: true });
      return;
    }
    loadOverview();
  }, [authLoading, user, navigate, loadOverview]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setError(null);
    try {
      const res = await api.login({ email: loginEmail, password: loginPassword });
      if (res.user.role !== 'admin') {
        setError('ამ ანგარიშს არ აქვს ადმინისტრატორის უფლება.');
        return;
      }
      await refreshAuth();
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შესვლა ვერ მოხერხდა');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlatform(true);
    setError(null);
    try {
      await api.updatePlatformSettings({
        commissionPercent: Number(commissionPct) || 0,
        minPayoutGel: Math.max(1, parseInt(minPayoutGel, 10) || 20),
        defaultKhinkaliPrice: Math.max(1, parseInt(defaultPrice, 10) || 1),
        supportEmail: supportEmail.trim(),
      });
      await loadOverview();
      showToast('პლატფორმის პარამეტრები შენახულია.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSavingPlatform(false);
    }
  };

  const handleCleanupDemo = () => {
    setConfirmState({ kind: 'cleanupDemo' });
  };

  const executeCleanupDemo = async () => {
    setCleaningDemo(true);
    try {
      const res = await api.cleanupDemoData();
      await loadOverview();
      setConfirmState(null);
      showToast(`წაიშალა ${res.deletedCount} სატესტო ანგარიში.`);
    } finally {
      setCleaningDemo(false);
    }
  };

  const handleApprove = async (id: string) => {
    setBusyId(id);
    try {
      await api.approvePayout(id);
      await loadOverview();
      showToast('გადარიცხვა დამტკიცდა.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    setBusyId(id);
    try {
      await api.rejectPayout(id);
      await loadOverview();
      showToast('მოთხოვნა უარყოფილია — თანხა დაუბრუნდა ავტორის ბალანსს.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerify = async (id: string) => {
    setBusyId(id);
    try {
      await api.toggleVerifyCreator(id);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSuspend = async (id: string) => {
    setBusyId(id);
    try {
      await api.toggleSuspendCreator(id);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCreator = (id: string, name: string) => {
    setConfirmState({ kind: 'deleteCreator', id, name });
  };

  const executeDeleteCreator = async (id: string, name: string) => {
    setBusyId(id);
    try {
      await api.deleteCreator(id);
      await loadOverview();
      setConfirmState(null);
      showToast(`ავტორი „${name}“ წაიშალა.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSupport = async (id: string, hidden: boolean) => {
    setBusyId(id);
    try {
      if (hidden) {
        await api.restoreSupport(id);
      } else {
        await api.hideSupport(id);
      }
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyIban = async (id: string, iban: string) => {
    try {
      await navigator.clipboard.writeText(iban);
    } catch {
      // Ignore
    }
    setCopiedIbanId(id);
    setTimeout(() => setCopiedIbanId(null), 2000);
  };

  const handleResolveDispute = async (id: string, action: 'confirm' | 'refund') => {
    setBusyId(id);
    setError(null);
    try {
      await api.resolveDisputedGreeting(id, action);
      await loadOverview();
      showToast(
        action === 'confirm'
          ? 'დავა გადაწყდა ავტორის სასარგებლოდ — თანხა ბალანსზე ჩაირიცხა.'
          : 'დავა გადაწყდა მყიდველის სასარგებლოდ — შეკვეთა გაუქმდა.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'მოქმედება ვერ შესრულდა');
    } finally {
      setBusyId(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    setError(null);
    try {
      await api.changeAdminPassword({ currentPassword: curPass, newPassword: newPass });
      setCurPass('');
      setNewPass('');
      showToast('ადმინის პაროლი წარმატებით შეიცვალა.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'პაროლის შეცვლა ვერ მოხერხდა');
    } finally {
      setSavingPass(false);
    }
  };

  const sidebarItems = [
    { label: 'მიმოხილვა', to: '/admin?tab=overview', active: activeTab === 'overview', group: 'მართვა', icon: 'home' as const },
    { label: 'ავტორები', to: '/admin?tab=authors', active: activeTab === 'authors', group: 'მართვა', icon: 'users' as const },
    { label: 'მოდერაცია', to: '/admin?tab=moderation', active: activeTab === 'moderation', group: 'მართვა', icon: 'shield' as const },
    { label: 'გადახდები', to: '/admin?tab=payments', active: activeTab === 'payments', group: 'ფინანსები', icon: 'chart' as const },
    { label: 'გადარიცხვები', to: '/admin?tab=payouts', active: activeTab === 'payouts', group: 'ფინანსები', icon: 'wallet' as const },
    { label: 'პარამეტრები', to: '/admin?tab=settings', active: activeTab === 'settings', group: 'სისტემა', icon: 'settings' as const },
  ];

  const headerCopy: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: { title: 'ადმინ-მიმოხილვა', subtitle: 'პლატფორმის სრული სტატისტიკა და სწრაფი მართვა.' },
    authors: { title: 'ავტორების მართვა', subtitle: 'ვერიფიკაცია, დაბლოკვა და ანგარიშების კონტროლი.' },
    payments: { title: 'ყველა გადახდა', subtitle: 'პლატფორმაზე შემოსული დონაციების ისტორია.' },
    payouts: { title: 'გადარიცხვები', subtitle: 'ავტორების გატანის მოთხოვნები და IBAN-ები.' },
    moderation: { title: 'მოდერაცია', subtitle: 'დონატორების შეტყობინებების დამალვა და აღდგენა.' },
    settings: { title: 'ადმინის პარამეტრები', subtitle: 'ადმინისტრატორის ანგარიშის უსაფრთხოება.' },
  };

  const q = search.trim().toLowerCase();
  const filteredAuthors = (data?.authors ?? []).filter(
    (a) =>
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.slug.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q)
  );
  const filteredSupports = (data?.supports ?? []).filter(
    (s) =>
      !q ||
      s.supporterName.toLowerCase().includes(q) ||
      s.creatorName.toLowerCase().includes(q) ||
      s.message.toLowerCase().includes(q)
  );

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            {headerCopy[activeTab].title}
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
            {headerCopy[activeTab].subtitle}
          </p>
        </div>

        {!needsAdminAuth && (activeTab === 'authors' || activeTab === 'payments' || activeTab === 'moderation') && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ძებნა..."
            className="bg-white border border-[#e6d3b8] rounded-[999px] px-[18px] py-[10px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b] sm:w-[240px]"
          />
        )}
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

      {needsAdminAuth ? (
        <form
          onSubmit={handleAdminLogin}
          className="bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] flex flex-col gap-[16px] max-w-[480px]"
        >
          <h2 className="m-0 font-bold text-[#2b1b14] text-[22px]">ადმინისტრატორის შესვლა</h2>
          <p className="m-0 text-[#7a675b] text-[14px] leading-[22px]">
            შეიყვანე ადმინისტრატორის ელფოსტა და პაროლი.
          </p>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">ელფოსტა</label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">პაროლი</label>
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <Button type="submit" fullWidth disabled={loggingIn}>
            {loggingIn ? 'შესვლა...' : 'შესვლა ადმინ-პანელში'}
          </Button>
        </form>
      ) : !data ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-[20px]">
          <SkeletonBlock className="h-[124px]" />
          <SkeletonBlock className="h-[124px]" />
          <SkeletonBlock className="h-[124px]" />
          <SkeletonBlock className="h-[124px]" />
        </div>
      ) : (
        <>
          {/* KPI Stats Row */}
          {activeTab !== 'settings' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[16px] w-full">
              <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[22px] flex flex-col gap-[6px]">
                <span className="text-[14px] text-[#7a675b]">რეგისტრირებული ავტორები</span>
                <span className="font-black text-[36px] leading-normal text-[#2b1b14]">
                  {data.stats.authorsCount}
                </span>
              </div>

              <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[22px] flex flex-col gap-[6px]">
                <span className="text-[14px] text-[#7a675b]">ამ თვის ბრუნვა</span>
                <span className="font-black text-[36px] leading-normal text-[#2b1b14]">
                  {data.stats.monthlyTurnoverGel} ₾
                </span>
              </div>

              <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[22px] flex flex-col gap-[6px]">
                <span className="text-[14px] text-[#7a675b]">
                  პლატფორმის საკომისიო ({data.settings?.commissionPercent ?? 5}%)
                </span>
                <span className="font-black text-[36px] leading-normal text-[#3f7d4e]">
                  {data.stats.platformFeeGel} ₾
                </span>
              </div>

              <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[22px] flex flex-col gap-[6px]">
                <span className="text-[14px] text-[#7a675b]">მოლოდინში გატანა</span>
                <span className="font-black text-[36px] leading-normal text-[#c8312b]">
                  {data.stats.pendingCount} ({data.stats.pendingGel} ₾)
                </span>
              </div>
            </div>
          )}

          {/* OVERVIEW + PAYOUTS TABLE */}
          {(activeTab === 'overview' || activeTab === 'payouts') && (
            <AdminPayoutsTab
              requests={data.requests}
              copiedIbanId={copiedIbanId}
              busyId={busyId}
              onCopyIban={handleCopyIban}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          )}

          {/* AUTHORS MANAGEMENT TAB */}
          {activeTab === 'authors' && (
            <AdminAuthorsTab
              authors={filteredAuthors}
              busyId={busyId}
              onToggleVerify={handleToggleVerify}
              onToggleSuspend={handleToggleSuspend}
              onDeleteCreator={handleDeleteCreator}
            />
          )}

          {/* ALL PAYMENTS / DONATIONS TAB */}
          {(activeTab === 'payments' || activeTab === 'overview') && (
            <AdminPaymentsTab
              supports={filteredSupports}
              limit={activeTab === 'overview' ? 8 : 60}
            />
          )}

          {/* MODERATION TAB */}
          {activeTab === 'moderation' && (
            <AdminModerationTab
              disputedGreetings={data?.disputedGreetings ?? []}
              supports={filteredSupports}
              busyId={busyId}
              onResolveDispute={handleResolveDispute}
              onToggleSupport={handleToggleSupport}
            />
          )}

          {/* ADMIN SETTINGS TAB */}
          {activeTab === 'settings' && (
            <AdminSettingsTab
              commissionPct={commissionPct}
              onCommissionPctChange={setCommissionPct}
              minPayoutGel={minPayoutGel}
              onMinPayoutGelChange={setMinPayoutGel}
              defaultPrice={defaultPrice}
              onDefaultPriceChange={setDefaultPrice}
              supportEmail={supportEmail}
              onSupportEmailChange={setSupportEmail}
              savingPlatform={savingPlatform}
              onSavePlatformSettings={handleSavePlatformSettings}
              curPass={curPass}
              onCurPassChange={setCurPass}
              newPass={newPass}
              onNewPassChange={setNewPass}
              savingPass={savingPass}
              onChangePassword={handleChangePassword}
              cleaningDemo={cleaningDemo}
              onCleanupDemo={handleCleanupDemo}
            />
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={
          confirmState?.kind === 'cleanupDemo'
            ? 'სატესტო მონაცემების წაშლა'
            : 'ავტორის წაშლა'
        }
        description={
          confirmState?.kind === 'cleanupDemo'
            ? 'წაიშლება სატესტო ავტორები (ნიკა, ანა, ლუკა, სოფო) და მათი სატესტო ჩანაწერები.'
            : confirmState?.kind === 'deleteCreator'
              ? `დარწმუნებული ხარ, რომ გინდა წაშალო ავტორი „${confirmState.name}“?`
              : ''
        }
        confirmLabel="წაშლა"
        busy={
          confirmState?.kind === 'cleanupDemo'
            ? cleaningDemo
            : Boolean(confirmState?.kind === 'deleteCreator' && busyId === confirmState.id)
        }
        onConfirm={() => {
          if (confirmState?.kind === 'cleanupDemo') {
            executeCleanupDemo();
          } else if (confirmState?.kind === 'deleteCreator') {
            executeDeleteCreator(confirmState.id, confirmState.name);
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </SidebarShell>
  );
}
