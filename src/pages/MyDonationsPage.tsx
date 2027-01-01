import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { LinkButton } from '../components/Button';
import { ConfirmModal } from '../components/ConfirmModal';
import { SkeletonBlock } from '../components/Skeleton';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { GifBadge } from '../components/GifBadge';
import { renderMessageWithEmojis } from '../utils/brandEmojis';
import { CLUB_TIER_META, getClubTierLevel } from '../utils/clubTier';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

type SentData = Awaited<ReturnType<typeof api.getSentDonations>>;
type SentMembership = SentData['memberships'][number];

export function MyDonationsPage() {
  const { user, authLoading, dashboard } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState<SentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [clubTab, setClubTab] = useState<'active' | 'cancelled'>('active');
  const [cancelTarget, setCancelTarget] = useState<SentMembership | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    document.title = 'ჩემი დონაციები და VIP — BuyMeAKhinkali';
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    setLoading(true);
    api
      .getSentDonations()
      .then((res) => {
        setData(res);
        const hasActive = res.memberships.some((m) => m.status === 'active');
        if (!hasActive && res.memberships.length > 0) {
          setClubTab('cancelled');
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'მონაცემების ჩატვირთვა ვერ მოხერხდა'))
      .finally(() => setLoading(false));
  }, [user, authLoading, navigate]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleCancelMembership = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setError(null);
    try {
      await api.cancelMembership(cancelTarget.id);
      setData((prev) => {
        if (!prev) return prev;
        const nextMemberships = prev.memberships.map((m) =>
          m.id === cancelTarget.id ? { ...m, status: 'cancelled' as const } : m
        );
        return {
          ...prev,
          memberships: nextMemberships,
          totals: {
            ...prev.totals,
            activeMembershipsCount: nextMemberships.filter((m) => m.status === 'active').length,
          },
        };
      });
      showToast(`${cancelTarget.creatorName}-ს გამოწერა გაუქმდა.`);
      setCancelTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'გამოწერის გაუქმება ვერ მოხერხდა');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const sidebarItems = getDashboardNav('/dashboard/sent', dashboard?.creator);
  const totals = data?.totals;
  const donations = data?.donations ?? [];
  const memberships = data?.memberships ?? [];
  const activeMemberships = memberships.filter((m) => m.status === 'active');
  const cancelledMemberships = memberships.filter((m) => m.status === 'cancelled');
  const visibleMemberships = clubTab === 'active' ? activeMemberships : cancelledMemberships;

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[14px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            ჩემი დონაციები და VIP
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px] sm:text-[16px]">
            შენს მიერ სხვა ავტორებზე გაგზავნილი დონაციები და აქტიური კლუბები.
          </p>
        </div>

        <LinkButton to="/authors" variant="secondary">
          ავტორების ნახვა →
        </LinkButton>
      </div>

      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/25 text-[#c8312b] rounded-[18px] px-[18px] py-[12px] text-[14px] font-bold">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-[14px]">
          <SkeletonBlock className="h-[104px]" />
          <SkeletonBlock className="h-[104px]" />
          <SkeletonBlock className="h-[104px]" />
          <SkeletonBlock className="h-[104px]" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-[14px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] flex flex-col gap-[4px]">
            <span className="text-[13px] font-bold text-[#7a675b]">სულ გაცემული</span>
            <span className="font-black text-[#c8312b] text-[28px] leading-tight">
              {totals?.totalGel ?? 0} ₾
            </span>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] flex flex-col gap-[4px]">
            <span className="text-[13px] font-bold text-[#7a675b]">დონაციები</span>
            <span className="font-black text-[#2b1b14] text-[28px] leading-tight">
              {totals?.donationsCount ?? 0}
            </span>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] flex flex-col gap-[4px]">
            <span className="text-[13px] font-bold text-[#7a675b]">ავტორები</span>
            <span className="font-black text-[#2b1b14] text-[28px] leading-tight">
              {totals?.uniqueCreatorsCount ?? 0}
            </span>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] flex flex-col gap-[4px]">
            <span className="text-[13px] font-bold text-[#7a675b]">აქტიური კლუბები</span>
            <span className="font-black text-[#3f7d4e] text-[28px] leading-tight">
              {totals?.activeMembershipsCount ?? 0}
            </span>
          </div>
        </div>
      )}

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/30 text-[#2b1b14] rounded-[18px] px-[18px] py-[12px] text-[14px] font-bold">
          {toast}
        </div>
      )}

      {/* Active & Past Club Memberships */}
      {!loading && memberships.length > 0 && (
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] md:p-[24px] flex flex-col gap-[14px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[10px]">
            <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">
              ჩემი ხინკლის კლუბები და VIP გამოწერები
            </h2>
            <div className="inline-flex gap-[4px] bg-[#fff6e9] border border-[#e6d3b8] rounded-[999px] p-[4px] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setClubTab('active')}
                className={`rounded-[999px] px-[12px] py-[5px] text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  clubTab === 'active'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                }`}
              >
                აქტიური ({activeMemberships.length})
              </button>
              <button
                type="button"
                onClick={() => setClubTab('cancelled')}
                className={`rounded-[999px] px-[12px] py-[5px] text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  clubTab === 'cancelled'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                }`}
              >
                გაუქმებული ({cancelledMemberships.length})
              </button>
            </div>
          </div>

          {visibleMemberships.length === 0 ? (
            <div className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[20px] text-center text-[14px] text-[#7a675b]">
              {clubTab === 'active'
                ? 'ამჟამად აქტიური კლუბის/VIP გამოწერა არ გაქვს.'
                : 'გაუქმებული გამოწერები არ გაქვს.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[12px]">
              {visibleMemberships.map((m) => {
                const level =
                  getClubTierLevel({
                    tierId: m.tierId,
                    tierTitle: m.tierTitle,
                    monthlyGel: m.monthlyGel,
                    isClubMember: true,
                  }) || 'bronze';
                const meta = CLUB_TIER_META[level];
                const isActive = m.status === 'active';
                return (
                  <div
                    key={m.id}
                    className="flex flex-col gap-[10px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[16px]"
                  >
                    <div className="flex items-center justify-between gap-[8px]">
                      <span className={`inline-flex items-center rounded-[999px] px-[10px] py-[3px] text-[11px] font-black ${meta.badgeClass}`}>
                        {meta.badge}
                      </span>
                      <span
                        className={`rounded-[999px] px-[8px] py-[2px] text-[11px] font-bold ${
                          isActive
                            ? 'bg-[#e3f2e7] text-[#3f7d4e]'
                            : 'bg-[#fdecea] text-[#c8312b]'
                        }`}
                      >
                        {isActive ? 'აქტიური' : 'გაუქმებული'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-[10px]">
                      <Link
                        to={`/${m.creatorSlug}?mode=club`}
                        className="font-bold text-[#2b1b14] hover:text-[#c8312b] text-[15px] truncate no-underline"
                      >
                        {m.creatorName}
                      </Link>
                      <span className="font-black text-[#c8312b] text-[14px] whitespace-nowrap tabular-nums">
                        {m.monthlyGel} ₾/თვე
                      </span>
                    </div>
                    <span className="text-[12px] text-[#7a675b]">
                      {m.tierTitle} · {m.date}
                    </span>

                    <div className="flex flex-wrap items-center gap-[8px] pt-[4px] border-t border-[#e6d3b8]/60">
                      <Link
                        to={`/${m.creatorSlug}?mode=club`}
                        className="inline-flex items-center rounded-[999px] bg-white border border-[#e6d3b8] hover:border-[#c8312b]/50 px-[12px] py-[5px] text-[12px] font-bold text-[#2b1b14] no-underline"
                      >
                        {isActive ? 'გვერდი / Upgrade' : 'თავიდან გაწევრიანება'}
                      </Link>
                      {isActive && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(m)}
                          className="rounded-[999px] bg-transparent border border-[#e6d3b8] hover:border-[#c8312b]/60 px-[12px] py-[5px] text-[12px] font-bold text-[#7a675b] hover:text-[#c8312b] cursor-pointer"
                        >
                          გაუქმება
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sent Donations List */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-hidden w-full">
        <div className="px-[20px] md:px-[28px] py-[18px] md:py-[20px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            გაგზავნილი დონაციები
          </h2>
        </div>

        {loading ? (
          <div className="px-[20px] md:px-[28px] pb-[24px]">
            <SkeletonBlock className="h-[140px]" />
          </div>
        ) : donations.length === 0 ? (
          <div className="px-[20px] md:px-[28px] pb-[32px] pt-[12px] border-t border-[#e6d3b8] flex flex-col items-center text-center gap-[12px]">
            <img src="/assets/khinkali-card-120.svg" alt="" className="size-[76px] opacity-85" />
            <p className="m-0 font-bold text-[#2b1b14] text-[17px]">
              ჯერ დონაცია არ გაგიგზავნია
            </p>
            <p className="m-0 text-[14px] text-[#7a675b] max-w-[380px]">
              როცა ავტორიზებული გაუგზავნი ავტორს ხინკალს ან ქართული სუფრის კერძს, ყველა გადახდა აქ გამოჩნდება.
            </p>
            <LinkButton to="/authors">აირჩიე ავტორი →</LinkButton>
          </div>
        ) : (
          <>
            {/* Mobile stacked cards */}
            <div className="md:hidden flex flex-col divide-y divide-[#e6d3b8] border-t border-[#e6d3b8]">
              {donations.map((d) => (
                <div key={d.id} className="px-[20px] py-[16px] flex flex-col gap-[8px]">
                  <div className="flex items-center justify-between gap-[10px]">
                    <Link
                      to={`/${d.creatorSlug}`}
                      className="font-bold text-[#2b1b14] text-[15px] inline-flex items-center gap-[5px] no-underline hover:text-[#c8312b] truncate"
                    >
                      <span className="truncate">{d.creatorName}</span>
                      {d.creatorVerified && <VerifiedBadge size="sm" />}
                    </Link>
                    <span className="font-black text-[#c8312b] text-[15px] whitespace-nowrap">
                      {d.amountGel} ₾
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px] text-[#7a675b]">
                    <span>{d.tierLabel || `${d.khinkaliCount} ხინკალი`}</span>
                    <div className="flex items-center gap-[10px]">
                      <span>{d.date}</span>
                      {d.receiptCode && (
                        <Link
                          to={`/thank-you/${d.receiptCode}`}
                          className="font-bold text-[#c8312b] no-underline hover:underline"
                        >
                          ბარათი →
                        </Link>
                      )}
                    </div>
                  </div>
                  {d.message && <p className="m-0 text-[14px] text-[#2b1b14]">{renderMessageWithEmojis(d.message, 20)}</p>}
                  {d.gifUrl && (
                    <div className="pt-[2px]">
                      <GifBadge gifUrl={d.gifUrl} size="sm" />
                    </div>
                  )}
                  {d.creatorReply && (
                    <div className="rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[8px] text-[13px] text-[#2b1b14]">
                      <strong className="text-[#c8312b]">{d.creatorName}:</strong> {d.creatorReply}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
                  <div className="w-[190px] shrink-0">ავტორი</div>
                  <div className="w-[140px] shrink-0">რა გაიგზავნა</div>
                  <div className="w-[80px] shrink-0">თანხა</div>
                  <div className="flex-1 min-w-0">შეტყობინება</div>
                  <div className="w-[160px] shrink-0 text-right">თარიღი / ბარათი</div>
                </div>
                {donations.map((d) => (
                  <div key={d.id}>
                    <div className="bg-[#e6d3b8] h-px w-full" />
                    <div className="flex flex-col gap-[8px] px-[28px] py-[16px]">
                      <div className="flex gap-[16px] items-center">
                        <div className="w-[190px] shrink-0">
                          <Link
                            to={`/${d.creatorSlug}`}
                            className="font-bold text-[#2b1b14] text-[15px] inline-flex items-center gap-[6px] no-underline hover:text-[#c8312b]"
                          >
                            <span className="truncate">{d.creatorName}</span>
                            {d.creatorVerified && <VerifiedBadge size="sm" />}
                          </Link>
                        </div>
                        <div className="w-[140px] shrink-0 text-[#2b1b14] text-[14px] font-medium truncate">
                          {d.tierLabel || `${d.khinkaliCount} ხინკალი`}
                        </div>
                        <div className="w-[80px] shrink-0 font-black text-[#c8312b] text-[15px]">
                          {d.amountGel} ₾
                        </div>
                        <div className="flex-1 min-w-0 text-[#7a675b] text-[14px] flex items-center gap-[8px]">
                          <span className="truncate">{renderMessageWithEmojis(d.message, 20)}</span>
                          {d.gifUrl && <GifBadge gifUrl={d.gifUrl} size="sm" />}
                        </div>
                        <div className="w-[160px] shrink-0 flex items-center justify-end gap-[10px] text-[13px] text-[#7a675b] whitespace-nowrap">
                          <span>{d.date}</span>
                          {d.receiptCode && (
                            <Link
                              to={`/thank-you/${d.receiptCode}`}
                              className="inline-flex items-center rounded-[999px] bg-[#fdecea] text-[#c8312b] px-[10px] py-[3px] text-[12px] font-bold no-underline hover:bg-[#fbd7d3]"
                            >
                              ბარათი
                            </Link>
                          )}
                        </div>
                      </div>
                      {d.creatorReply && (
                        <div className="ml-[16px] rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[7px] text-[13px] text-[#2b1b14]">
                          <strong className="text-[#c8312b]">{d.creatorName}:</strong>{' '}
                          {d.creatorReply}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="გამოწერის გაუქმება?"
        description={
          cancelTarget
            ? `ნამდვილად გინდა ${cancelTarget.creatorName}-ს „${cancelTarget.tierTitle}“ (${cancelTarget.monthlyGel} ₾/თვე) გამოწერის გაუქმება? სტიკერები, PRO GIF-ები და ფასდაკლება ამ ავტორზე გაითიშება.`
            : ''
        }
        confirmLabel={cancelling ? 'უქმდება...' : 'დიახ, გაუქმება'}
        cancelLabel="დარჩენა"
        onConfirm={handleCancelMembership}
        onCancel={() => setCancelTarget(null)}
      />
    </SidebarShell>
  );
}
