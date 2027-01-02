import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { ACCOUNT_SETTINGS_SUB_TABS, SubNavTabs } from '../components/SubNavTabs';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { previewSlug } from '../utils/slug';

export function SettingsPage() {
  const { user, authLoading, dashboard, refreshDashboard, refreshAuth } = useApp();
  const navigate = useNavigate();

  const [slug, setSlug] = useState('');
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [twitch, setTwitch] = useState('');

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
    setInstagram(dashboard.creator.socialInstagram || '');
    setYoutube(dashboard.creator.socialYoutube || '');
    setTiktok(dashboard.creator.socialTiktok || '');
    setTwitch(dashboard.creator.socialTwitch || '');
  }, [dashboard]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      await api.updateSettings({
        slug,
        weeklyGoal: dashboard?.creator.weeklyGoal ?? 0,
        goalUnit: dashboard?.creator.goalUnit || 'ხინკალი',
        socialInstagram: instagram.trim(),
        socialYoutube: youtube.trim(),
        socialTiktok: tiktok.trim(),
        socialTwitch: twitch.trim(),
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

  const sidebarItems = getDashboardNav('/dashboard/settings');

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col gap-[4px]">
        <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
          პარამეტრები
        </h1>
        <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
          პირადი ბმული, სოციალური ქსელები და უსაფრთხოება.
        </p>
      </div>

      <SubNavTabs tabs={ACCOUNT_SETTINGS_SUB_TABS} />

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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
            <span className="text-[13px] text-[#7a675b]">
              ბმული: <strong className="text-[#2b1b14]">buymeakhinkali.ge/{previewSlug(slug)}</strong>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] bg-[#fff6e9] border border-[#e6d3b8] rounded-[18px] p-[16px]">
            <div className="flex flex-col gap-[2px]">
              <span className="font-bold text-[#2b1b14] text-[14px]">კვირის მიზანი</span>
              <span className="text-[13px] text-[#7a675b]">
                {dashboard?.creator.weeklyGoal && dashboard.creator.weeklyGoal > 0
                  ? `აქტიურია: ${dashboard.creator.goalTitle || 'ამ კვირის მიზანი'} (${dashboard.creator.weeklyGoal} ${dashboard.creator.goalUnit || 'ხინკალი'})`
                  : 'მიზანი ჯერ არ არის შექმნილი.'}
              </span>
            </div>
            <Link
              to="/dashboard/goal"
              className="rounded-[999px] bg-[#fbe9cf] px-[16px] py-[8px] text-[13px] font-bold text-[#c8312b] no-underline hover:bg-[#f6ddb7] transition-colors whitespace-nowrap self-start sm:self-center"
            >
              {dashboard?.creator.weeklyGoal && dashboard.creator.weeklyGoal > 0
                ? 'მართვა →'
                : '+ მიზნის შექმნა →'}
            </Link>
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
              placeholder="https://instagram.com/username"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="settings-tw" className="font-bold text-[#2b1b14] text-[14px]">
              Twitch (არასავალდებულო)
            </label>
            <input
              id="settings-tw"
              type="text"
              value={twitch}
              onChange={(e) => setTwitch(e.target.value)}
              placeholder="https://twitch.tv/nika"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
            <span className="text-[12px] text-[#7a675b]">
              YouTube-ისა და Twitch-ის არხების მითითებისას ლაივ-სტატუსი ავტომატურად განახლდება პროფილსა და ავტორების სიაში.
            </span>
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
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
              minLength={10}
              maxLength={128}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="მინიმუმ 10 სიმბოლო"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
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
