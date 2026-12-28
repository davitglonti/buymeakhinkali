import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { GifBadge } from '../components/GifBadge';
import { useApp } from '../context/AppContext';
import {
  api,
  type AlertTier,
  type AlertTierSound,
  type AlertTierStyle,
  type ApiCustomTier,
  type ApiMediaQueueItem,
  type ApiMembershipTier,
  type ApiPendingAlert,
} from '../lib/api';
import { getYouTubeThumb } from '../utils/youtube';

const ALERT_STYLE_OPTIONS: { id: AlertTierStyle; label: string; swatch: string }[] = [
  { id: 'classic', label: 'კლასიკური', swatch: 'bg-[#c8312b]' },
  { id: 'emerald', label: 'მწვანე', swatch: 'bg-[#3f7d4e]' },
  { id: 'ember', label: 'ცეცხლი', swatch: 'bg-[#e65c2f]' },
  { id: 'purple', label: 'იისფერი', swatch: 'bg-[#7c3aed]' },
  { id: 'dark', label: 'Dark', swatch: 'bg-[#1b1614]' },
  { id: 'gold', label: 'ოქროსფერი', swatch: 'bg-[#d49617]' },
];

const ALERT_SOUND_OPTIONS: { id: AlertTierSound; label: string }[] = [
  { id: 'soft', label: 'მშვიდი' },
  { id: 'chime', label: 'ზარი' },
  { id: 'fanfare', label: 'ფანფარა' },
  { id: 'epic', label: 'ეპიკური' },
];

export function WidgetsPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();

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

  const slug = dashboard?.creator.slug || 'nika';
  const overlayKey = dashboard?.creator.overlayKey || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const alertUrl = `${origin}/overlay/${slug}?key=${overlayKey}`;
  const goalUrl = `${origin}/overlay/${slug}/goal?key=${overlayKey}`;
  const mediaUrl = `${origin}/overlay/${slug}/media?key=${overlayKey}`;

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

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard' },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
    { label: 'მიზნები', to: '/dashboard/goal' },
    { label: 'ანალიტიკა', to: '/dashboard/analytics' },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets', active: true },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
    { label: 'პარამეტრები', to: '/dashboard/settings' },
  ];

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            სტრიმი და ბონუსები
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
            OBS ალერტები, მიზნის ზოლი, ციფრული ბონუსი და Telegram.
          </p>
        </div>

        <Button onClick={() => handleSave()} disabled={saving}>
          {saving ? 'ინახება...' : 'ყველას შენახვა'}
        </Button>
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

      {/* 1. OBS Live Overlays */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[20px]">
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
                    <a
                      href="/dashboard/goal"
                      className="self-start text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
                    >
                      მიზნის რედაქტირება →
                    </a>
                  </>
                ) : (
                  <>
                    <p className="m-0 text-[13px] text-[#7a675b]">
                      OBS Goal ბმული გაიხსნება მას შემდეგ, რაც მიზანს შექმნი ცალკე „მიზნის“ გვერდზე.
                    </p>
                    <a
                      href="/dashboard/goal"
                      className="self-start rounded-[999px] bg-[#fbe9cf] px-[16px] py-[8px] text-[13px] font-bold text-[#c8312b] no-underline hover:bg-[#f6ddb7] transition-colors"
                    >
                      + მიზნის შექმნა →
                    </a>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* 1.5 Media Share — YouTube Videos on Stream */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[20px]">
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
            <div className="rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8] px-[20px] py-[22px] text-center text-[14px] text-[#7a675b]">
              ვიდეოების რიგი ჯერ ცარიელია — როცა დონატორი YouTube ბმულს გამოგზავნის, აქ გამოჩნდება.
            </div>
          ) : (
            <div className="flex flex-col gap-[10px]">
              {mediaQueue.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] rounded-[16px] border p-[12px] ${
                    item.status === 'playing'
                      ? 'bg-[#fdecea]/60 border-[#c8312b]'
                      : 'bg-[#fffdf9] border-[#e6d3b8]'
                  }`}
                >
                  <div className="flex items-center gap-[12px] min-w-0">
                    <img
                      src={getYouTubeThumb(item.youtubeVideoId)}
                      alt=""
                      className="w-[96px] h-[54px] rounded-[10px] object-cover shrink-0 bg-black"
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
                          „{item.message}“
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

      {/* 1.8 Moderation, Anti-Troll & Copyright Protection */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[28px] flex flex-col gap-[18px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              🛡️ მოდერაცია და უსაფრთხოება
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              უზრდელობის, სპამ-ბმულების და ქოფირაითიანი კონტენტისგან სტრიმის დაცვა.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await api.skipCurrentAlert();
              setToast('მიმდინარე ალერტი და ხმა (TTS) გაჩერდა!');
              setTimeout(() => setToast(null), 2500);
            }}
            className="self-start rounded-[999px] bg-[#fdecea] border border-[#c8312b]/30 px-[16px] py-[9px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer hover:bg-[#fbd9d4] transition-colors"
          >
            🔇 ალერტის / TTS-ის გაჩერება
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
          <label className="flex items-start gap-[10px] rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
            <input
              type="checkbox"
              checked={profanityFilterEnabled}
              onChange={(e) => setProfanityFilterEnabled(e.target.checked)}
              className="accent-[#c8312b] size-[17px] mt-[2px]"
            />
            <span className="flex flex-col gap-[2px]">
              <strong className="text-[14px] text-[#2b1b14]">ცუდი სიტყვების ავტო-ფილტრი (***)</strong>
              <span className="text-[12px] text-[#7a675b]">
                ქართული, ინგლისური და რუსული უზრდელობა იცვლება ***-ით და TTS არ კითხულობს.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-[10px] rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
            <input
              type="checkbox"
              checked={blockLinksInMessages}
              onChange={(e) => setBlockLinksInMessages(e.target.checked)}
              className="accent-[#c8312b] size-[17px] mt-[2px]"
            />
            <span className="flex flex-col gap-[2px]">
              <strong className="text-[14px] text-[#2b1b14]">ბმულების დაბლოკვა მესიჯებში</strong>
              <span className="text-[12px] text-[#7a675b]">
                სპამისა და რეკლამის ლინკები (t.me, bit.ly, http...) ავტომატურად იმალება.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-[10px] rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
            <input
              type="checkbox"
              checked={alertModerationEnabled}
              onChange={(e) => setAlertModerationEnabled(e.target.checked)}
              className="accent-[#c8312b] size-[17px] mt-[2px]"
            />
            <span className="flex flex-col gap-[2px]">
              <strong className="text-[14px] text-[#2b1b14]">ჯერ დავამოწმო ალერტები (Manual Mode)</strong>
              <span className="text-[12px] text-[#7a675b]">
                დონაცია არ გავა OBS-ზე, სანამ ქვემოთ არ დააჭერ „ჩვენება სტრიმზე“.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-[10px] rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
            <input
              type="checkbox"
              checked={!allowExternalGifs}
              onChange={(e) => setAllowExternalGifs(!e.target.checked)}
              className="accent-[#c8312b] size-[17px] mt-[2px]"
            />
            <span className="flex flex-col gap-[2px]">
              <strong className="text-[14px] text-[#2b1b14]">მხოლოდ ჩაშენებული უსაფრთხო სტიკერები</strong>
              <span className="text-[12px] text-[#7a675b]">
                გამორთავს გარე GIF ბმულებს (Giphy/Tenor) — 0% ქოფირაითი და NSFW რისკი.
              </span>
            </span>
          </label>
        </div>

        {/* Custom Blocklist */}
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="custom-blocked-words" className="font-bold text-[#2b1b14] text-[14px]">
            შენი შავი სია (არასასურველი სიტყვები, მძიმით გამოყოფილი)
          </label>
          <textarea
            id="custom-blocked-words"
            value={blockedWords}
            onChange={(e) => setBlockedWords(e.target.value)}
            placeholder="მაგ. სიტყვა1, სიტყვა2, რეკლამა..."
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[10px] h-[72px] text-[14px] text-[#2b1b14] placeholder:text-[#a89686] outline-none resize-none focus:border-[#c8312b]"
          />
        </div>

        {/* Pending Alerts Moderation Queue */}
        {(alertModerationEnabled || pendingAlerts.length > 0) && (
          <div className="flex flex-col gap-[10px] pt-[6px] border-t border-[#e6d3b8]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="font-bold text-[#2b1b14] text-[15px]">
                დასამოწმებელი ალერტები ({pendingAlerts.length})
              </span>
            </div>
            {pendingAlerts.length === 0 ? (
              <p className="m-0 text-[13px] text-[#7a675b]">
                ამჟამად მოლოდინში ალერტები არ არის.
              </p>
            ) : (
              <div className="flex flex-col gap-[10px]">
                {pendingAlerts.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[16px] p-[14px]"
                  >
                    <div className="flex items-center gap-[12px] min-w-0">
                      {a.gifUrl && <GifBadge gifUrl={a.gifUrl} size="sm" />}
                      <div className="min-w-0">
                        <p className="m-0 font-bold text-[#2b1b14] text-[14px]">
                          {a.supporterName} ·{' '}
                          <span className="text-[#c8312b]">
                            {a.tierLabel || `${a.khinkaliCount} ხინკალი`} ({a.amountGel} ₾)
                          </span>
                        </p>
                        {a.message && (
                          <p className="m-0 text-[13px] text-[#7a675b] break-words">
                            „{a.message}“
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-[8px] shrink-0">
                      <button
                        type="button"
                        disabled={alertBusyId === a.id}
                        onClick={async () => {
                          setAlertBusyId(a.id);
                          try {
                            await api.approveAlert(a.id);
                            await loadModeration();
                            setToast('ალერტი გაიგზავნა OBS-ზე!');
                            setTimeout(() => setToast(null), 2500);
                          } finally {
                            setAlertBusyId(null);
                          }
                        }}
                        className="rounded-[999px] bg-[#3f7d4e] text-white px-[14px] py-[7px] text-[12px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        ✓ ჩვენება სტრიმზე
                      </button>
                      <button
                        type="button"
                        disabled={alertBusyId === a.id}
                        onClick={async () => {
                          setAlertBusyId(a.id);
                          try {
                            await api.rejectAlert(a.id);
                            await loadModeration();
                            setToast('ალერტი დაიბლოკა და დაიმალა.');
                            setTimeout(() => setToast(null), 2500);
                          } finally {
                            setAlertBusyId(null);
                          }
                        }}
                        className="rounded-[999px] bg-[#fdecea] text-[#c8312b] px-[12px] py-[7px] text-[12px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        ✕ დაბლოკვა
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Alert Design Tiers (Kisa.ge style) */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[28px] flex flex-col gap-[18px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              🎨 დონაციის დიზაინის დიაპაზონები (Alert Tiers)
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              სხვადასხვა თანხაზე განსხვავებული ფერი, ხმა, ბეჯი და ხანგრძლივობა სტრიმის ალერტზე.
            </p>
          </div>
          {alertTiers.length < 8 && (
            <button
              type="button"
              onClick={() => {
                const last = alertTiers[alertTiers.length - 1];
                const nextMin = last ? (last.maxGel ?? last.minGel) + 10 : 1;
                setAlertTiers((prev) => [
                  ...prev,
                  {
                    id: `tier-${Date.now()}`,
                    minGel: nextMin,
                    maxGel: null,
                    label: 'ახალი დიაპაზონი',
                    style: 'ember',
                    sound: 'fanfare',
                    durationSec: 8,
                  },
                ]);
              }}
              className="self-start rounded-[999px] bg-[#fbe9cf] px-[14px] py-[8px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer"
            >
              + დიაპაზონის დამატება
            </button>
          )}
        </div>

        <div className="flex flex-col gap-[12px]">
          {alertTiers.map((tier, idx) => {
            const styleInfo =
              ALERT_STYLE_OPTIONS.find((o) => o.id === tier.style) ?? ALERT_STYLE_OPTIONS[0];
            return (
              <div
                key={tier.id}
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[16px] flex flex-col gap-[12px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-[10px]">
                  <div className="flex items-center gap-[8px]">
                    <span className={`size-[14px] rounded-full shrink-0 ${styleInfo.swatch}`} />
                    <span className="font-black text-[#2b1b14] text-[14px]">
                      {tier.minGel} ₾ {tier.maxGel ? `– ${tier.maxGel} ₾` : '+'}
                    </span>
                  </div>
                  <div className="flex items-center gap-[8px]">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.triggerTestAlert({ amountGel: tier.minGel });
                        setToast(`გაიგზავნა სატესტო ალერტი: ${tier.minGel} ₾ (${styleInfo.label})`);
                        setTimeout(() => setToast(null), 3000);
                      }}
                      className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[5px] text-[12px] font-bold text-[#2b1b14] cursor-pointer hover:border-[#c8312b]"
                    >
                      🧪 ტესტი
                    </button>
                    {alertTiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAlertTiers((prev) => prev.filter((item) => item.id !== tier.id))
                        }
                        className="rounded-[999px] bg-[#fdecea] px-[12px] py-[5px] text-[12px] font-bold text-[#c8312b] cursor-pointer"
                      >
                        წაშლა
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-[10px]">
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[11px] font-bold text-[#7a675b]">მინ. ₾</span>
                    <input
                      type="number"
                      min={1}
                      value={tier.minGel}
                      onChange={(e) => {
                        const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                        setAlertTiers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, minGel: val } : item))
                        );
                      }}
                      className="bg-white border border-[#e6d3b8] rounded-[10px] px-[10px] py-[7px] text-[13px] font-bold text-[#2b1b14] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[11px] font-bold text-[#7a675b]">მაქს. ₾ (ცარიელი = +)</span>
                    <input
                      type="number"
                      min={tier.minGel}
                      value={tier.maxGel ?? ''}
                      placeholder="+"
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        const val = raw ? Math.max(tier.minGel, parseInt(raw, 10) || tier.minGel) : null;
                        setAlertTiers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, maxGel: val } : item))
                        );
                      }}
                      className="bg-white border border-[#e6d3b8] rounded-[10px] px-[10px] py-[7px] text-[13px] font-bold text-[#2b1b14] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-[4px] col-span-2 sm:col-span-1">
                    <span className="text-[11px] font-bold text-[#7a675b]">ბეჯი / სათაური</span>
                    <input
                      type="text"
                      maxLength={40}
                      value={tier.label}
                      onChange={(e) =>
                        setAlertTiers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                        )
                      }
                      className="bg-white border border-[#e6d3b8] rounded-[10px] px-[10px] py-[7px] text-[13px] text-[#2b1b14] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[11px] font-bold text-[#7a675b]">ხმა</span>
                    <select
                      value={tier.sound}
                      onChange={(e) =>
                        setAlertTiers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, sound: e.target.value as AlertTierSound } : item
                          )
                        )
                      }
                      className="bg-white border border-[#e6d3b8] rounded-[10px] px-[10px] py-[7px] text-[13px] text-[#2b1b14] outline-none"
                    >
                      {ALERT_SOUND_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[11px] font-bold text-[#7a675b]">დრო (წმ)</span>
                    <input
                      type="number"
                      min={3}
                      max={20}
                      value={tier.durationSec}
                      onChange={(e) => {
                        const val = Math.max(3, Math.min(20, parseInt(e.target.value, 10) || 6));
                        setAlertTiers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, durationSec: val } : item))
                        );
                      }}
                      className="bg-white border border-[#e6d3b8] rounded-[10px] px-[10px] py-[7px] text-[13px] font-bold text-[#2b1b14] outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-[6px]">
                  {ALERT_STYLE_OPTIONS.map((opt) => {
                    const active = tier.style === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setAlertTiers((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, style: opt.id } : item))
                          )
                        }
                        className={`inline-flex items-center gap-[6px] rounded-[999px] px-[10px] py-[4px] text-[12px] font-bold cursor-pointer ${
                          active
                            ? 'bg-[#2b1b14] text-white'
                            : 'bg-white border border-[#e6d3b8] text-[#2b1b14]'
                        }`}
                      >
                        <span className={`size-[10px] rounded-full ${opt.swatch}`} />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2.5 Khinkali Club (Monthly Memberships) */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[18px]">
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
                className="bg-white border border-[#e6d3b8] rounded-[10px] px-[12px] py-[8px] font-bold text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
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
                  className="w-[100px] bg-white border border-[#e6d3b8] rounded-[10px] px-[12px] py-[8px] font-bold text-[15px] text-[#c8312b] outline-none focus:border-[#c8312b]"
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
                className="bg-white border border-[#e6d3b8] rounded-[10px] px-[12px] py-[8px] text-[13px] text-[#7a675b] outline-none resize-none focus:border-[#c8312b]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3. Digital Reward + 4. Telegram Bot */}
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">ფაილის / ჯგუფის ბმული</label>
            <input
              type="url"
              value={rewardUrl}
              onChange={(e) => setRewardUrl(e.target.value)}
              placeholder="https://drive.google.com/... ან https://t.me/..."
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="bg-[#fff6e9] border border-[#e6d3b8] rounded-[16px] p-[16px] text-[14px] text-[#7a675b] leading-[22px]">
            <strong className="text-[#2b1b14]">როგორ ჩართო:</strong>
            <br />
            1. მიწერე <code>@userinfobot</code>-ს Telegram-ში შენი <code>Chat ID</code>-ის გასაგებად.
            <br />
            2. ჩასვი Chat ID აქ და შეინახე. სერვერზე <code>TELEGRAM_BOT_TOKEN</code>-ის მითითებისთანავე
            ბოტი ავტომატურად გამოგიგზავნის შეტყობინებებს.
          </div>
        </div>
      </div>
    </SidebarShell>
  );
}
