import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish, SUPRA_DISHES } from '../data/supraCatalog';
import { useApp } from '../context/AppContext';
import { api, type ApiCustomTier, type ApiMediaQueueItem, type ApiMembershipTier } from '../lib/api';
import { getYouTubeThumb } from '../utils/youtube';

const MAX_CUSTOM_TIERS = 20;

const PRESET_EMOJIS: Record<string, string> = {
  tamada: '👑',
  mtsvadi: '🍢',
  khachapuri: '🧀',
  lobiani: '🥧',
  lobio: '🫘',
  badrijani: '🍆',
  pkhali: '🥗',
  chakhokhbili: '🍲',
  tabaka: '🍗',
  kharcho: '🍜',
  sulguni: '🧀',
  'shotis-puri': '🥖',
  mchadi: '🫓',
  chacha: '🥃',
  tarkhuna: '🥤',
  borjomi: '💧',
  qantsi: '📯',
  churchkhela: '🍇',
  gozinayi: '🍯',
  nazuqi: '🥐',
};

export function WidgetsPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();

  const [goalEnabled, setGoalEnabled] = useState(false);
  const [goalTitle, setGoalTitle] = useState('ამ კვირის მიზანი');
  const [weeklyGoal, setWeeklyGoal] = useState('40');
  const [goalUnit, setGoalUnit] = useState('ხინკალი');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [customTiers, setCustomTiers] = useState<ApiCustomTier[]>([]);
  const [newEmoji, setNewEmoji] = useState('🥟');
  const [newTitle, setNewTitle] = useState('');
  const [newCount, setNewCount] = useState('10');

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

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
    loadMediaQueue();
    const poll = setInterval(loadMediaQueue, 5000);
    return () => clearInterval(poll);
  }, [user, authLoading, navigate, refreshDashboard, loadMediaQueue]);

  useEffect(() => {
    if (!dashboard?.creator) return;
    const c = dashboard.creator;
    const hasGoal = (c.weeklyGoal ?? 0) > 0;
    setGoalEnabled(hasGoal);
    setGoalTitle(c.goalTitle || 'ამ კვირის მიზანი');
    setWeeklyGoal(hasGoal ? String(c.weeklyGoal) : '40');
    setGoalUnit(c.goalUnit || 'ხინკალი');
    setTtsEnabled(c.ttsEnabled !== false);
    setCustomTiers(c.customTiers || []);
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

  const addTier = (emoji: string, title: string, khinkaliCount: number) => {
    if (!title.trim() || customTiers.length >= MAX_CUSTOM_TIERS) return;
    setCustomTiers((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        emoji: emoji.trim() || '🥟',
        title: title.trim(),
        khinkaliCount: Math.max(1, khinkaliCount),
      },
    ]);
  };

  const removeTier = (id: string) => {
    setCustomTiers((prev) => prev.filter((t) => t.id !== id));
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
          weeklyGoal: goalEnabled ? Math.max(1, parseInt(weeklyGoal, 10) || 40) : 0,
          goalUnit: goalUnit.trim() || 'ხინკალი',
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
      ]);
      await Promise.all([refreshDashboard(), loadMediaQueue()]);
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
            OBS ალერტები, მიზნის ზოლი, ქართული მენიუ, ციფრული ბონუსი და Telegram.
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
            const showGoalUrl = goalEnabled && hasSavedGoal;
            return (
              <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="font-bold text-[#2b1b14] text-[15px]">2. Live Goal Bar (მიზანი)</span>
                  {showGoalUrl && (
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

                <label className="inline-flex items-center gap-[8px] text-[13px] font-bold text-[#2b1b14] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={goalEnabled}
                    onChange={(e) => setGoalEnabled(e.target.checked)}
                    className="accent-[#c8312b] size-[16px]"
                  />
                  {goalEnabled ? 'მიზანი აქტიურია' : 'მიზანი გამორთულია'}
                </label>

                {goalEnabled ? (
                  <div className="flex flex-col gap-[8px]">
                    <div className="flex gap-[8px]">
                      <input
                        type="text"
                        value={goalTitle}
                        onChange={(e) => setGoalTitle(e.target.value)}
                        placeholder="მაგ. ახალი მიკროფონისთვის"
                        className="flex-1 bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] text-[14px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={weeklyGoal}
                        onChange={(e) => setWeeklyGoal(e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
                        placeholder="40"
                        aria-label="მიზნის რაოდენობა"
                        className="w-[84px] bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[8px] text-[14px] font-bold text-[#c8312b] outline-none focus:border-[#c8312b]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-[5px]">
                      {['ხინკალი', 'ხაჭაპური', 'ლობიანი', 'მწვადი', 'ჭაჭა', '₾'].map((unit) => {
                        const active = goalUnit.trim() === unit;
                        return (
                          <button
                            key={unit}
                            type="button"
                            onClick={() => setGoalUnit(unit)}
                            className={`rounded-[999px] px-[10px] py-[4px] text-[11px] font-bold transition-colors cursor-pointer ${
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

                    {showGoalUrl ? (
                      <div className="flex items-center gap-[8px] pt-[2px]">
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
                    ) : (
                      <p className="m-0 rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[8px] text-[12px] font-semibold text-[#7a675b]">
                        შეინახე ცვლილებები ქვემოთ, რომ მიიღო OBS ბმული და პროგრეს-ბარი გამოჩნდეს გვერდზე.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="m-0 rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[8px] text-[12px] text-[#7a675b]">
                    OBS ბმული და პროგრეს-ბარი გამოჩნდება მას შემდეგ, რაც მიზანს ჩართავ და შეინახავ.
                  </p>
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

      {/* 2. Custom Georgian Menu Tiers */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[18px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[8px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">ქართული მენიუ (Custom Tiers)</h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
              დაამატე სპეციალური „კერძები“ — დონატორი 1 კლიკით აირჩევს შენს გვერდზე.
            </p>
          </div>
          <span className="text-[13px] font-bold text-[#7a675b] whitespace-nowrap">
            {customTiers.length} / {MAX_CUSTOM_TIERS}
          </span>
        </div>

        {/* All 20 Figma Supra Quick Presets */}
        <div className="flex flex-wrap gap-[8px]">
          {SUPRA_DISHES.map((dish) => {
            const alreadyAdded = customTiers.some(
              (t) => t.title.trim().toLowerCase() === dish.name.toLowerCase()
            );
            const emoji = PRESET_EMOJIS[dish.id] || '🥟';
            const price = dish.defaultKhinkali * (dashboard?.creator.khinkaliPrice ?? 1);
            return (
              <button
                key={dish.id}
                type="button"
                disabled={alreadyAdded || customTiers.length >= MAX_CUSTOM_TIERS}
                onClick={() => addTier(emoji, dish.name, dish.defaultKhinkali)}
                className={`inline-flex items-center gap-[6px] rounded-[999px] px-[12px] py-[6px] text-[12px] font-bold transition-colors ${
                  alreadyAdded
                    ? 'bg-[#e3f2e7] border border-[#3f7d4e]/30 text-[#3f7d4e] cursor-default'
                    : dish.isVip
                      ? 'bg-[#fffaf0] border border-[#d49617] text-[#2b1b14] hover:bg-[#fdeec8] cursor-pointer disabled:opacity-50'
                      : 'bg-[#fff6e9] border border-[#e6d3b8] text-[#2b1b14] hover:border-[#c8312b] cursor-pointer disabled:opacity-50'
                }`}
              >
                <SupraIllustration id={dish.id} size={18} />
                <span>
                  {alreadyAdded ? '✓ ' : '+ '}
                  {dish.name} ({price} ₾)
                </span>
              </button>
            );
          })}
        </div>

        {/* Active tiers */}
        {customTiers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
            {customTiers.map((t) => {
              const matchedDish = findSupraDish(t.title);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-[12px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[16px] px-[16px] py-[12px]"
                >
                  <div className="flex items-center gap-[10px] min-w-0">
                    {matchedDish ? (
                      <SupraIllustration id={matchedDish.id} size={32} />
                    ) : (
                      <span className="text-[22px]">{t.emoji}</span>
                    )}
                    <div className="min-w-0">
                      <p className="m-0 font-bold text-[#2b1b14] text-[15px] truncate">{t.title}</p>
                      <p className="m-0 text-[#7a675b] text-[13px]">
                        {t.khinkaliCount} ხინკალი ·{' '}
                        {t.khinkaliCount * (dashboard?.creator.khinkaliPrice ?? 1)} ₾
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTier(t.id)}
                    className="text-[13px] font-bold text-[#c8312b] bg-[#fdecea] rounded-[999px] px-[12px] py-[5px] cursor-pointer"
                  >
                    წაშლა
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Add custom tier */}
        <div className="flex flex-col sm:flex-row gap-[10px]">
          <input
            type="text"
            value={newEmoji}
            onChange={(e) => setNewEmoji(e.target.value)}
            className="w-full sm:w-[70px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[12px] py-[12px] text-center text-[18px] outline-none"
            aria-label="ემოჯი"
          />
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="მაგ. მეგრული ხაჭაპური"
            className="flex-1 bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
          />
          <input
            type="text"
            inputMode="numeric"
            value={newCount}
            onChange={(e) => setNewCount(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="ხინკალი"
            aria-label="ფასი ხინკლებში"
            className="w-full sm:w-[110px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
          <Button
            type="button"
            variant="secondary"
            disabled={customTiers.length >= MAX_CUSTOM_TIERS}
            onClick={() => {
              addTier(newEmoji, newTitle, parseInt(newCount, 10) || 10);
              setNewTitle('');
            }}
          >
            დამატება
          </Button>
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
