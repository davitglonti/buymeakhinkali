import type { SidebarItem } from '../components/SidebarShell';

const DASHBOARD_NAV_ITEMS: Omit<SidebarItem, 'active'>[] = [
  // სამუშაო სივრცე
  { label: 'მთავარი', to: '/dashboard', group: 'სამუშაო სივრცე', icon: 'home' },
  { label: 'მხარდამჭერები', to: '/dashboard/supporters', group: 'სამუშაო სივრცე', icon: 'heart' },
  { label: 'ანალიტიკა', to: '/dashboard/analytics', group: 'სამუშაო სივრცე', icon: 'chart' },
  { label: 'გადახდები', to: '/dashboard/payments', group: 'სამუშაო სივრცე', icon: 'wallet' },

  // სტრიმი და სერვისები
  { label: 'სადღეგრძელოები', to: '/dashboard/greetings', group: 'სტრიმი და სერვისები', icon: 'toast' },
  { label: 'მიზნები', to: '/dashboard/goal', group: 'სტრიმი და სერვისები', icon: 'target' },
  { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets', group: 'სტრიმი და სერვისები', icon: 'stream' },

  // გვერდი
  { label: 'გვერდის რედაქტირება', to: '/dashboard/profile', group: 'გვერდი', icon: 'edit' },
  { label: 'პარამეტრები', to: '/dashboard/settings', group: 'გვერდი', icon: 'settings' },
];

export function getDashboardNav(activePath: string): SidebarItem[] {
  return DASHBOARD_NAV_ITEMS.map((item) => ({
    ...item,
    active: item.to === activePath,
  }));
}
