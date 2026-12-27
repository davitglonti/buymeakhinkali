import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { SkeletonBlock } from '../components/Skeleton';
import { useApp } from '../context/AppContext';
import { api, type ApiGreetingItem, type ApiGreetingSettings } from '../lib/api';

export function GreetingsPage() {
  const { user, authLoading, refreshDashboard } = useApp();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<ApiGreetingSettings>({
    greetingEnabled: true,
    greetingPriceGel: 50,
    greetingTurnaroundDays: 3,
    greetingRushEnabled: true,
  });
  const [summary, setSummary] = useState({
    pendingCount: 0,
    awaitingConfirmCount: 0,
    pendingEscrowGel: 0,
    deliveredCount: 0,
    deliveredGel: 0,
  });
  const [items, setItems] = useState<ApiGreetingItem[]>([]);

  const [savingSettings, setSavingSettings] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Per-order delivery inputs
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [creatorNotes, setCreatorNotes] = useState<Record<string, string>>({});

  const loadGreetings = useCallback(async () => {
    try {
      const res = await api.getMyGreetings();
      setSettings(res.settings);
      setSummary(res.summary);
      setItems(res.greetings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შეკვეთების ჩატვირთვა ვერ მოხერხდა');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'სადღეგრძელოები — BuyMeAKhinkali';
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    loadGreetings();
  }, [user, authLoading, navigate, loadGreetings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      const res = await api.updateGreetingSettings(settings);
      setSettings(res.settings);
      await refreshDashboard();
      showToast('სადღეგრძელოს პარამეტრები შენახულია ✓');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUploadVideoFile = async (id: string, file: File | undefined) => {
    if (!file) return;
    setBusyId(id);
    setError(null);
    try {
      await api.deliverGreetingFile(id, file, creatorNotes[id] || '');
      await loadGreetings();
      await refreshDashboard();
      showToast('ვიდეო აიტვირთა! თანხა ბალანსზე ჩაირიცხება მიღების დადასტურებისთანავე (ან 12 სთ-ში ავტომატურად) 🥂');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ვიდეოს ატვირთვა ვერ მოხერხდა');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeliverUrl = async (id: string) => {
    const url = (videoUrls[id] || '').trim();
    if (!url) {
      setError('ჩასვი ვიდეოს ბმული ან ატვირთე ვიდეო ფაილი');
      return;
    }
    setBusyId(id);
    setError(null);
    try {
      await api.deliverGreetingUrl(id, url, creatorNotes[id] || '');
      await loadGreetings();
      await refreshDashboard();
      showToast('ვიდეო გაგზავნილია! თანხა ჩაირიცხება დადასტურებისთანავე ან 12 სთ-ში ავტომატურად 🥂');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'გაგზავნა ვერ მოხერხდა');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await api.rejectGreeting(id, 'ავტორმა შეკვეთა ვერ მიიღო — თანხა დაგიბრუნდებათ.');
      await loadGreetings();
      showToast('შეკვეთა უარყოფილია (თანხა დაბრუნდება)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'უარყოფა ვერ მოხერხდა');
    } finally {
      setBusyId(null);
    }
  };

  const copyGiftLink = async (code: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/g/${code}`);
    } catch {
      // ignore
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard' },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings', active: true },
    { label: 'მიზნები', to: '/dashboard/goal' },
    { label: 'ანალიტიკა', to: '/dashboard/analytics' },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
    { label: 'პარამეტრები', to: '/dashboard/settings' },
  ];

  const rushPrice = Math.round(settings.greetingPriceGel * 1.5);

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col gap-[4px]">
        <h1 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
          🥂 პერსონალური სადღეგრძელოები
        </h1>
        <p className="m-0 font-normal text-[#7a675b] text-[16px]">
          მიიღე ვიდეო-მილოცვების შეკვეთები — თანხა ბალანსზე ჩაირიცხება მიმღების დადასტურებისთანავე ან 12 საათში ავტომატურად.
        </p>
      </div>

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/30 text-[#3f7d4e] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
          {error}
        </div>
      )}

      {/* Escrow & Delivered KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[14px]">
        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">მოლოდინში</span>
          <span className="font-black text-[28px] text-[#c8312b]">{summary.pendingCount}</span>
        </div>
        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">დაბლოკილია (Escrow)</span>
          <span className="font-black text-[28px] text-[#2b1b14]">{summary.pendingEscrowGel} ₾</span>
        </div>
        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">ჩაბარებული</span>
          <span className="font-black text-[28px] text-[#3f7d4e]">{summary.deliveredCount}</span>
        </div>
        <div className="bg-white border border-[#e6d3b8] rounded-[20px] p-[20px] flex flex-col gap-[4px]">
          <span className="text-[13px] font-bold text-[#7a675b]">მიღებული შემოსავალი</span>
          <span className="font-black text-[28px] text-[#3f7d4e]">{summary.deliveredGel} ₾</span>
        </div>
      </div>

      {/* Settings Card */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] lg:p-[28px] flex flex-col gap-[18px]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[10px]">
          <div>
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">სადღეგრძელოს პარამეტრები</h2>
            <p className="m-0 text-[#7a675b] text-[14px] mt-[2px]">
              დააყენე შენი ფასი და შესრულების ვადა — ეს ავტომატურად გამოჩნდება შენს გვერდზე.
            </p>
          </div>
          <label className="inline-flex items-center gap-[8px] font-bold text-[14px] text-[#2b1b14] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.greetingEnabled}
              onChange={(e) => setSettings((s) => ({ ...s, greetingEnabled: e.target.checked }))}
              className="size-[18px] accent-[#c8312b]"
            />
            შეკვეთების მიღება ჩართულია
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[13px]">სტანდარტული ფასი (₾)</label>
            <input
              type="number"
              min={5}
              max={5000}
              value={settings.greetingPriceGel}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  greetingPriceGel: Math.max(5, parseInt(e.target.value, 10) || 5),
                }))
              }
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[10px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[13px]">შესრულების ვადა (დღე)</label>
            <input
              type="number"
              min={1}
              max={14}
              value={settings.greetingTurnaroundDays}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  greetingTurnaroundDays: Math.min(14, Math.max(1, parseInt(e.target.value, 10) || 1)),
                }))
              }
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[10px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col justify-end pb-[6px]">
            <label className="inline-flex items-center gap-[8px] font-bold text-[14px] text-[#2b1b14] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.greetingRushEnabled}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, greetingRushEnabled: e.target.checked }))
                }
                className="size-[16px] accent-[#c8312b]"
              />
              ⚡ 24 სთ სასწრაფო ({rushPrice} ₾)
            </label>
          </div>
        </div>

        <div>
          <Button type="submit" disabled={savingSettings}>
            {savingSettings ? 'ინახება...' : 'პარამეტრების შენახვა'}
          </Button>
        </div>
      </form>

      {/* Orders List */}
      <div className="flex flex-col gap-[14px]">
        <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
          შეკვეთები ({items.length})
        </h2>

        {loading ? (
          <SkeletonBlock className="h-[140px] w-full rounded-[24px]" />
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] text-center text-[#7a675b] text-[15px]">
            სადღეგრძელოს შეკვეთები ჯერ არ შემოსულა. გააზიარე შენი გვერდი „🥂 სადღეგრძელო“ ტაბით!
          </div>
        ) : (
          items.map((item) => {
            const isPending = item.status === 'pending';
            const isDelivered = item.status === 'delivered';
            const isConfirmed = item.status === 'confirmed';
            const isDisputed = item.status === 'disputed';
            return (
              <div
                key={item.id}
                className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] lg:p-[26px] flex flex-col gap-[14px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-[10px]">
                  <div className="flex flex-wrap items-center gap-[8px]">
                    <span className="rounded-[999px] bg-[#fbe9cf] text-[#2b1b14] px-[12px] py-[4px] text-[13px] font-bold">
                      {item.occasion}
                    </span>
                    {item.isRush && (
                      <span className="rounded-[999px] bg-[#fdecea] text-[#c8312b] px-[10px] py-[4px] text-[12px] font-extrabold">
                        ⚡ სასწრაფო 24 სთ
                      </span>
                    )}
                    <span
                      className={`rounded-[999px] px-[10px] py-[4px] text-[12px] font-bold ${
                        isConfirmed
                          ? 'bg-[#e3f2e7] text-[#3f7d4e]'
                          : isDelivered
                            ? 'bg-[#fbe9cf] text-[#b45309]'
                            : isDisputed
                              ? 'bg-[#fdecea] text-[#c8312b]'
                              : isPending
                                ? 'bg-[#fff6e9] text-[#c8312b] border border-[#e6d3b8]'
                                : 'bg-[#fdecea] text-[#7a675b]'
                      }`}
                    >
                      {isConfirmed
                        ? '✓ დადასტურებულია (ბალანსზეა)'
                        : isDelivered
                          ? '🕒 გაგზავნილია · 12 სთ დადასტურება'
                          : isDisputed
                            ? '⚠ გასაჩივრებულია'
                            : isPending
                              ? '⏳ მოლოდინში (Escrow)'
                              : '✕ უარყოფილია'}
                    </span>
                  </div>
                  <div className="flex items-center gap-[12px]">
                    <span className="text-[13px] text-[#7a675b]">{item.createdAt}</span>
                    <span className="font-black text-[20px] text-[#c8312b]">
                      {item.amountGel} ₾
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-[10px] rounded-[16px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] text-[14px]">
                  <div>
                    <span className="text-[#7a675b] text-[12px] block">ვისთვისაა</span>
                    <strong className="text-[#2b1b14]">{item.recipientName}</strong>
                  </div>
                  <div>
                    <span className="text-[#7a675b] text-[12px] block">ვისგანაა</span>
                    <strong className="text-[#2b1b14]">{item.buyerName}</strong>
                  </div>
                  <div>
                    <span className="text-[#7a675b] text-[12px] block">კონტაქტი</span>
                    <strong className="text-[#2b1b14] break-all">{item.buyerContact}</strong>
                  </div>
                </div>

                <p className="m-0 text-[#2b1b14] text-[15px] leading-[24px] bg-[#fff6e9] rounded-[14px] px-[16px] py-[12px]">
                  „{item.instructions}“
                </p>

                {isPending && (
                  <div className="flex flex-col gap-[10px] pt-[6px] border-t border-[#f0e2cc]">
                    <input
                      type="text"
                      value={creatorNotes[item.id] || ''}
                      onChange={(e) =>
                        setCreatorNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="პირადი მინაწერი (არასავალდებულო, მაგ. გილოცავ ნინო! 🥂)"
                      className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[10px] text-[14px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                    />

                    <div className="flex flex-col lg:flex-row gap-[10px] items-stretch lg:items-center">
                      <label className="inline-flex items-center justify-center gap-[8px] rounded-[999px] bg-[#c8312b] text-white font-bold text-[14px] px-[20px] py-[11px] cursor-pointer hover:opacity-90 shrink-0">
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          disabled={busyId === item.id}
                          onChange={(e) => handleUploadVideoFile(item.id, e.target.files?.[0])}
                          className="hidden"
                        />
                        {busyId === item.id ? 'იტვირთება...' : '📹 ატვირთე ვიდეო (MP4/MOV)'}
                      </label>

                      <span className="text-[12px] font-bold text-[#7a675b] text-center">ან</span>

                      <div className="flex-1 flex gap-[8px]">
                        <input
                          type="url"
                          value={videoUrls[item.id] || ''}
                          onChange={(e) =>
                            setVideoUrls((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="ჩასვი ვიდეოს ბმული (YouTube / MP4)"
                          className="flex-1 bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[14px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busyId === item.id}
                          onClick={() => handleDeliverUrl(item.id)}
                          className="px-[16px] py-[9px] text-[13px]"
                        >
                          გაგზავნა
                        </Button>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleReject(item.id)}
                        className="rounded-[999px] border border-[#e6d3b8] bg-white px-[14px] py-[10px] text-[13px] font-bold text-[#7a675b] hover:text-[#c8312b] hover:border-[#c8312b] shrink-0"
                      >
                        უარყოფა
                      </button>
                    </div>
                  </div>
                )}

                {(isDelivered || isConfirmed || isDisputed) && (
                  <div className="flex flex-wrap items-center justify-between gap-[10px] pt-[6px] border-t border-[#f0e2cc]">
                    <span
                      className={`text-[13px] font-bold ${
                        isConfirmed
                          ? 'text-[#3f7d4e]'
                          : isDisputed
                            ? 'text-[#c8312b]'
                            : 'text-[#7a675b]'
                      }`}
                    >
                      {isConfirmed
                        ? `დადასტურდა: ${item.confirmedAt || item.deliveredAt} · თანხა დაემატა ბალანსს`
                        : isDisputed
                          ? `გასაჩივრებულია: ${item.disputeReason}`
                          : `გაგზავნილია (${item.deliveredAt}) · ელოდება მიმღების დადასტურებას (მაქს. 12 სთ)`}
                    </span>
                    <div className="flex items-center gap-[8px]">
                      <Link
                        to={`/g/${item.code}`}
                        target="_blank"
                        className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[7px] text-[13px] font-bold text-[#c8312b] no-underline hover:opacity-90"
                      >
                        სასაჩუქრე გვერდი ↗
                      </Link>
                      <button
                        type="button"
                        onClick={() => copyGiftLink(item.code)}
                        className="rounded-[999px] border border-[#e6d3b8] bg-white px-[14px] py-[7px] text-[13px] font-bold text-[#2b1b14]"
                      >
                        {copiedCode === item.code ? 'დაკოპირდა ✓' : 'ბმულის კოპირება'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </SidebarShell>
  );
}
