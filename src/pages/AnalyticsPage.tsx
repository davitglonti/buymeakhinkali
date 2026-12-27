import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish } from '../data/supraCatalog';
import { useApp } from '../context/AppContext';
import { api, type ApiAnalytics } from '../lib/api';

type Period = 'day' | 'week' | 'month';

const PERIOD_LABELS: { id: Period; label: string; subtitle: string }[] = [
  { id: 'day', label: 'დღე', subtitle: 'ბოლო 24 საათი' },
  { id: 'week', label: 'კვირა', subtitle: 'ბოლო 7 დღე' },
  { id: 'month', label: 'თვე', subtitle: 'ბოლო 30 დღე' },
];

export function AnalyticsPage() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();

  const [period, setPeriod] = useState<Period>('week');
  const [data, setData] = useState<ApiAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const load = useCallback(async (p: Period) => {
    setLoading(true);
    try {
      const res = await api.getAnalytics(p);
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    load(period);
  }, [user, authLoading, navigate, period, load]);

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard' },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
    { label: 'მიზნები', to: '/dashboard/goal' },
    { label: 'ანალიტიკა', to: '/dashboard/analytics', active: true },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
    { label: 'პარამეტრები', to: '/dashboard/settings' },
  ];

  const series = data?.series || [];
  const maxVal = series.reduce((m, b) => Math.max(m, b.amountGel), 0);
  const activePeriodInfo = PERIOD_LABELS.find((p) => p.id === period) ?? PERIOD_LABELS[1];
  const hoveredPoint = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px]">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[30px] md:text-[36px] leading-normal">
            ანალიტიკა
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[15px]">
            შენი ინდივიდუალური სტატისტიკა · {activePeriodInfo.subtitle}
          </p>
        </div>

        {/* Period switcher */}
        <div className="inline-flex bg-white border border-[#e6d3b8] rounded-[999px] p-[4px] gap-[4px] self-start sm:self-auto">
          {PERIOD_LABELS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                setPeriod(p.id);
              }}
              className={`rounded-[999px] px-[18px] py-[8px] text-[14px] font-bold cursor-pointer transition-colors ${
                period === p.id
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-[14px]">
        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">ჯამური შემოსავალი</span>
          <span className="text-[28px] font-black text-[#2b1b14]">
            {loading ? '—' : `${data?.totals.grossGel ?? 0} ₾`}
          </span>
          <span className="text-[12px] text-[#3f7d4e] font-bold">
            წმინდა: {loading ? '—' : `${data?.totals.netGel ?? 0} ₾`}
          </span>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">დონაციების რაოდენობა</span>
          <span className="text-[28px] font-black text-[#c8312b]">
            {loading ? '—' : data?.totals.donationsCount ?? 0}
          </span>
          <span className="text-[12px] text-[#7a675b] font-bold">
            უნიკალური დონატორი: {loading ? '—' : data?.totals.uniqueDonors ?? 0}
          </span>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">საშუალო დონაცია</span>
          <span className="text-[28px] font-black text-[#2b1b14]">
            {loading ? '—' : `${data?.totals.avgGel ?? 0} ₾`}
          </span>
          <span className="text-[12px] text-[#7a675b] font-bold">
            საკომისიო: {data?.commissionPercent ?? 5}%
          </span>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">ყველაზე პოპულარული</span>
          <span className="text-[20px] font-black text-[#2b1b14] truncate mt-[4px]">
            {loading ? '—' : data?.totals.topDish || '—'}
          </span>
          <span className="text-[12px] text-[#7a675b] font-bold">
            {loading ? '—' : `${data?.totals.khinkaliCount ?? 0} ხინკლის ეკვ.`}
          </span>
        </div>
      </div>

      {/* Revenue Bar Chart */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[10px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">
              შემოსავლის დინამიკა ({activePeriodInfo.label})
            </h2>
            <p className="m-0 text-[13px] text-[#7a675b] mt-[2px]">
              {hoveredPoint
                ? `${hoveredPoint.label} — ${hoveredPoint.amountGel} ₾ (${hoveredPoint.count} დონაცია)`
                : 'მიიტანე კურსორი სვეტზე დეტალებისთვის'}
            </p>
          </div>
          {maxVal > 0 && (
            <span className="rounded-[999px] bg-[#fbe9cf] px-[12px] py-[4px] text-[12px] font-bold text-[#c8312b]">
              პიკი: {maxVal} ₾
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto pb-[4px]">
          <div
            className="flex items-end gap-[4px] sm:gap-[6px] h-[210px] pt-[12px]"
            style={{ minWidth: period === 'month' ? '640px' : period === 'day' ? '520px' : '100%' }}
          >
            {series.map((bucket, idx) => {
              const pct =
                maxVal > 0 && bucket.amountGel > 0
                  ? Math.max(8, Math.round((bucket.amountGel / maxVal) * 100))
                  : 0;
              const isHovered = hoveredIdx === idx;
              const showLabel =
                period === 'week' || (period === 'day' && idx % 3 === 0) || (period === 'month' && idx % 4 === 0);
              return (
                <div
                  key={bucket.key}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-[6px] cursor-pointer min-w-[14px]"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[44px] rounded-t-[8px] transition-all duration-300 ${
                        bucket.amountGel === 0
                          ? 'bg-[#fbe9cf]/60 h-[4px]'
                          : isHovered
                            ? 'bg-[#a6221d]'
                            : 'bg-[#c8312b]'
                      }`}
                      style={bucket.amountGel > 0 ? { height: `${pct}%` } : undefined}
                      title={`${bucket.label}: ${bucket.amountGel} ₾ (${bucket.count} დონაცია)`}
                    />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-bold text-[#7a675b] whitespace-nowrap h-[16px]">
                    {showLabel ? bucket.label : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom 2-column Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[20px]">
        {/* Dish breakdown */}
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[16px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">კერძების მიხედვით</h2>
          {!data || data.dishes.length === 0 ? (
            <p className="m-0 text-[14px] text-[#7a675b]">
              ამ პერიოდში დონაციები ჯერ არ ყოფილა.
            </p>
          ) : (
            <div className="flex flex-col gap-[12px]">
              {data.dishes.map((dish) => {
                const matched = findSupraDish(dish.label);
                return (
                  <div key={dish.label} className="flex flex-col gap-[6px]">
                    <div className="flex items-center justify-between gap-[10px]">
                      <div className="flex items-center gap-[8px] min-w-0">
                        {matched ? (
                          <SupraIllustration id={matched.id} size={24} />
                        ) : (
                          <img
                            src="/assets/khinkali-logo-32.svg"
                            alt=""
                            className="size-[22px] shrink-0"
                          />
                        )}
                        <span className="font-bold text-[#2b1b14] text-[14px] truncate">
                          {dish.label}
                        </span>
                        <span className="text-[12px] text-[#7a675b]">({dish.count}×)</span>
                      </div>
                      <span className="font-black text-[#c8312b] text-[14px] whitespace-nowrap">
                        {dish.totalGel} ₾ · {dish.pct}%
                      </span>
                    </div>
                    <div className="bg-[#fbe9cf] h-[8px] rounded-[999px] overflow-hidden">
                      <div
                        className="bg-[#c8312b] h-full rounded-[999px]"
                        style={{ width: `${Math.max(4, dish.pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Period Top Donors */}
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[16px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">
            ტოპ მხარდამჭერები ({activePeriodInfo.label})
          </h2>
          {!data || data.topDonors.length === 0 ? (
            <p className="m-0 text-[14px] text-[#7a675b]">
              ამ პერიოდში მხარდამჭერები ჯერ არ ყოფილან.
            </p>
          ) : (
            <div className="flex flex-col gap-[10px]">
              {data.topDonors.map((donor, idx) => (
                <div
                  key={donor.name}
                  className="flex items-center justify-between gap-[12px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[10px]"
                >
                  <div className="flex items-center gap-[10px] min-w-0">
                    <span
                      className={`size-[28px] rounded-full flex items-center justify-center text-[12px] font-black shrink-0 ${
                        idx === 0
                          ? 'bg-[#c8312b] text-white'
                          : idx === 1
                            ? 'bg-[#f2a93b] text-white'
                            : idx === 2
                              ? 'bg-[#3f7d4e] text-white'
                              : 'bg-[#fbe9cf] text-[#2b1b14]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 font-bold text-[#2b1b14] text-[14px] truncate">
                        {donor.name}
                      </p>
                      <p className="m-0 text-[12px] text-[#7a675b]">
                        {donor.donations} დონაცია
                      </p>
                    </div>
                  </div>
                  <span className="rounded-[999px] bg-[#fbe9cf] px-[12px] py-[4px] text-[13px] font-black text-[#c8312b] whitespace-nowrap">
                    {donor.totalGel} ₾
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SidebarShell>
  );
}
