import type { SidebarItem } from '../components/SidebarShell';

export interface NavModuleFlags {
  goalsEnabled?: boolean;
  obsEnabled?: boolean;
  mediaShareEnabled?: boolean;
  greetingEnabled?: boolean;
  membershipEnabled?: boolean;
}

const DASHBOARD_NAV_ITEMS: Omit<SidebarItem, 'active'>[] = [
  // სამუშაო სივრცე
  { label: 'მთავარი', to: '/dashboard', group: 'სამუშაო სივრცე', icon: 'home' },
  { label: 'მხარდამჭერები', to: '/dashboard/supporters', group: 'სამუშაო სივრცე', icon: 'heart' },
  { label: 'ანალიტიკა', to: '/dashboard/analytics', group: 'სამუშაო სივრცე', icon: 'chart' },
  { label: 'გადახდები', to: '/dashboard/payments', group: 'სამუშაო სივრცე', icon: 'wallet' },

  // სტრიმი და სერვისები (ყველა პუნქტი ყოველთვის ხილვადია; OFF ბეჯით ჩანს სტატუსი)
  { label: 'მიზნები', to: '/dashboard/goal', group: 'სტრიმი და სერვისები', icon: 'target' },
  { label: 'სადღეგრძელოები', to: '/dashboard/greetings', group: 'სტრიმი და სერვისები', icon: 'toast' },
  { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets', group: 'სტრიმი და სერვისები', icon: 'stream' },
  { label: 'მოდულები', to: '/dashboard/modules', group: 'სტრიმი და სერვისები', icon: 'grid' },

  // გვერდი და მე
  { label: 'გვერდის რედაქტირება', to: '/dashboard/profile', group: 'გვერდი და მე', icon: 'edit' },
  { label: 'გაცემული თანხები', to: '/dashboard/sent', group: 'გვერდი და მე', icon: 'send' },
  { label: 'პარამეტრები', to: '/dashboard/settings', group: 'გვერდი და მე', icon: 'settings' },
];

export function isDashboardItemVisible(
  _moduleKey: string | undefined,
  _active: boolean,
  _flags?: NavModuleFlags | null
): boolean {
  return true;
}

export function getDashboardNav(activePath: string, _flags?: NavModuleFlags | null): SidebarItem[] {
  return DASHBOARD_NAV_ITEMS.map((item) => ({
    ...item,
    active: item.to === activePath,
  }));
}
