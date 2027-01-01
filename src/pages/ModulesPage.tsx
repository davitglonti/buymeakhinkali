import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { ACCOUNT_SETTINGS_SUB_TABS, SubNavTabs } from '../components/SubNavTabs';
import { getDashboardNav } from '../constants/dashboardNav';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

type ModuleKey =
  | 'goalsEnabled'
  | 'obsEnabled'
  | 'mediaShareEnabled'
  | 'greetingEnabled'
  | 'membershipEnabled';

interface ModuleCardConfig {
  key: ModuleKey;
  title: string;
  desc: string;
  configTo: string;
  configLabel: string;
  recommendedFor: string;
}

const MODULES: ModuleCardConfig[] = [
  {
    key: 'goalsEnabled',
    title: 'მიზნები',
    desc: 'ერთი ან რამდენიმე მიზნის ზოლი საჯარო გვერდზე და OBS-ში.',
    configTo: '/dashboard/goal',
    configLabel: 'მიზნების მართვა →',
    recommendedFor: 'ყველასთვის',
  },
  {
    key: 'obsEnabled',
    title: 'OBS ლაივ ალერტები',
    desc: 'დონაციის ანიმაცია, ხმით წაკითხვა (TTS), GIF-ები და დიზაინი თანხის მიხედვით.',
    configTo: '/dashboard/widgets?tab=alerts',
    configLabel: 'OBS ვიჯეტები →',
    recommendedFor: 'სტრიმერებისთვის',
  },
  {
    key: 'mediaShareEnabled',
    title: 'ქეიფი (ვიდეო სტრიმზე)',
    desc: 'მაყურებლები აგზავნიან YouTube ვიდეოებს შენს სტრიმზე გაშვება/გამოტოვების კონტროლით.',
    configTo: '/dashboard/widgets?tab=media',
    configLabel: 'ქეიფის პარამეტრები →',
    recommendedFor: 'სტრიმერებისთვის',
  },
  {
    key: 'membershipEnabled',
    title: 'ხინკლის კლუბი (წევრობა)',
    desc: 'ყოველთვიური მხარდამჭერები, ბრინჯაო/ვერცხლი/ოქროს ბეჯები, VIP GIF და ტიტრები.',
    configTo: '/dashboard/widgets?tab=club',
    configLabel: 'კლუბის პაკეტები →',
    recommendedFor: 'კრეატორებისთვის',
  },
  {
    key: 'greetingEnabled',
    title: 'ვიდეო-სადღეგრძელოები',
    desc: 'პერსონალური ვიდეო-მილოცვის შეკვეთები 12-საათიანი უსაფრთხო შენახვით.',
    configTo: '/dashboard/greetings',
    configLabel: 'სადღეგრძელოების მართვა →',
    recommendedFor: 'ინფლუენსერებისთვის',
  },
];

export function ModulesPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const [busyKey, setBusyKey] = useState<ModuleKey | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'მოდულები — BuyMeAKhinkali';
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
  }, [user, authLoading, navigate, refreshDashboard]);

  const creator = dashboard?.creator;

  const isEnabled = (key: ModuleKey): boolean => {
    if (!creator) return false;
    switch (key) {
      case 'goalsEnabled':
        return creator.goalsEnabled !== false;
      case 'obsEnabled':
        return creator.obsEnabled !== false;
      case 'mediaShareEnabled':
        return Boolean(creator.mediaShareEnabled);
      case 'greetingEnabled':
        return Boolean(creator.greetingEnabled);
      case 'membershipEnabled':
        return Boolean(creator.membershipEnabled);
    }
  };

  const handleToggle = async (mod: ModuleCardConfig) => {
    if (!creator || busyKey) return;
    const nextValue = !isEnabled(mod.key);
    setBusyKey(mod.key);
    setError(null);
    try {
      await api.updateModules({ [mod.key]: nextValue });
      await refreshDashboard();
      setToast(`${mod.title}: ${nextValue ? 'ჩართულია ✓' : 'გამორთულია'}`);
      setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'განახლება ვერ მოხერხდა');
    } finally {
      setBusyKey(null);
    }
  };

  const activeCount = MODULES.filter((m) => isEnabled(m.key)).length;
  const sidebarItems = getDashboardNav('/dashboard/modules');

  return (
    <SidebarShell items={sidebarItems}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[12px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            მოდულები
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px] sm:text-[16px]">
            ჩართე ან გამორთე ფუნქციები ერთი წკაპით — გამორთული სექციები ქრება საჯარო გვერდიდან, მენიუში კი OFF ბეჯით ჩანს.
          </p>
        </div>
        <span className="self-start sm:self-auto rounded-[999px] bg-[#fbe9cf] text-[#c8312b] px-[14px] py-[6px] text-[13px] font-black whitespace-nowrap">
          ჩართულია {activeCount} / {MODULES.length}
        </span>
      </div>

      <SubNavTabs tabs={ACCOUNT_SETTINGS_SUB_TABS} />

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/25 text-[#3f7d4e] rounded-[18px] px-[18px] py-[12px] text-[14px] font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/25 text-[#c8312b] rounded-[18px] px-[18px] py-[12px] text-[14px] font-bold">
          {error}
        </div>
      )}

      {/* Always-on core card */}
      <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[24px] p-[20px] sm:p-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div className="flex flex-col gap-[4px]">
          <div className="flex items-center gap-[8px] flex-wrap">
            <h2 className="m-0 font-bold text-[#2b1b14] text-[17px]">
              ბირთვი: ხინკალი და ქართული სუფრა
            </h2>
            <span className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[10px] py-[2px] text-[11px] font-black">
              ყოველთვის ჩართულია
            </span>
          </div>
          <p className="m-0 text-[14px] text-[#7a675b]">
            სწრაფი მხარდაჭერა, 20 ქართული კერძი, დონატორების სია, QR კოდი და ანალიტიკა.
          </p>
        </div>
        <Link
          to="/dashboard/profile"
          className="text-[14px] font-bold text-[#c8312b] hover:underline no-underline whitespace-nowrap"
        >
          გვერდის რედაქტირება →
        </Link>
      </div>

      {/* Toggleable modules grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] w-full">
        {MODULES.map((mod) => {
          const enabled = isEnabled(mod.key);
          const busy = busyKey === mod.key;
          return (
            <div
              key={mod.key}
              className={`bg-white border rounded-[24px] p-[22px] flex flex-col gap-[12px] transition-all ${
                enabled
                  ? 'border-[#3f7d4e]/45 shadow-[0_8px_24px_rgba(63,125,78,0.06)]'
                  : 'border-[#e6d3b8]'
              }`}
            >
              <div className="flex items-start justify-between gap-[12px]">
                <div className="flex flex-col gap-[4px] min-w-0">
                  <div className="flex items-center gap-[8px] flex-wrap">
                    <h3 className="m-0 font-extrabold text-[#2b1b14] text-[17px]">
                      {mod.title}
                    </h3>
                    <span
                      className={`rounded-[999px] px-[9px] py-[2px] text-[11px] font-black ${
                        enabled
                          ? 'bg-[#e3f2e7] text-[#3f7d4e]'
                          : 'bg-[#fff6e9] text-[#7a675b] border border-[#e6d3b8]'
                      }`}
                    >
                      {enabled ? 'ჩართულია' : 'გამორთულია'}
                    </span>
                  </div>
                  <span className="text-[12px] font-bold text-[#8e7a6c]">
                    {mod.recommendedFor}
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`${mod.title} ჩართვა/გამორთვა`}
                  disabled={busy || !creator}
                  onClick={() => handleToggle(mod)}
                  className={`relative w-[52px] h-[30px] rounded-[999px] shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
                    enabled ? 'bg-[#3f7d4e]' : 'bg-[#d9c3a5]'
                  }`}
                >
                  <span
                    className={`absolute top-[3px] size-[24px] rounded-full bg-white shadow transition-all ${
                      enabled ? 'left-[25px]' : 'left-[3px]'
                    }`}
                  />
                </button>
              </div>

              <p className="m-0 text-[14px] text-[#7a675b] leading-relaxed flex-1">
                {mod.desc}
              </p>

              <div className="pt-[6px] border-t border-[#e6d3b8]/60 flex items-center justify-between gap-[8px]">
                {enabled ? (
                  <Link
                    to={mod.configTo}
                    className="text-[13px] font-bold text-[#c8312b] hover:underline no-underline"
                  >
                    {mod.configLabel}
                  </Link>
                ) : (
                  <span className="text-[12px] text-[#8e7a6c]">
                    ჩართე დაყენებისთვის
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-start">
        <Link
          to="/onboarding"
          className="text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] no-underline"
        >
          ↺ ავტორის ტიპის თავიდან არჩევა (სწრაფი მოწყობა)
        </Link>
      </div>
    </SidebarShell>
  );
}
