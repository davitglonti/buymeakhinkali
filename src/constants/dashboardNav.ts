import type { SidebarItem } from '../components/SidebarShell';

export interface NavModuleFlags {
  goalsEnabled?: boolean;
  obsEnabled?: boolean;
  mediaShareEnabled?: boolean;
  greetingEnabled?: boolean;
  membershipEnabled?: boolean;
}

const DASHBOARD_NAV_ITEMS: (Omit<SidebarItem, 'active'> & { moduleKey?: 'greetings' | 'goals' | 'widgets' })[] = [
  // სამუშაო სივრცე
  { label: 'მთავარი', to: '/dashboard', group: 'სამუშაო სივრცე', icon: 'home' },
  { label: 'მხარდამჭერები', to: '/dashboard/supporters', group: 'სამუშაო სივრცე', icon: 'heart' },
  { label: 'გაცემული თანხები', to: '/dashboard/sent', group: 'სამუშაო სივრცე', icon: 'send' },
  { label: 'ანალიტიკა', to: '/dashboard/analytics', group: 'სამუშაო სივრცე', icon: 'chart' },
  { label: 'გადახდები', to: '/dashboard/payments', group: 'სამუშაო სივრცე', icon: 'wallet' },

  // სტრიმი და სერვისები
  { label: 'მოდულები', to: '/dashboard/modules', group: 'სტრიმი და სერვისები', icon: 'grid' },
  { label: 'სადღეგრძელოები', to: '/dashboard/greetings', group: 'სტრიმი და სერვისები', icon: 'toast', moduleKey: 'greetings' },
  { label: 'მიზნები', to: '/dashboard/goal', group: 'სტრიმი და სერვისები', icon: 'target', moduleKey: 'goals' },
  { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets', group: 'სტრიმი და სერვისები', icon: 'stream', moduleKey: 'widgets' },

  // გვერდი
  { label: 'გვერდის რედაქტირება', to: '/dashboard/profile', group: 'გვერდი', icon: 'edit' },
  { label: 'პარამეტრები', to: '/dashboard/settings', group: 'გვერდი', icon: 'settings' },
];

export function isDashboardItemVisible(
  moduleKey: 'greetings' | 'goals' | 'widgets' | undefined,
  active: boolean,
  flags?: NavModuleFlags | null
): boolean {
  if (!moduleKey || active || !flags) return true;
  if (moduleKey === 'greetings') return Boolean(flags.greetingEnabled);
  if (moduleKey === 'goals') return flags.goalsEnabled !== false;
  if (moduleKey === 'widgets') {
    return Boolean(
      flags.obsEnabled !== false || flags.mediaShareEnabled || flags.membershipEnabled
    );
  }
  return true;
}

export function getDashboardNav(activePath: string, flags?: NavModuleFlags | null): SidebarItem[] {
  return DASHBOARD_NAV_ITEMS.filter((item) =>
    isDashboardItemVisible(item.moduleKey, item.to === activePath, flags)
  ).map(({ moduleKey: _moduleKey, ...item }) => ({
    ...item,
    active: item.to === activePath,
  }));
}
