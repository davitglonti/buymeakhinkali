import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { previewSlug } from '../utils/slug';

export function SettingsPage() {
  const { user, authLoading, dashboard, refreshDashboard, refreshAuth } = useApp();
  const navigate = useNavigate();

  const [slug, setSlug] = useState('');
  const [goalEnabled, setGoalEnabled] = useState(false);
  const [weeklyGoal, setWeeklyGoal] = useState('40');
  const [goalUnit, setGoalUnit] = useState('ხინკალი');
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [tiktok, setTiktok] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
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

  useEffect(() => {
    if (!dashboard?.creator) return;
    setSlug(dashboard.creator.slug);
    const hasGoal = dashboard.creator.weeklyGoal > 0;
    setGoalEnabled(hasGoal);
    setWeeklyGoal(hasGoal ? String(dashboard.creator.weeklyGoal) : '40');
    setGoalUnit(dashboard.creator.goalUnit || 'ხინკალი');
    setInstagram(dashboard.creator.socialInstagram || '');
    setYoutube(dashboard.creator.socialYoutube || '');
    setTiktok(dashboard.creator.socialTiktok || '');
  }, [dashboard]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      await api.updateSettings({
        slug,
        weeklyGoal: goalEnabled ? Math.max(1, parseInt(weeklyGoal, 10) || 40) : 0,
        goalUnit: goalUnit.trim() || 'ხინკალი',
        socialInstagram: instagram.trim(),
        socialYoutube: youtube.trim(),
        socialTiktok: tiktok.trim(),
      });
      await Promise.all([refreshDashboard(), refreshAuth()]);
      setToast('პარამეტრები შენახულია.');
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setError(null);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setToast('პაროლი წარმატებით შეიცვალა.');
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'პაროლის შეცვლა ვერ მოხერხდა');
    } finally {
      setSavingPassword(false);
    }
  };

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard' },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
    { label: 'პარამეტრები', to: '/dashboard/settings', active: true },
  ];

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col gap-[4px]">
        <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
          პარამეტრები
        </h1>
        <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
          პირადი ბმული, კვირის მიზანი, სოციალური ქსელები და უსაფრთხოება.
        </p>
      </div>

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/20 text-[#3f7d4e] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-[24px] items-start w-full">
        {/* Page Settings */}
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px]"
        >
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">გვერდის პარამეტრები</h2>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="settings-slug" className="font-bold text-[#2b1b14] text-[14px]">
              პირადი ბმული
            </label>
            <input
              id="settings-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
            <span className="text-[13px] text-[#7a675b]">
              ბმული: <strong className="text-[#2b1b14]">buymeakhinkali.ge/{previewSlug(slug)}</strong>
            </span>
          </div>

          <div className="flex flex-col gap-[12px] bg-[#fff6e9] border border-[#e6d3b8] rounded-[16px] p-[16px]">
            <label className="inline-flex items-center gap-[10px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
              <input
                type="checkbox"
                checked={goalEnabled}
                onChange={(e) => setGoalEnabled(e.target.checked)}
                className="accent-[#c8312b] size-[18px]"
              />
              კვირის მიზანი ჩართულია
            </label>
            {goalEnabled ? (
              <div className="flex flex-col gap-[12px] pt-[2px]">
                <div className="flex flex-col gap-[8px]">
                  <label htmlFor="settings-goal" className="font-bold text-[#2b1b14] text-[14px]">
                    რაოდენობა ({goalUnit.trim() || 'ხინკალი'})
                  </label>
                  <input
                    id="settings-goal"
                    type="text"
                    inputMode="numeric"
                    value={weeklyGoal}
                    onChange={(e) => setWeeklyGoal(e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
                    placeholder="40"
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[16px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                </div>

                <div className="flex flex-col gap-[8px]">
                  <label htmlFor="settings-goal-unit" className="font-bold text-[#2b1b14] text-[14px]">
                    მიზნის ერთეული
                  </label>
                  <input
                    id="settings-goal-unit"
                    type="text"
                    maxLength={30}
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    placeholder="ხინკალი"
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[16px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                  <div className="flex flex-wrap gap-[6px]">
                    {['ხინკალი', 'ხაჭაპური', 'ლობიანი', 'მწვადი', 'ჭაჭა', '₾'].map((unit) => {
                      const active = goalUnit.trim() === unit;
                      return (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setGoalUnit(unit)}
                          className={`rounded-[999px] px-[12px] py-[5px] text-[12px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#c8312b] text-white'
                              : 'bg-white text-[#2b1b14] border border-[#e6d3b8] hover:border-[#c8312b]/60'
                          }`}
                        >
                          {unit}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="m-0 text-[13px] text-[#7a675b]">
                მიზანი გამორთულია — შენს გვერდზე, ავტორების სიაში და OBS ოვერლეიზე პროგრეს-ბარი არ გამოჩნდება.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="settings-ig" className="font-bold text-[#2b1b14] text-[14px]">
              Instagram (არასავალდებულო)
            </label>
            <input
              id="settings-ig"
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="https://instagram.com/nika"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="settings-yt" className="font-bold text-[#2b1b14] text-[14px]">
              YouTube (არასავალდებულო)
            </label>
            <input
              id="settings-yt"
              type="text"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              placeholder="https://youtube.com/@nika"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="settings-tt" className="font-bold text-[#2b1b14] text-[14px]">
              TikTok (არასავალდებულო)
            </label>
            <input
              id="settings-tt"
              type="text"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              placeholder="https://tiktok.com/@nika"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="pt-[4px]">
            <Button type="submit" disabled={savingSettings}>
              {savingSettings ? 'ინახება...' : 'პარამეტრების შენახვა'}
            </Button>
          </div>
        </form>

        {/* Password Change */}
        <form
          onSubmit={handleChangePassword}
          className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px]"
        >
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">პაროლის შეცვლა</h2>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="cur-pass" className="font-bold text-[#2b1b14] text-[14px]">
              მიმდინარე პაროლი
            </label>
            <input
              id="cur-pass"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="new-pass" className="font-bold text-[#2b1b14] text-[14px]">
              ახალი პაროლი
            </label>
            <input
              id="new-pass"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="მინიმუმ 6 სიმბოლო"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="pt-[4px]">
            <Button type="submit" variant="secondary" disabled={savingPassword}>
              {savingPassword ? 'იცვლება...' : 'პაროლის განახლება'}
            </Button>
          </div>
        </form>
      </div>
    </SidebarShell>
  );
}
