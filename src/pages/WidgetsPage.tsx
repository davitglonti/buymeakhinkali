import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { ModerationCard } from '../components/widgets/ModerationCard';
import { AlertTiersCard } from '../components/widgets/AlertTiersCard';
import { OverlaysTab } from '../components/widgets/OverlaysTab';
import { MediaQueueTab } from '../components/widgets/MediaQueueTab';
import { ClubSettingsTab } from '../components/widgets/ClubSettingsTab';
import { ExtrasSettingsTab } from '../components/widgets/ExtrasSettingsTab';
import { useApp } from '../context/AppContext';
import {
  api,
  type AlertTier,
  type ApiCustomTier,
  type ApiMediaQueueItem,
  type ApiMembershipTier,
  type ApiPendingAlert,
} from '../lib/api';

type WidgetTab = 'alerts' | 'media' | 'club' | 'safety';

const WIDGET_TABS: { id: WidgetTab; label: string; shortLabel: string }[] = [
  { id: 'alerts', label: 'OBS ალერტები', shortLabel: 'ალერტები' },
  { id: 'media', label: 'ქეიფი (ვიდეო)', shortLabel: 'ქეიფი' },
  { id: 'club', label: 'ხინკლის კლუბი', shortLabel: 'კლუბი' },
  { id: 'safety', label: 'მოდერაცია და ბონუსები', shortLabel: 'მოდერაცია' },
];

export function WidgetsPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: WidgetTab =
    rawTab === 'media' || rawTab === 'club' || rawTab === 'safety' ? rawTab : 'alerts';

  const setActiveTab = (tab: WidgetTab) => {
    setSearchParams(tab === 'alerts' ? {} : { tab }, { replace: true });
  };

  const [goalTitle, setGoalTitle] = useState('ამ კვირის მიზანი');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [customTiers, setCustomTiers] = useState<ApiCustomTier[]>([]);
  const [alertTiers, setAlertTiers] = useState<AlertTier[]>([]);

  // Moderation & Safety state
  const [profanityFilterEnabled, setProfanityFilterEnabled] = useState(true);
  const [blockedWords, setBlockedWords] = useState('');
  const [alertModerationEnabled, setAlertModerationEnabled] = useState(false);
  const [allowExternalGifs, setAllowExternalGifs] = useState(true);
  const [blockLinksInMessages, setBlockLinksInMessages] = useState(true);
  const [pendingAlerts, setPendingAlerts] = useState<ApiPendingAlert[]>([]);
  const [alertBusyId, setAlertBusyId] = useState<string | null>(null);

  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardUrl, setRewardUrl] = useState('');
  const [rewardMinKhinkali, setRewardMinKhinkali] = useState('3');
  const [telegramChatId, setTelegramChatId] = useState('');

  // Media Share state
  const [mediaEnabled, setMediaEnabled] = useState(true);
  const [mediaMinGel, setMediaMinGel] = useState('5');
  const [mediaMaxSeconds, setMediaMaxSeconds] = useState('30');
  const [mediaAutoApprove, setMediaAutoApprove] = useState(false);
  const [mediaQueue, setMediaQueue] = useState<ApiMediaQueueItem[]>([]);
  const [mediaBusyId, setMediaBusyId] = useState<string | null>(null);

  // Membership (Khinkali Club) state
  const [membershipEnabled, setMembershipEnabled] = useState(true);
  const [membershipTiers, setMembershipTiers] = useState<ApiMembershipTier[]>([]);
  const [membershipPriceInputs, setMembershipPriceInputs] = useState<Record<string, string>>({});

  const [saving, setSaving] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMediaQueue = useCallback(async () => {
    try {
      const res = await api.getMediaQueue();
      setMediaQueue(res.items);
      setMediaEnabled(res.settings.mediaShareEnabled);
      setMediaMinGel(String(res.settings.mediaMinGel));
      setMediaMaxSeconds(String(res.settings.mediaMaxSeconds));
      setMediaAutoApprove(res.settings.mediaAutoApprove);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  const loadModeration = useCallback(async () => {
    try {
      const res = await api.getModeration();
      setPendingAlerts(res.pendingAlerts);
      setProfanityFilterEnabled(res.settings.profanityFilterEnabled);
      setBlockedWords(res.settings.blockedWords);
      setAlertModerationEnabled(res.settings.alertModerationEnabled);
      setAllowExternalGifs(res.settings.allowExternalGifs);
      setBlockLinksInMessages(res.settings.blockLinksInMessages);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
    loadMediaQueue();
    loadModeration();
    const poll = setInterval(() => {
      loadMediaQueue();
      loadModeration();
    }, 5000);
    return () => clearInterval(poll);
  }, [user, authLoading, navigate, refreshDashboard, loadMediaQueue, loadModeration]);

  useEffect(() => {
    if (!dashboard?.creator) return;
    const c = dashboard.creator;
    setGoalTitle(c.goalTitle || 'ამ კვირის მიზანი');
    setTtsEnabled(c.ttsEnabled !== false);
    setCustomTiers(c.customTiers || []);
    setAlertTiers(c.alertTiers || []);
    setRewardTitle(c.rewardTitle || '');
    setRewardUrl(c.rewardUrl || '');
    setRewardMinKhinkali(String(c.rewardMinKhinkali ?? 3));
    setTelegramChatId(c.telegramChatId || '');
    setMembershipEnabled(c.membershipEnabled !== false);
    const tiers = c.membershipTiers || [];
    setMembershipTiers(tiers);
    setMembershipPriceInputs(
      Object.fromEntries(tiers.map((t) => [t.id, String(t.monthlyGel)]))
    );
  }, [dashboard]);

  const slug = dashboard?.creator.slug || '';
  const overlayKey = dashboard?.creator.overlayKey || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const alertUrl = slug ? `${origin}/overlay/${slug}?key=${overlayKey}` : '';
  const goalUrl = slug ? `${origin}/overlay/${slug}/goal?key=${overlayKey}` : '';
  const mediaUrl = slug ? `${origin}/overlay/${slug}/media?key=${overlayKey}` : '';
  const creditsUrl = slug ? `${origin}/overlay/${slug}/credits?key=${overlayKey}` : '';

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setError(null);
    const normalizedMembershipTiers = membershipTiers.map((t) => {
      const raw = membershipPriceInputs[t.id];
      const parsed = raw !== undefined ? parseInt(raw, 10) : t.monthlyGel;
      return {
        ...t,
        monthlyGel: Math.max(1, Math.min(1000, Number.isFinite(parsed) && parsed > 0 ? parsed : t.monthlyGel)),
      };
    });
    try {
      await Promise.all([
        api.updateExtras({
          goalTitle: goalTitle.trim() || 'ამ კვირის მიზანი',
          ttsEnabled,
          customTiers,
          rewardTitle: rewardTitle.trim(),
          rewardUrl: rewardUrl.trim(),
          rewardMinKhinkali: Math.max(1, parseInt(rewardMinKhinkali, 10) || 3),
          telegramChatId: telegramChatId.trim(),
        }),
        api.updateMediaSettings({
          mediaShareEnabled: mediaEnabled,
          mediaMinGel: Math.max(1, parseInt(mediaMinGel, 10) || 5),
          mediaMaxSeconds: Math.max(5, Math.min(300, parseInt(mediaMaxSeconds, 10) || 30)),
          mediaAutoApprove,
        }),
        ...(normalizedMembershipTiers.length > 0
          ? [
              api.updateMembershipSettings({
                membershipEnabled,
                membershipTiers: normalizedMembershipTiers,
              }),
            ]
          : []),
        ...(alertTiers.length > 0 ? [api.updateAlertTiers(alertTiers)] : []),
        api.updateModeration({
          profanityFilterEnabled,
          blockedWords,
          alertModerationEnabled,
          allowExternalGifs,
          blockLinksInMessages,
        }),
      ]);
      await Promise.all([refreshDashboard(), loadMediaQueue(), loadModeration()]);
      setToast('ყველა პარამეტრი შენახულია!');
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSaving(false);
    }
  };

  const handleTestAlert = async () => {
    setTestingAlert(true);
    try {
      await api.triggerTestAlert();
      setToast('სატესტო ალერტი გაიგზავნა! (თუ OBS Overlay გახსნილია, ეგრევე გამოჩნდება)');
      setTimeout(() => setToast(null), 3500);
    } finally {
      setTestingAlert(false);
    }
  };

  const handlePlayMedia = async (id: string) => {
    setMediaBusyId(id);
    try {
      await api.playMediaItem(id);
      await loadMediaQueue();
      setToast('ვიდეო გაეშვა სტრიმზე (OBS Media Overlay)!');
      setTimeout(() => setToast(null), 2500);
    } finally {
      setMediaBusyId(null);
    }
  };

  const handleSkipMedia = async (id: string) => {
    setMediaBusyId(id);
    try {
      await api.skipMediaItem(id);
      await loadMediaQueue();
    } finally {
      setMediaBusyId(null);
    }
  };

  const handleSkipCurrent = async () => {
    setMediaBusyId('skip-current');
    try {
      await api.skipCurrentMedia();
      await loadMediaQueue();
      setToast('მიმდინარე ვიდეო გაჩერდა (Skip).');
      setTimeout(() => setToast(null), 2000);
    } finally {
      setMediaBusyId(null);
    }
  };

  const handleTestMedia = async () => {
    setMediaBusyId('test-media');
    try {
      await api.triggerTestMedia();
      setToast('სატესტო YouTube ვიდეო გაეშვა OBS Media Overlay-ზე!');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setMediaBusyId(null);
    }
  };

  const sidebarItems = getDashboardNav('/dashboard/widgets');

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col gap-[4px] w-full">
        <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
          სტრიმი და ბონუსები
        </h1>
        <p className="m-0 font-normal text-[#7a675b] text-[15px] sm:text-[16px] leading-normal">
          მართე OBS ალერტები, ვიდეოები სტრიმზე, კლუბის წევრობა და მოდერაცია.
        </p>
      </div>

      {/* Clean 4-tab switcher */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-[6px] bg-white border border-[#e6d3b8] rounded-[18px] sm:rounded-[999px] p-[5px] w-full sm:w-fit">
        {WIDGET_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-[12px] sm:rounded-[999px] px-[14px] sm:px-[18px] py-[9px] text-[13px] sm:text-[14px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
              }`}
            >
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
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

      {/* TAB 1: OBS Live Overlays */}
      {activeTab === 'alerts' && (
        <>
          <OverlaysTab
            dashboard={dashboard}
            alertUrl={alertUrl}
            goalUrl={goalUrl}
            creditsUrl={creditsUrl}
            ttsEnabled={ttsEnabled}
            onTtsChange={setTtsEnabled}
            copiedKey={copiedKey}
            onCopy={copyText}
            testingAlert={testingAlert}
            onTestAlert={handleTestAlert}
          />
          <AlertTiersCard
            alertTiers={alertTiers}
            setAlertTiers={setAlertTiers}
            onToast={(msg) => {
              setToast(msg);
              setTimeout(() => setToast(null), 3000);
            }}
          />
        </>
      )}

      {/* TAB 2: Media Share — YouTube Videos on Stream */}
      {activeTab === 'media' && (
        <MediaQueueTab
          mediaUrl={mediaUrl}
          mediaEnabled={mediaEnabled}
          onMediaEnabledChange={setMediaEnabled}
          mediaMinGel={mediaMinGel}
          onMediaMinGelChange={setMediaMinGel}
          mediaMaxSeconds={mediaMaxSeconds}
          onMediaMaxSecondsChange={setMediaMaxSeconds}
          mediaAutoApprove={mediaAutoApprove}
          onMediaAutoApproveChange={setMediaAutoApprove}
          mediaQueue={mediaQueue}
          mediaBusyId={mediaBusyId}
          copiedKey={copiedKey}
          onCopy={copyText}
          onLoadMediaQueue={loadMediaQueue}
          onTestMedia={handleTestMedia}
          onSkipCurrent={handleSkipCurrent}
          onPlayMedia={handlePlayMedia}
          onSkipMedia={handleSkipMedia}
        />
      )}

      {/* TAB 3: Khinkali Club (Monthly Memberships) */}
      {activeTab === 'club' && (
        <ClubSettingsTab
          membershipEnabled={membershipEnabled}
          onMembershipEnabledChange={setMembershipEnabled}
          membershipTiers={membershipTiers}
          setMembershipTiers={setMembershipTiers}
          membershipPriceInputs={membershipPriceInputs}
          setMembershipPriceInputs={setMembershipPriceInputs}
        />
      )}

      {/* TAB 4: Moderation + Digital Reward + Telegram Bot */}
      {activeTab === 'safety' && (
        <>
          <ModerationCard
            profanityFilterEnabled={profanityFilterEnabled}
            setProfanityFilterEnabled={setProfanityFilterEnabled}
            blockedWords={blockedWords}
            setBlockedWords={setBlockedWords}
            alertModerationEnabled={alertModerationEnabled}
            setAlertModerationEnabled={setAlertModerationEnabled}
            allowExternalGifs={allowExternalGifs}
            setAllowExternalGifs={setAllowExternalGifs}
            blockLinksInMessages={blockLinksInMessages}
            setBlockLinksInMessages={setBlockLinksInMessages}
            pendingAlerts={pendingAlerts}
            alertBusyId={alertBusyId}
            setAlertBusyId={setAlertBusyId}
            onRefreshModeration={loadModeration}
            onToast={(msg) => {
              setToast(msg);
              setTimeout(() => setToast(null), 2500);
            }}
          />
          <ExtrasSettingsTab
            rewardTitle={rewardTitle}
            onRewardTitleChange={setRewardTitle}
            rewardUrl={rewardUrl}
            onRewardUrlChange={setRewardUrl}
            rewardMinKhinkali={rewardMinKhinkali}
            onRewardMinKhinkaliChange={setRewardMinKhinkali}
            telegramChatId={telegramChatId}
            onTelegramChatIdChange={setTelegramChatId}
          />
        </>
      )}

      <div className="flex justify-end w-full pt-[4px]">
        <div className="w-full sm:w-auto">
          <Button fullWidth onClick={() => handleSave()} disabled={saving}>
            {saving ? 'ინახება...' : 'შენახვა'}
          </Button>
        </div>
      </div>
    </SidebarShell>
  );
}
