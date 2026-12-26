import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish } from '../data/supraCatalog';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

const UNIT_PRESETS = ['ხინკალი', 'ხაჭაპური', 'ლობიანი', 'მწვადი', 'ჭაჭა', '₾'] as const;
const TITLE_PRESETS = [
  'ახალი მიკროფონისთვის',
  'სტრიმის კამერისთვის',
  'ამ კვირის მიზანი',
  'ახალი პროექტისთვის',
] as const;

export function GoalPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();

  const [creating, setCreating] = useState(false);
  const [goalTitle, setGoalTitle] = useState('ამ კვირის მიზანი');
  const [weeklyGoalInput, setWeeklyGoalInput] = useState('40');
  const [goalUnit, setGoalUnit] = useState('ხინკალი');

  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
  }, [user, authLoading, navigate, refreshDashboard]);

  const creator = dashboard?.creator;
  const hasSavedGoal = (creator?.weeklyGoal ?? 0) > 0;

  useEffect(() => {
    if (!creator) return;
    setGoalTitle(creator.goalTitle || 'ამ კვირის მიზანი');
    setWeeklyGoalInput(creator.weeklyGoal > 0 ? String(creator.weeklyGoal) : '40');
    setGoalUnit(creator.goalUnit || 'ხინკალი');
    if (creator.weeklyGoal > 0) {
      setCreating(false);
    }
  }, [creator]);

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard' },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
    { label: 'მიზანი', to: '/dashboard/goal', active: true },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
    { label: 'პარამეტრები', to: '/dashboard/settings' },
  ];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const saveGoal = async (nextWeeklyGoal: number, successMessage: string) => {
    if (!creator) return;
    setSaving(true);
    setError(null);
    try {
      await api.updateExtras({
        goalTitle: goalTitle.trim() || 'ამ კვირის მიზანი',
        weeklyGoal: nextWeeklyGoal,
        goalUnit: goalUnit.trim() || 'ხინკალი',
        ttsEnabled: creator.ttsEnabled !== false,
        customTiers: creator.customTiers || [],
        rewardTitle: creator.rewardTitle || '',
        rewardUrl: creator.rewardUrl || '',
        rewardMinKhinkali: creator.rewardMinKhinkali ?? 3,
        telegramChatId: creator.telegramChatId || '',
      });
      await refreshDashboard();
      if (nextWeeklyGoal === 0) {
        setCreating(false);
      }
      showToast(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseInt(weeklyGoalInput, 10);
    if (!Number.isFinite(target) || target < 1 || target > 10000) {
      setError('მიზნის რაოდენობა უნდა იყოს 1-დან 10,000-მდე');
      return;
    }
    await saveGoal(target, hasSavedGoal ? 'მიზანი განახლდა.' : 'მიზანი შეიქმნა და გააქტიურდა!');
  };

  const handleDisable = async () => {
    await saveGoal(0, 'მიზანი გამორთულია და დამალულია ყველა გვერდიდან.');
  };

  const slug = creator?.slug || 'nika';
  const overlayKey = creator?.overlayKey || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const goalUrl = `${origin}/overlay/${slug}/goal?key=${overlayKey}`;

  const copyGoalUrl = async () => {
    try {
      await navigator.clipboard.writeText(goalUrl);
    } catch {
      // Ignore clipboard failures
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const previewTarget = Math.max(1, parseInt(weeklyGoalInput, 10) || 40);
  const previewCurrent = hasSavedGoal
    ? Math.min(previewTarget, creator?.weeklyCurrent ?? 0)
    : Math.round(previewTarget * 0.45);
  const previewPct = Math.min(100, Math.max(hasSavedGoal && previewCurrent === 0 ? 0 : 6, Math.round((previewCurrent / previewTarget) * 100)));
  const unitLabel = goalUnit.trim() || 'ხინკალი';
  const unitPrice = Math.max(1, creator?.khinkaliPrice || 1);
  const dishIcon = unitLabel !== '₾' ? findSupraDish(unitLabel) : undefined;

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px]">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[30px] md:text-[36px] leading-normal">
            მიზანი
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[15px]">
            შექმენი კვირის მიზანი, აკონტროლე პროგრესი და მიიღე OBS Goal ბმული.
          </p>
        </div>
        {hasSavedGoal && (
          <Link
            to={`/${slug}`}
            className="text-[14px] font-bold text-[#c8312b] no-underline hover:underline whitespace-nowrap"
          >
            ჩემი გვერდის ნახვა ↗
          </Link>
        )}
      </div>

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/30 text-[#3f7d4e] rounded-[14px] px-[18px] py-[12px] text-[14px] font-bold">
          {toast}
        </div>
      )}

      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/30 text-[#c8312b] rounded-[14px] px-[18px] py-[12px] text-[14px] font-bold">
          {error}
        </div>
      )}

      {/* Empty state when no goal exists yet and user hasn't clicked Create */}
      {!hasSavedGoal && !creating ? (
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] md:p-[44px] flex flex-col items-center text-center gap-[16px] max-w-[680px]">
          <div className="size-[64px] rounded-[20px] bg-[#fbe9cf] flex items-center justify-center text-[30px]">
            🎯
          </div>
          <div className="flex flex-col gap-[6px]">
            <h2 className="m-0 font-black text-[#2b1b14] text-[22px]">
              აქტიური მიზანი ჯერ არ გაქვს
            </h2>
            <p className="m-0 text-[#7a675b] text-[15px] max-w-[460px]">
              შექმენი მიზანი (მაგ. 40 ხინკალი ახალი მიკროფონისთვის). შენს გვერდზე, ავტორების სიაში და OBS-ში პროგრეს-ბარი გამოჩნდება მხოლოდ შექმნის შემდეგ.
            </p>
          </div>
          <Button type="button" onClick={() => setCreating(true)}>
            + ახალი მიზნის შექმნა
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-[24px] items-start">
          {/* Left: Create / Edit Goal Form */}
          <form
            onSubmit={handleSubmit}
            className="xl:col-span-3 bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] md:p-[28px] flex flex-col gap-[20px]"
          >
            <div className="flex items-center justify-between gap-[12px]">
              <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                {hasSavedGoal ? 'მიზნის რედაქტირება' : 'ახალი მიზნის შექმნა'}
              </h2>
              {hasSavedGoal && (
                <span className="inline-flex items-center rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[12px] py-[4px] text-[12px] font-bold">
                  აქტიურია
                </span>
              )}
            </div>

            {/* Title */}
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="goal-title-input" className="font-bold text-[#2b1b14] text-[14px]">
                მიზნის სათაური
              </label>
              <input
                id="goal-title-input"
                type="text"
                maxLength={80}
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="მაგ. ახალი მიკროფონისთვის"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[13px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
              <div className="flex flex-wrap gap-[6px]">
                {TITLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGoalTitle(preset)}
                    className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b]/60 px-[10px] py-[4px] text-[12px] font-bold text-[#7a675b] hover:text-[#2b1b14] cursor-pointer transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="goal-amount-input" className="font-bold text-[#2b1b14] text-[14px]">
                რაოდენობა ({unitLabel})
              </label>
              <div className="flex items-center gap-[10px]">
                <input
                  id="goal-amount-input"
                  type="text"
                  inputMode="numeric"
                  value={weeklyGoalInput}
                  onChange={(e) =>
                    setWeeklyGoalInput(e.target.value.replace(/[^\d]/g, '').slice(0, 5))
                  }
                  placeholder="40"
                  className="w-[140px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[13px] text-[18px] font-black text-[#c8312b] outline-none focus:border-[#c8312b]"
                />
                <div className="flex flex-wrap gap-[6px]">
                  {['20', '40', '100', '250'].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setWeeklyGoalInput(num)}
                      className={`rounded-[999px] px-[12px] py-[6px] text-[12px] font-bold cursor-pointer transition-colors ${
                        weeklyGoalInput === num
                          ? 'bg-[#c8312b] text-white'
                          : 'bg-[#fff6e9] text-[#2b1b14] border border-[#e6d3b8] hover:border-[#c8312b]/60'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Unit */}
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="goal-unit-input" className="font-bold text-[#2b1b14] text-[14px]">
                ერთეული
              </label>
              <input
                id="goal-unit-input"
                type="text"
                maxLength={30}
                value={goalUnit}
                onChange={(e) => setGoalUnit(e.target.value)}
                placeholder="ხინკალი"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[13px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
              <div className="flex flex-wrap gap-[6px]">
                {UNIT_PRESETS.map((unit) => {
                  const active = goalUnit.trim() === unit;
                  return (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setGoalUnit(unit)}
                      className={`rounded-[999px] px-[12px] py-[5px] text-[12px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#c8312b] text-white'
                          : 'bg-[#fff6e9] text-[#2b1b14] border border-[#e6d3b8] hover:border-[#c8312b]/60'
                      }`}
                    >
                      {unit}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-[12px] pt-[6px]">
              <Button type="submit" disabled={saving}>
                {saving
                  ? 'ინახება...'
                  : hasSavedGoal
                    ? 'ცვლილებების შენახვა'
                    : 'მიზნის შექმნა და ჩართვა'}
              </Button>
              {hasSavedGoal ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDisable}
                  className="rounded-[999px] bg-[#fdecea] px-[18px] py-[12px] text-[14px] font-bold text-[#c8312b] cursor-pointer hover:bg-[#fbd9d4] transition-colors disabled:opacity-50"
                >
                  მიზნის გამორთვა
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-[999px] px-[16px] py-[12px] text-[14px] font-bold text-[#7a675b] cursor-pointer hover:text-[#2b1b14]"
                >
                  გაუქმება
                </button>
              )}
            </div>
          </form>

          {/* Right: Live Preview + OBS Link */}
          <div className="xl:col-span-2 flex flex-col gap-[20px]">
            {/* Live Preview */}
            <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[14px]">
              <div className="flex items-center justify-between gap-[8px]">
                <span className="font-bold text-[#2b1b14] text-[16px]">
                  {hasSavedGoal ? 'მიმდინარე პროგრესი' : 'ცოცხალი პრევიუ'}
                </span>
                <span className="text-[12px] font-bold text-[#7a675b]">{previewPct}%</span>
              </div>

              <div className="bg-[#fffdf9] border-2 border-[#e6d3b8] rounded-[18px] px-[18px] py-[16px] flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[10px]">
                  <div className="flex items-center gap-[8px] min-w-0">
                    {dishIcon ? (
                      <SupraIllustration id={dishIcon.id} size={26} />
                    ) : (
                      <img src="/assets/khinkali-logo-32.svg" alt="" className="size-[24px] shrink-0" />
                    )}
                    <span className="font-black text-[#2b1b14] text-[15px] truncate">
                      {goalTitle.trim() || 'ამ კვირის მიზანი'}
                    </span>
                  </div>
                  <span className="font-black text-[#c8312b] text-[15px] whitespace-nowrap">
                    {unitLabel === '₾'
                      ? `${previewCurrent * unitPrice} / ${previewTarget * unitPrice} ₾`
                      : `${previewCurrent} / ${previewTarget} ${unitLabel}`}
                  </span>
                </div>
                <div className="bg-[#fbe9cf] h-[14px] rounded-[999px] w-full overflow-hidden">
                  <div
                    className="bg-[#c8312b] h-[14px] rounded-[999px] transition-all duration-500"
                    style={{ width: `${previewPct}%` }}
                  />
                </div>
              </div>
              {!hasSavedGoal && (
                <p className="m-0 text-[12px] text-[#7a675b]">
                  საჩვენებელი პროგრესი — რეალური ათვლა დაიწყება მიზნის შექმნის შემდეგ.
                </p>
              )}
            </div>

            {/* OBS Link (ONLY unlocked after goal is created & saved) */}
            {hasSavedGoal ? (
              <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[12px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="font-bold text-[#2b1b14] text-[16px]">
                    OBS Live Goal ბმული
                  </span>
                  <a
                    href={goalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
                  >
                    გახსნა ↗
                  </a>
                </div>
                <input
                  readOnly
                  value={goalUrl}
                  className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] w-full outline-none"
                />
                <button
                  type="button"
                  onClick={copyGoalUrl}
                  className="self-start rounded-[999px] bg-[#fbe9cf] px-[16px] py-[8px] text-[13px] font-bold text-[#c8312b] cursor-pointer hover:bg-[#f6ddb7] transition-colors"
                >
                  {copied ? 'დაკოპირდა ✓' : 'ბმულის კოპირება'}
                </button>
                <p className="m-0 text-[12px] text-[#7a675b]">
                  OBS Studio → Sources → <strong>Browser</strong> · რეკომენდებული ზომა:{' '}
                  <strong>600 × 120</strong>.
                </p>
              </div>
            ) : (
              <div className="bg-[#fffdf9] border border-dashed border-[#d9c3a5] rounded-[24px] p-[20px] text-[13px] text-[#7a675b]">
                🔒 <strong>OBS Goal ბმული</strong> გაიხსნება მას შემდეგ, რაც მიზანს შექმნი და შეინახავ.
              </div>
            )}
          </div>
        </div>
      )}
    </SidebarShell>
  );
}
