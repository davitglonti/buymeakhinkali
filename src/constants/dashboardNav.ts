import type { SidebarItem } from '../components/SidebarShell';

export interface NavModuleFlags {
  goalsEnabled?: boolean;
  obsEnabled?: boolean;
  mediaShareEnabled?: boolean;
  greetingEnabled?: boolean;
  membershipEnabled?: boolean;
}

const DASHBOARD_NAV_ITEMS: Omit<SidebarItem, 'active'>[] = [
  // მუშაობა
  { label: 'მთავარი', to: '/dashboard', group: 'მუშაობა', icon: 'home' },
  { label: 'მხარდამჭერები', to: '/dashboard/supporters', group: 'მუშაობა', icon: 'heart' },
  { label: 'გადახდები', to: '/dashboard/payments', group: 'მუშაობა', icon: 'wallet' },

  // სერვისები (ყველა პუნქტი ყოველთვის ხილვადია; OFF ბეჯით ჩანს სტატუსი)
  { label: 'მიზნები', to: '/dashboard/goal', group: 'სერვისები', icon: 'target' },
  { label: 'სადღეგრძელოები', to: '/dashboard/greetings', group: 'სერვისები', icon: 'toast' },
  { label: 'სტრიმი და კლუბი', to: '/dashboard/widgets', group: 'სერვისები', icon: 'stream' },

  // ანგარიში
  { label: 'ჩემი დონაციები და VIP', to: '/dashboard/sent', group: 'ანგარიში', icon: 'send' },
  { label: 'გვერდი და პარამეტრები', to: '/dashboard/profile', group: 'ანგარიში', icon: 'settings' },
];

const PARENT_ROUTE_MAP: Record<string, string> = {
  '/dashboard/analytics': '/dashboard/supporters',
  '/dashboard/modules': '/dashboard/profile',
  '/dashboard/settings': '/dashboard/profile',
};

export function isDashboardItemVisible(
  _moduleKey: string | undefined,
  _active: boolean,
  _flags?: NavModuleFlags | null
): boolean {
  return true;
}

export function getDashboardNav(activePath: string, _flags?: NavModuleFlags | null): SidebarItem[] {
  const effectivePath = PARENT_ROUTE_MAP[activePath] || activePath;
  return DASHBOARD_NAV_ITEMS.map((item) => ({
    ...item,
    active: item.to === effectivePath,
  }));
}
