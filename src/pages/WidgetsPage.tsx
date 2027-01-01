import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { ModerationCard } from '../components/widgets/ModerationCard';
import { AlertTiersCard } from '../components/widgets/AlertTiersCard';
import { renderMessageWithEmojis } from '../utils/brandEmojis';
import { useApp } from '../context/AppContext';
import {
  api,
  type AlertTier,
  type ApiCustomTier,
  type ApiMediaQueueItem,
  type ApiMembershipTier,
  type ApiPendingAlert,
} from '../lib/api';
import { getYouTubeThumb } from '../utils/youtube';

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
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] sm:p-[28px] flex flex-col gap-[20px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              OBS / YouTube / Twitch Live ვიჯეტები
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              ჩასვი Browser Source-ში OBS Studio-ში — რეალურ დროში აჩვენებს ხინკლის ალერტს და მიზანს.
            </p>
          </div>
          <Button onClick={handleTestAlert} disabled={testingAlert} variant="secondary">
            {testingAlert ? 'იგზავნება...' : 'სატესტო ალერტის გაშვება'}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[16px]">
          {/* Alert Overlay Box */}
          <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#2b1b14] text-[15px]">1. Live Alert Overlay</span>
              <a
                href={`${alertUrl}&preview=1`}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
              >
                პრევიუ ↗
              </a>
            </div>
            <input
              readOnly
              value={alertUrl}
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] w-full outline-none"
            />
            <div className="flex items-center justify-between gap-[10px] pt-[2px]">
              <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ttsEnabled}
                  onChange={(e) => setTtsEnabled(e.target.checked)}
                  className="size-[16px] accent-[#c8312b]"
                />
                ხმით წაკითხვა (TTS)
              </label>
              <button
                type="button"
                onClick={() => copyText('alert', alertUrl)}
                className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[6px] text-[13px] font-bold text-[#c8312b]"
              >
                {copiedKey === 'alert' ? 'დაკოპირდა' : 'ბმულის კოპირება'}
              </button>
            </div>
          </div>

          {/* Goal Bar Box */}
          {(() => {
            const hasSavedGoal = (dashboard?.creator.weeklyGoal ?? 0) > 0;
            const unit = dashboard?.creator.goalUnit || 'ხინკალი';
            const unitPrice = Math.max(1, dashboard?.creator.khinkaliPrice || 1);
            return (
              <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="font-bold text-[#2b1b14] text-[15px]">2. Live Goal Bar (მიზანი)</span>
                  {hasSavedGoal && (
                    <a
                      href={goalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
                    >
                      გახსნა ↗
                    </a>
                  )}
                </div>

                {hasSavedGoal ? (
                  <>
                    <p className="m-0 text-[13px] text-[#7a675b]">
                      <strong className="text-[#2b1b14]">
                        {dashboard?.creator.goalTitle || 'ამ კვირის მიზანი'}
                      </strong>{' '}
                      ·{' '}
                      {unit === '₾'
                        ? `${(dashboard?.creator.weeklyCurrent ?? 0) * unitPrice} / ${(dashboard?.creator.weeklyGoal ?? 0) * unitPrice} ₾`
                        : `${dashboard?.creator.weeklyCurrent ?? 0} / ${dashboard?.creator.weeklyGoal ?? 0} ${unit}`}
                    </p>
                    <div className="flex items-center gap-[8px]">
                      <input
                        readOnly
                        value={goalUrl}
                        className="flex-1 bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[13px] text-[#7a675b] outline-none min-w-0"
                      />
                      <button
                        type="button"
                        onClick={() => copyText('goal', goalUrl)}
                        className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[8px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {copiedKey === 'goal' ? 'დაკოპირდა' : 'კოპირება'}
                      </button>
                    </div>
                    <Link
                      to="/dashboard/goal"
                      className="self-start text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
                    >
                      მიზნის რედაქტირება →
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="m-0 text-[13px] text-[#7a675b]">
                      OBS Goal ბმული გაიხსნება მას შემდეგ, რაც მიზანს შექმნი „მიზნების“ გვერდზე.
                    </p>
                    <Link
                      to="/dashboard/goal?create=1"
                      className="self-start rounded-[999px] bg-[#fbe9cf] px-[16px] py-[8px] text-[13px] font-bold text-[#c8312b] no-underline hover:bg-[#f6ddb7] transition-colors"
                    >
                      + მიზნის შექმნა →
                    </Link>
                  </>
                )}
              </div>
            );
          })()}

          {/* Credits Roll Overlay Box */}
          <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px] lg:col-span-2">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="font-bold text-[#2b1b14] text-[15px]">
                3. სტრიმის ტიტრები (ხინკლის კლუბის წევრები)
              </span>
              <a
                href={creditsUrl ? `${creditsUrl}&preview=1` : '#'}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
              >
                პრევიუ ↗
              </a>
            </div>
            <p className="m-0 text-[13px] text-[#7a675b]">
              სტრიმის დასასრულისთვის: ავტომატურად ატრიალებს ყველა აქტიური VIP, ფანი და მეგობარი წევრის სახელს.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[8px]">
              <input
                readOnly
                value={creditsUrl}
                className="flex-1 bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] min-w-0 outline-none"
              />
              <button
                type="button"
                onClick={() => creditsUrl && copyText('credits', creditsUrl)}
                className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[8px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer shrink-0"
              >
                {copiedKey === 'credits' ? 'დაკოპირდა' : 'ბმულის კოპირება'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Design Tiers (inside OBS Alerts tab) */}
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
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] sm:p-[28px] flex flex-col gap-[20px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
          <div>
            <div className="flex items-center gap-[8px] flex-wrap">
              <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
                🎉 ქეიფი · Media Share (ვიდეო / რეკლამა სტრიმზე)
              </h2>
              <span className="rounded-[999px] bg-[#fbe9cf] text-[#c8312b] px-[10px] py-[3px] text-[12px] font-bold">
                Play / Skip კონტროლი
              </span>
            </div>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              დონატორი „🎉 ქეიფი“ ტაბიდან იხდის მაღალ თანხას და აგზავნის YouTube ვიდეოს ან რეკლამას OBS-ზე გასაშვებად.
            </p>
          </div>
          <div className="flex flex-wrap gap-[8px]">
            <Button
              type="button"
              variant="secondary"
              disabled={mediaBusyId === 'test-media'}
              onClick={handleTestMedia}
              className="px-[18px] py-[10px] text-[14px]"
            >
              ▶ სატესტო ვიდეო
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={mediaBusyId === 'skip-current'}
              onClick={handleSkipCurrent}
              className="px-[18px] py-[10px] text-[14px]"
            >
              ⏭ Skip (გაჩერება)
            </Button>
          </div>
        </div>

        {/* Media Overlay URL + Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[16px]">
          <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#2b1b14] text-[15px]">
                OBS Media Share Browser Source
              </span>
              <a
                href={`${mediaUrl}&preview=1`}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
              >
                პრევიუ ↗
              </a>
            </div>
            <input
              readOnly
              value={mediaUrl}
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] w-full outline-none"
            />
            <div className="flex items-center justify-between gap-[10px]">
              <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
                <input
                  type="checkbox"
                  checked={mediaEnabled}
                  onChange={(e) => setMediaEnabled(e.target.checked)}
                  className="size-[16px] accent-[#c8312b]"
                />
                Media Share ჩართულია
              </label>
              <button
                type="button"
                onClick={() => copyText('media', mediaUrl)}
                className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[6px] text-[13px] font-bold text-[#c8312b]"
              >
                {copiedKey === 'media' ? 'დაკოპირდა' : 'კოპირება'}
              </button>
            </div>
          </div>

          <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] grid grid-cols-2 gap-[12px]">
            <div className="flex flex-col gap-[6px]">
              <label className="font-bold text-[#2b1b14] text-[13px]">საბაზისო ფასი (₾)</label>
              <input
                type="number"
                min={1}
                max={5000}
                value={mediaMinGel}
                onChange={(e) => setMediaMinGel(e.target.value)}
                className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="font-bold text-[#2b1b14] text-[13px]">საბაზისო დრო (წმ)</label>
              <input
                type="number"
                min={5}
                max={300}
                value={mediaMaxSeconds}
                onChange={(e) => setMediaMaxSeconds(e.target.value)}
                className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
            </div>
            <p className="col-span-2 m-0 text-[12px] text-[#7a675b]">
              პაკეტები „🎉 ქეიფი“ ტაბში: <strong>{Number(mediaMinGel) || 25} ₾</strong> ({Number(mediaMaxSeconds) || 30} წმ) ·{' '}
              <strong>{(Number(mediaMinGel) || 25) * 2} ₾</strong> ({Math.min(300, (Number(mediaMaxSeconds) || 30) * 2)} წმ) ·{' '}
              <strong>{(Number(mediaMinGel) || 25) * 4} ₾</strong> ({Math.min(300, (Number(mediaMaxSeconds) || 30) * 4)} წმ)
            </p>
            <label className="col-span-2 inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
              <input
                type="checkbox"
                checked={mediaAutoApprove}
                onChange={(e) => setMediaAutoApprove(e.target.checked)}
                className="size-[16px] accent-[#c8312b]"
              />
              ავტომატური გაშვება მოდერაციის გარეშე
            </label>
          </div>
        </div>

        {/* Live Media Queue */}
        <div className="flex flex-col gap-[10px]">
          <div className="flex items-center justify-between">
            <h3 className="m-0 font-bold text-[#2b1b14] text-[16px]">
              ვიდეოების რიგი ({mediaQueue.filter((m) => m.status === 'pending' || m.status === 'playing').length})
            </h3>
            <button
              type="button"
              onClick={loadMediaQueue}
              className="text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0"
            >
              განახლება ↻
            </button>
          </div>

          {mediaQueue.length === 0 ? (
            <div className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] px-[20px] py-[22px] text-center text-[14px] text-[#7a675b]">
              ვიდეოების რიგი ჯერ ცარიელია — როცა დონატორი YouTube ბმულს გამოგზავნის, აქ გამოჩნდება.
            </div>
          ) : (
            <div className="flex flex-col gap-[10px]">
              {mediaQueue.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] rounded-[18px] border p-[12px] ${
                    item.status === 'playing'
                      ? 'bg-[#fdecea]/60 border-[#c8312b]'
                      : 'bg-[#fffdf9] border-[#e6d3b8]'
                  }`}
                >
                  <div className="flex items-center gap-[12px] min-w-0">
                    <img
                      src={getYouTubeThumb(item.youtubeVideoId)}
                      alt=""
                      className="w-[96px] h-[54px] rounded-[12px] object-cover shrink-0 bg-black"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-[8px] flex-wrap">
                        <span className="font-bold text-[#2b1b14] text-[15px]">
                          {item.supporterName} · {item.amountGel} ₾
                        </span>
                        <span className="text-[12px] font-bold text-[#7a675b]">
                          {item.durationSeconds} წმ
                        </span>
                        {item.status === 'playing' && (
                          <span className="rounded-[999px] bg-[#c8312b] text-white px-[8px] py-[2px] text-[11px] font-bold">
                            LIVE
                          </span>
                        )}
                        {item.status === 'played' && (
                          <span className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[8px] py-[2px] text-[11px] font-bold">
                            გაშვებულია
                          </span>
                        )}
                        {item.status === 'skipped' && (
                          <span className="rounded-[999px] bg-[#fbe9cf] text-[#7a675b] px-[8px] py-[2px] text-[11px] font-bold">
                            გამოტოვებულია
                          </span>
                        )}
                      </div>
                      {item.message && (
                        <p className="m-0 text-[13px] text-[#7a675b] truncate mt-[2px]">
                          „{renderMessageWithEmojis(item.message, 18)}“
                        </p>
                      )}
                      <a
                        href={item.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[12px] text-[#c8312b] no-underline hover:underline"
                      >
                        YouTube-ზე ნახვა ↗
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-[8px] shrink-0">
                    <Button
                      type="button"
                      disabled={mediaBusyId === item.id}
                      onClick={() => handlePlayMedia(item.id)}
                      className="px-[16px] py-[8px] text-[13px]"
                    >
                      ▶ გაშვება
                    </Button>
                    {item.status !== 'skipped' && (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={mediaBusyId === item.id}
                        onClick={() => handleSkipMedia(item.id)}
                        className="px-[14px] py-[8px] text-[13px]"
                      >
                        ⏭ Skip
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}

      {/* TAB 4: Moderation, Anti-Troll & Copyright Protection */}
      {activeTab === 'safety' && (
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
      )}

      {/* TAB 3: Khinkali Club (Monthly Memberships) */}
      {activeTab === 'club' && (
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] sm:p-[28px] flex flex-col gap-[18px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              👑 ხინკლის კლუბი (ყოველთვიური გამოწერა)
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              სტაბილური ყოველთვიური მხარდაჭერა (
              {membershipTiers
                .map((t) => `${membershipPriceInputs[t.id] || t.monthlyGel} ₾`)
                .join(' / ') || '5 ₾ / 15 ₾ / 30 ₾'}{' '}
              თვეში) „კლუბის წევრის“ ბეჯით.
            </p>
          </div>
          <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
            <input
              type="checkbox"
              checked={membershipEnabled}
              onChange={(e) => setMembershipEnabled(e.target.checked)}
              className="size-[16px] accent-[#c8312b]"
            />
            კლუბი ჩართულია
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[14px]">
          {membershipTiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[16px] flex flex-col gap-[10px]"
            >
              <input
                type="text"
                value={tier.title}
                onChange={(e) =>
                  setMembershipTiers((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, title: e.target.value } : t))
                  )
                }
                className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] font-bold text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
              <div className="flex items-center gap-[8px]">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`${tier.title} ფასი ლარში`}
                  value={membershipPriceInputs[tier.id] ?? String(tier.monthlyGel)}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
                    setMembershipPriceInputs((prev) => ({ ...prev, [tier.id]: digits }));
                    const num = parseInt(digits, 10);
                    if (num >= 1 && num <= 1000) {
                      setMembershipTiers((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, monthlyGel: num } : t))
                      );
                    }
                  }}
                  onBlur={() => {
                    const raw = membershipPriceInputs[tier.id] ?? '';
                    const num = parseInt(raw, 10);
                    const safe =
                      Number.isFinite(num) && num >= 1 ? Math.min(1000, num) : tier.monthlyGel;
                    setMembershipPriceInputs((prev) => ({ ...prev, [tier.id]: String(safe) }));
                    setMembershipTiers((prev) =>
                      prev.map((t, i) => (i === idx ? { ...t, monthlyGel: safe } : t))
                    );
                  }}
                  placeholder="მაგ. 15"
                  className="w-[100px] bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] font-bold text-[15px] text-[#c8312b] outline-none focus:border-[#c8312b]"
                />
                <span className="text-[13px] font-bold text-[#7a675b]">₾ / თვეში</span>
              </div>
              <textarea
                value={tier.perk}
                onChange={(e) =>
                  setMembershipTiers((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, perk: e.target.value } : t))
                  )
                }
                rows={2}
                className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] text-[13px] text-[#7a675b] outline-none resize-none focus:border-[#c8312b]"
              />
            </div>
          ))}
        </div>
      </div>
      )}

      {/* TAB 4 (continued): Digital Reward + Telegram Bot */}
      {activeTab === 'safety' && (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-[24px]">
        {/* Digital Reward */}
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[14px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              ციფრული ბონუსი (Digital Reward)
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              დონაციის შემდეგ ავტომატურად გაეხსნება მადლობის გვერდზე.
            </p>
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">ბონუსის სათაური</label>
            <input
              type="text"
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="მაგ. დახურული პოდკასტის ეპიზოდი / Preset pack"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">ფაილის / ჯგუფის ბმული</label>
            <input
              type="url"
              value={rewardUrl}
              onChange={(e) => setRewardUrl(e.target.value)}
              placeholder="https://drive.google.com/... ან https://t.me/..."
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">
              მინიმალური ხინკლების რაოდენობა გასახსნელად
            </label>
            <input
              type="number"
              min={1}
              value={rewardMinKhinkali}
              onChange={(e) => setRewardMinKhinkali(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>
        </div>

        {/* Telegram Notifications */}
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[14px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              Telegram მომენტალური შეტყობინებები
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              ყოველ ახალ ხინკალზე მაშინვე მიიღებ შეტყობინებას Telegram-ში.
            </p>
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">შენი Telegram Chat ID</label>
            <input
              type="text"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              placeholder="მაგ. 123456789"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="bg-[#fff6e9] border border-[#e6d3b8] rounded-[18px] p-[16px] text-[14px] text-[#7a675b] leading-[22px]">
            <strong className="text-[#2b1b14]">როგორ ჩართო:</strong>
            <br />
            1. მიწერე <code>@userinfobot</code>-ს Telegram-ში შენი <code>Chat ID</code>-ის გასაგებად.
            <br />
            2. ჩასვი Chat ID აქ და შეინახე. სერვერზე <code>TELEGRAM_BOT_TOKEN</code>-ის მითითებისთანავე
            ბოტი ავტომატურად გამოგიგზავნის შეტყობინებებს.
          </div>
        </div>
      </div>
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
