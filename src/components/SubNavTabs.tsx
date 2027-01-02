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
  const gridColsClass = tabs.length === 2 ? 'grid-cols-2' : 'grid-cols-3';
  return (
    <div
      className={`w-full sm:w-fit max-w-full grid ${gridColsClass} sm:inline-flex gap-[4px] bg-white border border-[#e6d3b8] rounded-[999px] p-[4px]`}
    >
      {tabs.map((tab) => {
        const active = pathname === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={`flex items-center justify-center text-center min-w-0 rounded-[999px] px-[6px] sm:px-[18px] py-[8px] sm:py-[7px] text-[11.5px] sm:text-[14px] font-bold whitespace-nowrap no-underline transition-colors ${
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
