import { Link, useLocation } from 'react-router-dom';

export interface SubNavTab {
  label: string;
  to: string;
}

export const SUPPORTERS_SUB_TABS: SubNavTab[] = [
  { label: 'სია', to: '/dashboard/supporters' },
  { label: 'ანალიტიკა', to: '/dashboard/analytics' },
];

export const ACCOUNT_SETTINGS_SUB_TABS: SubNavTab[] = [
  { label: 'პროფილი', to: '/dashboard/profile' },
  { label: 'მოდულები', to: '/dashboard/modules' },
  { label: 'პარამეტრები', to: '/dashboard/settings' },
];

export function SubNavTabs({ tabs }: { tabs: SubNavTab[] }) {
  const { pathname } = useLocation();
  return (
    <div className="inline-flex flex-wrap gap-[4px] bg-white border border-[#e6d3b8] rounded-[999px] p-[4px] w-fit max-w-full">
      {tabs.map((tab) => {
        const active = pathname === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={`rounded-[999px] px-[14px] sm:px-[18px] py-[7px] text-[13px] sm:text-[14px] font-bold whitespace-nowrap no-underline transition-colors ${
              active
                ? 'bg-[#c8312b] text-white'
                : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
