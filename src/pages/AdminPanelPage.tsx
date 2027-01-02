import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { SkeletonBlock } from '../components/Skeleton';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { ConfirmModal } from '../components/ConfirmModal';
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
            <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
              <div className="px-[28px] py-[20px] flex items-center justify-between">
                <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                  გატანის მოთხოვნები
                </h2>
                <span className="text-[13px] font-bold text-[#7a675b]">
                  სულ: {data.requests.length}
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

                {data.requests.map((req) => (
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
                            onClick={() => handleCopyIban(req.id, req.iban)}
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
                              onClick={() => handleApprove(req.id)}
                              disabled={busyId === req.id}
                              className="px-[16px] py-[8px] text-[13px]"
                            >
                              დამტკიცება
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() => handleReject(req.id)}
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
          )}

          {/* AUTHORS MANAGEMENT TAB */}
          {activeTab === 'authors' && (
            <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
              <div className="px-[28px] py-[20px]">
                <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                  რეგისტრირებული ავტორები ({filteredAuthors.length})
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
                {filteredAuthors.map((a) => (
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
                          onClick={() => handleToggleVerify(a.id)}
                          className="rounded-[999px] bg-[#fbe9cf] text-[#2b1b14] font-bold text-[12px] px-[12px] py-[6px] hover:bg-[#f2a93b] hover:text-white transition-colors"
                        >
                          {a.verified ? '✓ მოხსნა' : 'ვერიფიკაცია ✓'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => handleToggleSuspend(a.id)}
                          className="rounded-[999px] bg-white border border-[#d9c3a5] text-[#2b1b14] font-bold text-[12px] px-[12px] py-[6px] hover:border-[#c8312b]"
                        >
                          {a.suspended ? 'განბლოკვა' : 'დაბლოკვა'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => handleDeleteCreator(a.id, a.name)}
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
          )}

          {/* ALL PAYMENTS / DONATIONS TAB */}
          {(activeTab === 'payments' || activeTab === 'overview') && (
            <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-x-auto w-full">
              <div className="px-[28px] py-[20px]">
                <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                  ბოლო დონაციები ({filteredSupports.length})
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
                {filteredSupports.slice(0, activeTab === 'overview' ? 8 : 60).map((s) => (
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
          )}

          {/* MODERATION TAB */}
          {activeTab === 'moderation' && (
            <div className="flex flex-col gap-[24px] w-full">
              {(data?.disputedGreetings?.length ?? 0) > 0 && (
                <div className="bg-white border-2 border-[#c8312b]/40 rounded-[24px] p-[24px] flex flex-col gap-[14px]">
                  <h2 className="m-0 font-bold text-[#c8312b] text-[20px]">
                    ⚠ გასაჩივრებული სადღეგრძელოები ({data?.disputedGreetings.length})
                  </h2>
                  {data?.disputedGreetings.map((g) => (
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
                          onClick={() => handleResolveDispute(g.id, 'confirm')}
                          className="px-[14px] py-[8px] text-[13px]"
                        >
                          ✓ ავტორს ჩარიცხვა
                        </Button>
                        <Button
                          variant="primary"
                          disabled={busyId === g.id}
                          onClick={() => handleResolveDispute(g.id, 'refund')}
                          className="px-[14px] py-[8px] text-[13px]"
                        >
                          ✕ მყიდველს დაბრუნება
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
                  {filteredSupports.map((s) => (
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
                            onClick={() => handleToggleSupport(s.id, s.hidden)}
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
          )}

          {/* ADMIN SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-[24px] items-start w-full">
              {/* Real Platform Settings */}
              <form
                onSubmit={handleSavePlatformSettings}
                className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px]"
              >
                <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                  პლატფორმის რეალური პარამეტრები
                </h2>

                <div className="flex flex-col gap-[6px]">
                  <label className="font-bold text-[#2b1b14] text-[14px]">
                    პლატფორმის საკომისიო (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={50}
                    required
                    value={commissionPct}
                    onChange={(e) => setCommissionPct(e.target.value)}
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                </div>

                <div className="flex flex-col gap-[6px]">
                  <label className="font-bold text-[#2b1b14] text-[14px]">
                    მინიმალური გასატანი თანხა (₾)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={minPayoutGel}
                    onChange={(e) => setMinPayoutGel(e.target.value)}
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                </div>

                <div className="flex flex-col gap-[6px]">
                  <label className="font-bold text-[#2b1b14] text-[14px]">
                    ახალი ავტორის საბაზისო ხინკლის ფასი (₾)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={defaultPrice}
                    onChange={(e) => setDefaultPrice(e.target.value)}
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                </div>

                <div className="flex flex-col gap-[6px]">
                  <label className="font-bold text-[#2b1b14] text-[14px]">
                    მხარდაჭერის ელფოსტა
                  </label>
                  <input
                    type="email"
                    required
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                </div>

                <div className="pt-[4px]">
                  <Button type="submit" disabled={savingPlatform}>
                    {savingPlatform ? 'ინახება...' : 'პარამეტრების შენახვა'}
                  </Button>
                </div>
              </form>

              <div className="flex flex-col gap-[24px]">
                {/* Admin Password */}
                <form
                  onSubmit={handleChangePassword}
                  className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px]"
                >
                  <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                    ადმინის პაროლის შეცვლა
                  </h2>

                  <div className="flex flex-col gap-[6px]">
                    <label className="font-bold text-[#2b1b14] text-[14px]">მიმდინარე პაროლი</label>
                    <input
                      type="password"
                      required
                      value={curPass}
                      onChange={(e) => setCurPass(e.target.value)}
                      placeholder="••••••••"
                      className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                    />
                  </div>

                  <div className="flex flex-col gap-[6px]">
                    <label className="font-bold text-[#2b1b14] text-[14px]">ახალი პაროლი</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="მინიმუმ 6 სიმბოლო"
                      className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                    />
                  </div>

                  <div className="pt-[4px]">
                    <Button type="submit" variant="secondary" disabled={savingPass}>
                      {savingPass ? 'იცვლება...' : 'პაროლის განახლება'}
                    </Button>
                  </div>
                </form>

                {/* Demo data cleanup */}
                <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[12px] items-start">
                  <h2 className="m-0 font-bold text-[#2b1b14] text-[18px]">
                    სატესტო მონაცემების გასუფთავება
                  </h2>
                  <p className="m-0 text-[#7a675b] text-[14px] leading-[22px]">
                    შლის საწყის სატესტო ავტორებს (ნიკა, ანა, ლუკა, სოფო) და ტოვებს მხოლოდ შენს
                    ადმინს და რეალურ დარეგისტრირებულ მომხმარებლებს.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={cleaningDemo}
                    onClick={handleCleanupDemo}
                  >
                    {cleaningDemo ? 'იშლება...' : 'სატესტო ავტორების წაშლა'}
                  </Button>
                </div>
              </div>
            </div>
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
