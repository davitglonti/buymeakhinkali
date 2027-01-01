import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { SubNavTabs, SUPPORTERS_SUB_TABS } from '../components/SubNavTabs';
import { getDashboardNav } from '../constants/dashboardNav';
import { SkeletonBlock } from '../components/Skeleton';
import { TopDonorsCard } from '../components/TopDonorsCard';
import { EmptySupportersState } from '../components/EmptySupportersState';
import { renderMessageWithEmojis } from '../utils/brandEmojis';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

export function SupportersPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [savingReply, setSavingReply] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
  }, [user, authLoading, navigate, refreshDashboard]);

  const supporters = dashboard?.supporters ?? [];
  const filtered = supporters.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.message.toLowerCase().includes(q);
  });

  const totalKhinkali = supporters.reduce((sum, s) => sum + s.count, 0);
  const totalGel = supporters.reduce((sum, s) => sum + s.amountGel, 0);

  const sidebarItems = getDashboardNav('/dashboard/supporters');

  const handleSaveReply = async (supportId: string) => {
    setSavingReply(true);
    try {
      await api.replyToSupport(supportId, replyDraft);
      await refreshDashboard();
      setReplyingId(null);
      setReplyDraft('');
    } finally {
      setSavingReply(false);
    }
  };

  const handleCancelMember = async (memberId: string) => {
    await api.cancelMembership(memberId);
    await refreshDashboard();
  };

  const members = dashboard?.members ?? [];

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-[16px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            მხარდამჭერები
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
            ყველა მიღებული მხარდაჭერა და შეტყობინება.
          </p>
        </div>

        {dashboard?.creator.slug && (
          <Link
            to={`/${dashboard.creator.slug}`}
            className="inline-flex items-center justify-center rounded-[999px] bg-white border border-[#d9c3a5] px-[22px] py-[12px] text-[15px] font-bold text-[#2b1b14] hover:bg-[#fffdf9] no-underline whitespace-nowrap"
          >
            საჯარო გვერდის ნახვა ↗
          </Link>
        )}
      </div>

      <SubNavTabs tabs={SUPPORTERS_SUB_TABS} />

      {!dashboard ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px]">
          <SkeletonBlock className="h-[112px]" />
          <SkeletonBlock className="h-[112px]" />
          <SkeletonBlock className="h-[112px]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[6px]">
            <span className="text-[15px] text-[#7a675b]">სულ მხარდაჭერა</span>
            <span className="font-black text-[36px] text-[#2b1b14]">{supporters.length}</span>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[6px]">
            <span className="text-[15px] text-[#7a675b]">მიღებული ხინკალი</span>
            <span className="font-black text-[36px] text-[#2b1b14]">{totalKhinkali}</span>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[24px] flex flex-col gap-[6px]">
            <span className="text-[15px] text-[#7a675b]">ჯამური თანხა</span>
            <span className="font-black text-[36px] text-[#c8312b]">{totalGel} ₾</span>
          </div>
        </div>
      )}

      {dashboard && (dashboard.topDonors?.length ?? 0) > 0 && (
        <TopDonorsCard donors={dashboard.topDonors} limit={5} />
      )}

      {/* Khinkali Club Members Card */}
      {dashboard && (
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-hidden w-full">
          <div className="px-[20px] md:px-[28px] py-[18px] md:py-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-[8px]">
            <div>
              <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                👑 ხინკლის კლუბის წევრები ({dashboard.stats.activeMembersCount ?? 0})
              </h2>
              <p className="m-0 text-[#7a675b] text-[14px] mt-[2px]">
                ყოველთვიური სტაბილური შემოსავალი:{' '}
                <strong className="text-[#c8312b]">
                  {dashboard.stats.monthlyRecurringGel ?? 0} ₾ / თვე
                </strong>
              </p>
            </div>
          </div>

          {members.length === 0 ? (
            <div className="px-[20px] md:px-[28px] pb-[24px] text-[#7a675b] text-[14px]">
              ჯერ კლუბის წევრები არ გყავს — როცა მხარდამჭერი „ხინკლის კლუბში“ გაწევრიანდება, აქ
              გამოჩნდება.
            </div>
          ) : (
            <>
              {/* Mobile stacked cards */}
              <div className="md:hidden flex flex-col divide-y divide-[#e6d3b8] border-t border-[#e6d3b8]">
                {members.map((m) => (
                  <div key={m.id} className="px-[20px] py-[14px] flex flex-col gap-[8px]">
                    <div className="flex items-center justify-between gap-[10px]">
                      <span className="font-bold text-[#2b1b14] text-[15px] truncate">👑 {m.name}</span>
                      <span className="font-bold text-[#c8312b] text-[15px] whitespace-nowrap">{m.monthlyGel} ₾</span>
                    </div>
                    <div className="flex items-center justify-between gap-[10px] text-[13px] text-[#7a675b]">
                      <span className="truncate">{m.tierTitle}</span>
                      {m.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleCancelMember(m.id)}
                          className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] font-bold text-[12px] px-[10px] py-[4px] shrink-0"
                        >
                          აქტიური · გაუქმება
                        </button>
                      ) : (
                        <span className="rounded-[999px] bg-[#fdecea] text-[#c8312b] font-bold text-[12px] px-[10px] py-[4px] shrink-0">
                          გაუქმებული
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] text-[#7a675b] truncate">{m.email}</span>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <div className="min-w-[680px]">
                  <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
                    <div className="w-[180px] shrink-0">წევრი</div>
                    <div className="w-[160px] shrink-0">პაკეტი</div>
                    <div className="w-[110px] shrink-0">თვეში</div>
                    <div className="flex-1 min-w-0">ელფოსტა</div>
                    <div className="w-[140px] shrink-0">სტატუსი</div>
                  </div>
                  {members.map((m) => (
                    <div key={m.id}>
                      <div className="bg-[#e6d3b8] h-px w-full" />
                      <div className="flex gap-[16px] items-center px-[28px] py-[14px]">
                        <div className="w-[180px] shrink-0 font-bold text-[#2b1b14] text-[15px]">
                          👑 {m.name}
                        </div>
                        <div className="w-[160px] shrink-0 text-[#2b1b14] text-[15px]">
                          {m.tierTitle}
                        </div>
                        <div className="w-[110px] shrink-0 font-bold text-[#c8312b] text-[15px]">
                          {m.monthlyGel} ₾
                        </div>
                        <div className="flex-1 min-w-0 text-[#7a675b] text-[14px] truncate">
                          {m.email}
                        </div>
                        <div className="w-[140px] shrink-0 flex items-center gap-[8px]">
                          {m.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => handleCancelMember(m.id)}
                              className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] hover:bg-[#fdecea] hover:text-[#c8312b] font-bold text-[12px] px-[12px] py-[5px] transition-colors"
                              title="დააჭირე გასაუქმებლად"
                            >
                              აქტიური · გაუქმება
                            </button>
                          ) : (
                            <span className="rounded-[999px] bg-[#fdecea] text-[#c8312b] font-bold text-[12px] px-[12px] py-[5px]">
                              გაუქმებული
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {dashboard && supporters.length === 0 ? (
        <EmptySupportersState
          pageUrl={
            dashboard.creator.slug
              ? `${window.location.origin}/${dashboard.creator.slug}`
              : undefined
          }
        />
      ) : (
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] overflow-hidden w-full">
        <div className="px-[20px] md:px-[28px] py-[18px] md:py-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">მხარდამჭერების სია</h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ძებნა სახელით ან შეტყობინებით..."
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[999px] px-[18px] py-[10px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b] w-full sm:w-[280px]"
          />
        </div>

        {/* Mobile stacked cards */}
        <div className="md:hidden flex flex-col divide-y divide-[#e6d3b8] border-t border-[#e6d3b8]">
          {filtered.map((s) => (
            <div key={s.id} className="px-[20px] py-[16px] flex flex-col gap-[8px]">
              <div className="flex items-center justify-between gap-[10px]">
                <span className="font-bold text-[#2b1b14] text-[16px] truncate">{s.name}</span>
                <span className="font-black text-[#c8312b] text-[15px] whitespace-nowrap">{s.amountGel} ₾</span>
              </div>
              <div className="text-[13px] font-bold text-[#7a675b]">{s.count} ხინკალი</div>
              {s.message && <p className="m-0 text-[14px] text-[#2b1b14] leading-snug">{renderMessageWithEmojis(s.message, 20)}</p>}
              {s.creatorReply && replyingId !== s.id && (
                <div className="rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[8px] text-[13px] text-[#2b1b14]">
                  <strong className="text-[#c8312b]">შენი პასუხი:</strong> {s.creatorReply}
                </div>
              )}
              <div className="pt-[2px]">
                <button
                  type="button"
                  onClick={() => {
                    setReplyingId(replyingId === s.id ? null : s.id);
                    setReplyDraft(s.creatorReply || '');
                  }}
                  className="rounded-[999px] bg-[#fbe9cf] text-[#c8312b] font-bold text-[12px] px-[14px] py-[6px]"
                >
                  {s.creatorReply ? 'პასუხის შეცვლა' : 'უპასუხე'}
                </button>
              </div>
              {replyingId === s.id && (
                <div className="flex flex-col sm:flex-row gap-[8px] pt-[4px]">
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="დაწერე საჯარო პასუხი..."
                    className="flex-1 bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[10px] text-[14px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                  <button
                    type="button"
                    disabled={savingReply}
                    onClick={() => handleSaveReply(s.id)}
                    className="rounded-[999px] bg-[#c8312b] text-white font-bold text-[14px] px-[18px] py-[10px]"
                  >
                    {savingReply ? '...' : 'გაგზავნა'}
                  </button>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-[20px] py-[28px] text-center text-[#7a675b] text-[15px]">
              მხარდამჭერები ვერ მოიძებნა.
            </div>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="bg-[#fffdf9] flex gap-[16px] px-[28px] py-[12px] text-[13px] font-bold text-[#7a675b]">
              <div className="w-[180px] shrink-0">მხარდამჭერი</div>
              <div className="w-[120px] shrink-0">ხინკალი</div>
              <div className="w-[100px] shrink-0">თანხა</div>
              <div className="flex-1 min-w-0">შეტყობინება</div>
              <div className="w-[120px] shrink-0">სტატუსი</div>
            </div>

            {filtered.map((s) => (
              <div key={s.id}>
                <div className="bg-[#e6d3b8] h-px w-full" />
                <div className="flex flex-col gap-[10px] px-[28px] py-[18px]">
                  <div className="flex gap-[16px] items-center">
                    <div className="w-[180px] shrink-0 font-bold text-[#2b1b14] text-[16px]">
                      {s.name}
                    </div>
                    <div className="w-[120px] shrink-0 text-[#2b1b14] text-[16px]">
                      {s.count} ხინკალი
                    </div>
                    <div className="w-[100px] shrink-0 font-bold text-[#c8312b] text-[16px]">
                      {s.amountGel} ₾
                    </div>
                    <div className="flex-1 min-w-0 text-[#7a675b] text-[16px]">{renderMessageWithEmojis(s.message, 20)}</div>
                    <div className="w-[140px] shrink-0 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingId(replyingId === s.id ? null : s.id);
                          setReplyDraft(s.creatorReply || '');
                        }}
                        className="rounded-[999px] bg-[#fbe9cf] text-[#c8312b] font-bold text-[13px] px-[14px] py-[6px] whitespace-nowrap hover:bg-[#c8312b] hover:text-white transition-colors"
                      >
                        {s.creatorReply ? 'პასუხის შეცვლა' : 'უპასუხე'}
                      </button>
                    </div>
                  </div>

                  {s.creatorReply && replyingId !== s.id && (
                    <div className="ml-[16px] rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[14px] py-[8px] text-[14px] text-[#2b1b14]">
                      <strong className="text-[#c8312b]">შენი პასუხი:</strong> {s.creatorReply}
                    </div>
                  )}

                  {replyingId === s.id && (
                    <div className="flex gap-[8px] items-center pt-[4px]">
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="დაწერე საჯარო პასუხი დონატორისთვის..."
                        className="flex-1 bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[10px] text-[14px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                      />
                      <button
                        type="button"
                        disabled={savingReply}
                        onClick={() => handleSaveReply(s.id)}
                        className="rounded-[999px] bg-[#c8312b] text-white font-bold text-[14px] px-[18px] py-[10px] whitespace-nowrap"
                      >
                        {savingReply ? '...' : 'გაგზავნა'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="px-[28px] py-[32px] text-center text-[#7a675b] text-[15px]">
                მხარდამჭერები ვერ მოიძებნა.
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </SidebarShell>
  );
}
