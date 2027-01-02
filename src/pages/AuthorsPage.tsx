import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { SkeletonBlock } from '../components/Skeleton';
import { SupraIllustration } from '../components/SupraIllustration';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LiveBadge } from '../components/LiveBadge';
import { BrandEmoji } from '../utils/brandEmojis';
import { SUPRA_DISHES } from '../data/supraCatalog';
import { api, type ApiDirectoryCreator } from '../lib/api';

type AuthorTab = 'top' | 'newest' | 'live';

const NEW_CREATOR_DAYS = 14;
function isRecentlyJoined(createdAt?: string): boolean {
  if (!createdAt) return false;
  const ts = Date.parse(createdAt);
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts <= NEW_CREATOR_DAYS * 24 * 60 * 60 * 1000;
}

export function AuthorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [topCreators, setTopCreators] = useState<ApiDirectoryCreator[]>([]);
  const [newestCreators, setNewestCreators] = useState<ApiDirectoryCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<AuthorTab>('top');

  const dishParam = searchParams.get('dish');
  const selectedDish = dishParam
    ? SUPRA_DISHES.find((d) => d.id === dishParam) ?? null
    : null;

  const clearDish = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('dish');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    document.title = 'ავტორები — BuyMeAKhinkali';
    api
      .listCreators()
      .then((res) => {
        setTopCreators(res.topCreators ?? res.creators ?? []);
        setNewestCreators(res.newestCreators ?? res.creators ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  const matches = (c: ApiDirectoryCreator) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.tagline.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q)
    );
  };

  const liveCreators = topCreators.filter((c) => c.isLive);
  const activeList = (
    tab === 'live' ? liveCreators : tab === 'top' ? topCreators : newestCreators
  ).filter(matches);

  const rankBadgeClass = (index: number) => {
    if (index === 0) return 'bg-[#c8312b] text-white';
    if (index === 1) return 'bg-[#f2a93b] text-white';
    if (index === 2) return 'bg-[#3f7d4e] text-white';
    return 'bg-[#fbe9cf] text-[#2b1b14]';
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      {/* Nav */}
      <PublicHeader active="authors" />

      {/* Main */}
      <main className="w-full max-w-[1440px] mx-auto flex-1 flex flex-col gap-[24px] sm:gap-[32px] px-[16px] sm:px-[20px] md:px-[48px] lg:px-[80px] py-[20px] sm:py-[28px] lg:py-[44px]">
        {/* Header + Controls */}
        <div className="flex flex-col gap-[20px]">
          {selectedDish && (
            <div
              className={`rounded-[24px] p-[14px] sm:p-[18px] flex items-center gap-[14px] border ${
                selectedDish.isVip
                  ? 'bg-gradient-to-r from-[#fffaf0] to-[#fdeec8] border-[#d49617]'
                  : 'bg-white border-[#e6d3b8]'
              }`}
            >
              <div
                className={`size-[52px] rounded-[12px] shrink-0 flex items-center justify-center p-[4px] ${
                  selectedDish.isVip ? 'bg-white border border-[#d49617]/40' : 'bg-[#fbe9cf]'
                }`}
              >
                <SupraIllustration id={selectedDish.id} size={44} className="max-w-full max-h-full" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="m-0 font-black text-[#2b1b14] text-[15px] sm:text-[17px] leading-snug">
                  არჩეული გაქვს: {selectedDish.name}{' '}
                  <span className={selectedDish.isVip ? 'text-[#b57909]' : 'text-[#c8312b]'}>
                    ({selectedDish.defaultKhinkali} ₾-დან)
                  </span>
                </p>
                <p className="m-0 text-[13px] text-[#7a675b]">
                  აირჩიე ავტორი ქვემოთ, რომ გაუგზავნო ეს კერძი.
                </p>
              </div>
              <button
                type="button"
                onClick={clearDish}
                aria-label="კერძის გაუქმება"
                className="rounded-[999px] bg-[#fbe9cf] hover:bg-[#f5dcba] text-[#2b1b14] px-[12px] py-[6px] text-[13px] font-bold shrink-0 cursor-pointer transition-colors"
              >
                გაუქმება ×
              </button>
            </div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-[18px]">
            <div className="flex flex-col gap-[6px]">
              <h1 className="m-0 font-black text-[#2b1b14] text-[30px] sm:text-[34px] lg:text-[46px] leading-tight">
                ავტორები
              </h1>
              <p className="m-0 text-[#7a675b] text-[15px] sm:text-[16px] lg:text-[18px]">
                მხარი დაუჭირე საყვარელ ქართველ ავტორებს ერთი ხინკლით.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[12px] w-full lg:w-auto">
              {/* Only 2 clean tabs: Top Authors & Newly Added */}
              <div
                className={`grid ${
                  liveCreators.length > 0 ? 'grid-cols-3' : 'grid-cols-2'
                } sm:inline-flex bg-white border border-[#e6d3b8] rounded-[999px] p-[4px] sm:p-[5px] gap-[4px] w-full sm:w-auto`}
              >
                <button
                  type="button"
                  onClick={() => setTab('top')}
                  className={`rounded-[999px] px-[10px] sm:px-[20px] py-[9px] sm:py-[10px] text-[13px] sm:text-[15px] font-bold text-center whitespace-nowrap transition-colors truncate ${
                    tab === 'top'
                      ? 'bg-[#c8312b] text-white'
                      : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                  }`}
                >
                  ტოპ ავტორები
                </button>
                <button
                  type="button"
                  onClick={() => setTab('newest')}
                  className={`rounded-[999px] px-[10px] sm:px-[20px] py-[9px] sm:py-[10px] text-[13px] sm:text-[15px] font-bold text-center whitespace-nowrap transition-colors truncate ${
                    tab === 'newest'
                      ? 'bg-[#c8312b] text-white'
                      : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                  }`}
                >
                  ახალი
                </button>
                {liveCreators.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTab('live')}
                    className={`rounded-[999px] px-[10px] sm:px-[18px] py-[9px] sm:py-[10px] text-[13px] sm:text-[15px] font-bold text-center whitespace-nowrap transition-colors inline-flex items-center justify-center gap-[6px] ${
                      tab === 'live'
                        ? 'bg-[#c8312b] text-white'
                        : 'bg-transparent text-[#c8312b] hover:bg-[#fdecea]'
                    }`}
                  >
                    <span
                      className={`size-[7px] rounded-full shrink-0 animate-pulse ${
                        tab === 'live' ? 'bg-white' : 'bg-[#c8312b]'
                      }`}
                    />
                    ლაივში ({liveCreators.length})
                  </button>
                )}
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ძებნა სახელით..."
                className="bg-white border border-[#e6d3b8] rounded-[999px] px-[18px] py-[11px] sm:py-[13px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b] w-full sm:w-[240px]"
              />
            </div>
          </div>
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[24px]">
            <SkeletonBlock className="h-[250px] rounded-[24px]" />
            <SkeletonBlock className="h-[250px] rounded-[24px]" />
            <SkeletonBlock className="h-[250px] rounded-[24px]" />
          </div>
        ) : activeList.length === 0 ? (
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[48px] text-center flex flex-col items-center gap-[12px]">
            <img
              src="/assets/khinkali-hero-150.svg"
              alt=""
              className="size-[72px] opacity-80"
            />
            <p className="m-0 font-bold text-[#2b1b14] text-[18px]">ავტორი ვერ მოიძებნა</p>
            <p className="m-0 text-[#7a675b] text-[15px]">სცადე სხვა საძიებო სიტყვა.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[24px]">
            {activeList.map((c, idx) => {
              const pg = c.primaryGoal;
              const goalCurrent = pg
                ? pg.currentAmount
                : c.goalUnit === '₾'
                  ? c.weeklyCurrent * c.khinkaliPrice
                  : c.weeklyCurrent;
              const goalTarget = pg
                ? pg.targetAmount
                : c.goalUnit === '₾'
                  ? c.weeklyGoal * c.khinkaliPrice
                  : c.weeklyGoal;
              const goalUnit = pg ? pg.unit : c.goalUnit || 'ხინკალი';
              const goalLabel = pg ? pg.title : c.goalTitle || 'კვირის მიზანი';
              const hasGoal = goalTarget > 0;
              const progressPct =
                hasGoal && goalCurrent > 0
                  ? Math.min(100, Math.max(4, Math.round((goalCurrent / goalTarget) * 100)))
                  : 0;

              return (
                <Link
                  key={c.id}
                  to={selectedDish ? `/${c.slug}?dish=${selectedDish.id}` : `/${c.slug}`}
                  className={`group bg-white rounded-[24px] p-[26px] flex flex-col gap-[18px] no-underline transition-all duration-200 hover:-translate-y-[3px] hover:shadow-[0_12px_32px_rgba(43,27,20,0.07)] border ${
                    c.isLive
                      ? 'border-[#c8312b]/60 ring-1 ring-[#c8312b]/20'
                      : 'border-[#e6d3b8] hover:border-[#c8312b]/50'
                  }`}
                >
                  {/* Top row: Rank / New / Live pill + Khinkali counter */}
                  <div className="flex items-center justify-between gap-[10px]">
                    <div className="flex items-center gap-[6px] min-w-0">
                      {c.isLive ? (
                        <LiveBadge platform={c.livePlatform} viewerCount={c.liveViewerCount} compact />
                      ) : tab === 'top' ? (
                        <span
                          className={`inline-flex items-center justify-center rounded-[999px] px-[12px] py-[4px] text-[13px] font-black ${rankBadgeClass(
                            idx
                          )}`}
                        >
                          #{idx + 1}
                        </span>
                      ) : isRecentlyJoined(c.createdAt) ? (
                        <span className="inline-flex items-center rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[12px] py-[4px] text-[13px] font-bold">
                          ახალი
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] text-[#7a675b] px-[12px] py-[4px] text-[12px] font-bold">
                          ავტორი
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-[6px] rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8]/80 px-[12px] py-[4px] text-[13px] font-bold text-[#2b1b14] tabular-nums">
                      <img src="/assets/khinkali-mobile-24.svg" alt="" className="size-[16px]" />
                      {c.monthlyKhinkali} ხინკალი
                    </span>
                  </div>

                  {/* Creator identity (full width so name never truncates awkwardly) */}
                  <div className="flex items-center gap-[14px]">
                    {c.avatarUrl ? (
                      <img
                        src={c.avatarUrl}
                        alt={c.name}
                        className="size-[56px] rounded-full object-cover shrink-0 ring-2 ring-[#fbe9cf]"
                      />
                    ) : (
                      <div className="size-[56px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0 ring-2 ring-[#fbe9cf]">
                        <span className="font-bold text-white text-[23px] leading-none">
                          {c.initial}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="m-0 font-extrabold text-[#2b1b14] text-[19px] leading-snug inline-flex items-center gap-1.5 max-w-full">
                        <span className="truncate">{c.name}</span>
                        {c.verified && <VerifiedBadge size="sm" />}
                      </p>
                      <p className="m-0 text-[#7a675b] text-[14px] leading-snug mt-[2px]">
                        {c.shortTagline}
                      </p>
                    </div>
                  </div>

                  {/* Goal description or creator bio fallback */}
                  <p className="m-0 text-[#7a675b] text-[15px] leading-[24px] line-clamp-2 min-h-[48px]">
                    {pg?.description?.trim() || c.about}
                  </p>

                  {/* Weekly goal progress */}
                  {hasGoal && (
                    <div className="flex flex-col gap-[8px] pt-[2px]">
                      <div className="flex items-center justify-between gap-[8px] text-[13px] font-bold">
                        <span className="text-[#7a675b] truncate">{goalLabel}</span>
                        <span className="text-[#2b1b14] whitespace-nowrap tabular-nums">
                          {goalCurrent} / {goalTarget} {goalUnit}
                        </span>
                      </div>
                      <div className="bg-[#fbe9cf] h-[8px] rounded-[999px] w-full overflow-hidden">
                        <div
                          className="bg-[#c8312b] h-[8px] rounded-[999px] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {c.greetingEnabled && (
                    <div className="inline-flex items-center gap-[6px] self-start rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[10px] py-[4px] text-[12px] font-bold text-[#2b1b14] tabular-nums">
                      <BrandEmoji id="gaumarjos" size={16} />
                      <span>იღებს სადღეგრძელოს · {c.greetingPriceGel} ₾</span>
                    </div>
                  )}

                  {/* Footer row */}
                  <div className="mt-auto pt-[14px] border-t border-[#e6d3b8]/70 flex items-center justify-between">
                    <span className="text-[14px] font-bold text-[#7a675b] tabular-nums">
                      1 ხინკალი · <strong className="text-[#2b1b14]">{c.khinkaliPrice} ₾</strong>
                    </span>
                    <span className="inline-flex items-center gap-[4px] rounded-[999px] bg-[#fbe9cf] group-hover:bg-[#c8312b] text-[#c8312b] group-hover:text-white px-[14px] py-[6px] text-[13px] font-bold transition-colors">
                      მხარდაჭერა →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <PublicFooter />
    </div>
  );
}
