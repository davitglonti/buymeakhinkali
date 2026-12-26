import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { LinkButton } from '../components/Button';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { GoalWidgetCard } from '../components/GoalWidgetCard';
import { useApp } from '../context/AppContext';
import { api, type ApiGoalWallItem } from '../lib/api';

type GoalFilter = 'all' | 'almost' | 'gel' | 'dishes';

export function GoalWallPage() {
  const { user, logout } = useApp();
  const [goals, setGoals] = useState<ApiGoalWallItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<GoalFilter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    document.title = 'მიზნების კედელი — BuyMeAKhinkali';
    let active = true;
    api
      .getGoalWall()
      .then((res) => {
        if (active) setGoals(res.goals);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return goals.filter((g) => {
      if (filter === 'almost' && g.progressPct < 70) return false;
      if (filter === 'gel' && g.unit.trim() !== '₾') return false;
      if (filter === 'dishes' && g.unit.trim() === '₾') return false;
      if (q) {
        return (
          g.title.toLowerCase().includes(q) ||
          g.creatorName.toLowerCase().includes(q) ||
          g.creatorSlug.toLowerCase().includes(q) ||
          g.unit.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [goals, filter, search]);

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      {/* Nav */}
      <header className="w-full max-w-[1440px] mx-auto flex items-center justify-between px-[20px] md:px-[48px] lg:px-[80px] py-[20px] lg:py-[24px]">
        <Logo size="lg" />
        <nav className="flex items-center gap-[16px] md:gap-[24px] lg:gap-[32px]">
          <Link
            to="/#how-it-works"
            className="hidden md:inline text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline"
          >
            როგორ მუშაობს
          </Link>
          <Link
            to="/authors"
            className="hidden md:inline text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline"
          >
            ავტორები
          </Link>
          <Link
            to="/goals"
            className="hidden md:inline text-[16px] font-bold text-[#c8312b] whitespace-nowrap no-underline"
          >
            მიზნების კედელი
          </Link>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => logout()}
                className="text-[15px] md:text-[16px] font-normal text-[#7a675b] hover:text-[#c8312b] whitespace-nowrap bg-transparent border-0 p-0 cursor-pointer"
              >
                გამოსვლა
              </button>
              <LinkButton
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="hidden sm:inline-flex"
              >
                დეშბორდი
              </LinkButton>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="text-[15px] md:text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline"
              >
                შესვლა
              </Link>
              <LinkButton to="/auth" className="hidden sm:inline-flex">
                შექმენი გვერდი
              </LinkButton>
            </>
          )}
        </nav>
      </header>

      {/* Main */}
      <main className="w-full max-w-[1440px] mx-auto flex-1 flex flex-col gap-[28px] px-[20px] md:px-[48px] lg:px-[80px] py-[28px] lg:py-[44px]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-[20px]">
          <div className="flex flex-col gap-[8px]">
            <span className="inline-flex self-start items-center gap-[6px] rounded-[999px] bg-[#fbe9cf] px-[12px] py-[4px] text-[12px] font-bold text-[#c8312b]">
              🎯 Goal Wall
            </span>
            <h1 className="m-0 font-black text-[#2b1b14] text-[34px] lg:text-[46px] leading-tight">
              მიზნების კედელი
            </h1>
            <p className="m-0 text-[#7a675b] text-[16px] lg:text-[18px]">
              დაეხმარე ქართველ ავტორებს, მიაღწიონ თავიანთ სტრიმისა და შემოქმედებით მიზნებს.
            </p>
          </div>
          <LinkButton to={user ? '/dashboard/goal' : '/auth'} className="self-start lg:self-end">
            + შექმენი შენი მიზანი
          </LinkButton>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-[12px]">
          <div className="flex flex-wrap gap-[8px]">
            {(
              [
                ['all', 'ყველა'],
                ['almost', '🔥 70%+ შესრულებული'],
                ['dishes', '🥟 სუფრის კერძებით'],
                ['gel', '₾ ლარში'],
              ] as [GoalFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-[999px] px-[14px] py-[8px] text-[13px] font-bold cursor-pointer transition-colors ${
                  filter === id
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-white border border-[#e6d3b8] text-[#2b1b14] hover:border-[#c8312b]/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ძებნა ავტორით ან მიზნით..."
            className="w-full sm:w-[260px] bg-white border border-[#e6d3b8] rounded-[999px] px-[16px] py-[10px] text-[14px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[20px]">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[220px] bg-white border border-[#e6d3b8] rounded-[24px] animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[40px] text-center flex flex-col items-center gap-[12px]">
            <span className="text-[36px]">🎯</span>
            <p className="m-0 font-bold text-[#2b1b14] text-[18px]">
              აქტიური მიზნები ვერ მოიძებნა
            </p>
            <p className="m-0 text-[#7a675b] text-[14px]">
              {search || filter !== 'all'
                ? 'სცადე სხვა ფილტრი ან საძიებო სიტყვა.'
                : 'იყავი პირველი, ვინც დაამატებს მიზანს კედელზე!'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[22px]">
            {filtered.map((g) => (
              <Link
                key={g.id}
                to={`/${g.creatorSlug}`}
                className="group bg-white border border-[#e6d3b8] hover:border-[#c8312b] rounded-[24px] p-[22px] flex flex-col gap-[16px] no-underline transition-all hover:shadow-[0_12px_30px_rgba(43,27,20,0.08)]"
              >
                <div className="flex items-center gap-[12px]">
                  <div className="bg-[#f2a93b] size-[48px] rounded-[999px] overflow-hidden flex items-center justify-center shrink-0">
                    {g.creatorAvatarUrl ? (
                      <img
                        src={g.creatorAvatarUrl}
                        alt={g.creatorName}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="font-black text-white text-[20px]">
                        {g.creatorInitial}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-[6px]">
                      <span className="font-black text-[#2b1b14] text-[17px] truncate">
                        {g.creatorName}
                      </span>
                      {g.creatorVerified && <VerifiedBadge size="sm" />}
                    </div>
                    <p className="m-0 text-[#7a675b] text-[13px] truncate">{g.creatorTagline}</p>
                  </div>
                </div>

                <GoalWidgetCard
                  title={g.title}
                  currentAmount={g.currentAmount}
                  targetAmount={g.targetAmount}
                  unit={g.unit}
                  theme={g.theme}
                  compact
                  showPercent
                />

                <div className="flex items-center justify-between gap-[8px] mt-auto pt-[2px]">
                  <span className="text-[13px] font-bold text-[#7a675b]">
                    1 ხინკალი · {g.khinkaliPrice} ₾
                  </span>
                  <span className="rounded-[999px] bg-[#fbe9cf] group-hover:bg-[#c8312b] text-[#c8312b] group-hover:text-white px-[14px] py-[6px] text-[13px] font-bold transition-colors">
                    მხარდაჭერა →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
