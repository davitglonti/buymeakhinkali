import type { SidebarItem } from '../components/SidebarShell';

const DASHBOARD_NAV_ITEMS: Omit<SidebarItem, 'active'>[] = [
  { label: 'მთავარი', to: '/dashboard' },
  { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
  { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
  { label: 'მიზნები', to: '/dashboard/goal' },
  { label: 'ანალიტიკა', to: '/dashboard/analytics' },
  { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
  { label: 'გადახდები', to: '/dashboard/payments' },
  { label: 'გვერდის რედაქტირება', to: '/dashboard/profile' },
  { label: 'პარამეტრები', to: '/dashboard/settings' },
];

export function getDashboardNav(activePath: string): SidebarItem[] {
  return DASHBOARD_NAV_ITEMS.map((item) => ({
    ...item,
    active: item.to === activePath,
  }));
}
