import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { useApp } from '../context/AppContext';

export type SidebarIconName =
  | 'home'
  | 'heart'
  | 'chart'
  | 'wallet'
  | 'toast'
  | 'target'
  | 'stream'
  | 'edit'
  | 'settings'
  | 'users'
  | 'shield'
  | 'grid'
  | 'send';

export interface SidebarItem {
  label: string;
  to: string;
  active?: boolean;
  group?: string;
  icon?: SidebarIconName;
}

interface SidebarShellProps {
  items: SidebarItem[];
  children: React.ReactNode;
}

function SidebarIcon({ name, active }: { name: SidebarIconName; active?: boolean }) {
  const cls = `size-[18px] shrink-0 ${active ? 'text-[#c8312b]' : 'text-[#7a675b]'}`;
  switch (name) {
    case 'home':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 10v10h14V10" />
        </svg>
      );
    case 'heart':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
        </svg>
      );
    case 'chart':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20V10" />
          <path d="M10 20V4" />
          <path d="M16 20v-7" />
          <path d="M22 20H2" />
        </svg>
      );
    case 'wallet':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
          <path d="M16 14h2" />
        </svg>
      );
    case 'toast':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 22h8" />
          <path d="M12 15v7" />
          <path d="M6 3h12l-1.5 7.5A4.6 4.6 0 0 1 12 15a4.6 4.6 0 0 1-4.5-4.5L6 3z" />
        </svg>
      );
    case 'target':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'stream':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="13" rx="2" />
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="m10 8.5 5 2-5 2v-4z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'edit':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
        </svg>
      );
    case 'settings':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'users':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'shield':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case 'grid':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'send':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 2 11 13" />
          <path d="M22 2 15 22l-4-9-9-4 20-7z" />
        </svg>
      );
  }
}

export function SidebarShell({ items, children }: SidebarShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, dashboard, logout } = useApp();
  const navigate = useNavigate();

  const mySlug = dashboard?.creator.slug || user?.slug || '';
  const avatarUrl = dashboard?.creator.avatarUrl || null;
  const userInitial = (
    dashboard?.creator.initial ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const groups = useMemo(() => {
    const map = new Map<string, SidebarItem[]>();
    for (const item of items) {
      const key = item.group || '';
      const arr = map.get(key) ?? [];
      arr.push(item);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [items]);

  const getItemBadge = (to: string): string | null => {
    const c = user?.role !== 'admin' ? dashboard?.creator : null;
    if (!c) return null;
    if (to === '/dashboard/goal' && c.goalsEnabled === false) return 'OFF';
    if (to === '/dashboard/greetings' && !c.greetingEnabled) return 'OFF';
    if (
      to === '/dashboard/widgets' &&
      c.obsEnabled === false &&
      !c.mediaShareEnabled &&
      !c.membershipEnabled
    ) {
      return 'OFF';
    }
    return null;
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const renderSidebarBody = (closeOnNavigate: boolean) => (
    <>
      <nav className="flex flex-col gap-[12px] w-full flex-1">
        {groups.map(([groupName, groupItems]) => (
          <div key={groupName || 'default'} className="flex flex-col gap-[2px]">
            {groupName && (
              <span className="px-[12px] pb-[2px] text-[11px] font-bold uppercase tracking-[0.06em] text-[#7a675b]">
                {groupName}
              </span>
            )}
            {groupItems.map((item) => {
              const badge = getItemBadge(item.to);
              return (
                <Link
                  key={item.to + item.label}
                  to={item.to}
                  onClick={() => {
                    if (closeOnNavigate) setMobileOpen(false);
                  }}
                  className={`flex items-center gap-[10px] px-[12px] py-[8px] rounded-[12px] w-full text-[14px] leading-snug whitespace-nowrap no-underline transition-colors ${
                    item.active
                      ? 'bg-[#fbe9cf] font-bold text-[#c8312b]'
                      : 'font-medium text-[#2b1b14] hover:bg-[#fff6e9]'
                  }`}
                >
                  {item.icon && <SidebarIcon name={item.icon} active={item.active} />}
                  <span className="truncate flex-1 min-w-0">{item.label}</span>
                  {badge && (
                    <span className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[6px] py-[1px] text-[10px] font-bold text-[#7a675b] shrink-0">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="pt-[12px] mt-[12px] border-t border-[#e6d3b8] flex flex-col gap-[6px] w-full shrink-0">
        {mySlug && user?.role !== 'admin' && (
          <Link
            to={`/${mySlug}`}
            onClick={() => {
              if (closeOnNavigate) setMobileOpen(false);
            }}
            className="flex items-center justify-between gap-[8px] px-[12px] py-[8px] rounded-[12px] bg-[#fff6e9] hover:bg-[#fbe9cf] border border-[#e6d3b8] text-[14px] font-bold text-[#2b1b14] no-underline transition-colors"
          >
            <span className="truncate">ჩემი გვერდი</span>
            <span className="text-[#c8312b] shrink-0">↗</span>
          </Link>
        )}

        {user && (
          <div className="flex flex-col gap-[4px]">
            <div className="flex items-center gap-[10px] px-[6px] py-[4px]">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="size-[30px] rounded-full object-cover shrink-0 ring-1 ring-[#e6d3b8]"
                />
              ) : (
                <div className="size-[30px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
                  <span className="font-bold text-white text-[12px] leading-none">
                    {userInitial}
                  </span>
                </div>
              )}
              <span className="text-[12px] text-[#7a675b] truncate min-w-0 flex-1">
                {user.email}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-[10px] px-[12px] py-[8px] rounded-[12px] w-full text-[14px] font-bold text-[#c8312b] hover:bg-[#fdecea] transition-colors text-left cursor-pointer"
            >
              <svg
                className="size-[17px] shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>გამოსვლა</span>
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col lg:flex-row">
      {/* Sticky mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-white/95 backdrop-blur-sm border-b border-[#e6d3b8] px-[16px] sm:px-[20px] py-[12px]">
        <Logo size="md" />
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'მენიუს დახურვა' : 'მენიუს გახსნა'}
          className="size-[40px] rounded-[12px] border border-[#e6d3b8] bg-[#fffdf9] hover:bg-[#fbe9cf]/60 text-[#2b1b14] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          {mobileOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          )}
        </button>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="ნავიგაციის მენიუ"
        >
          <div
            className="fixed inset-0 bg-[#2b1b14]/45 backdrop-blur-[2px] bmak-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[290px] max-w-[85vw] h-[100dvh] bg-white border-l border-[#e6d3b8] shadow-[0_0_40px_rgba(43,27,20,0.2)] flex flex-col overflow-y-auto px-[14px] py-[14px] bmak-slide-in-right">
            <div className="flex items-center justify-between pb-[12px] mb-[12px] border-b border-[#e6d3b8] shrink-0">
              <Logo size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="მენიუს დახურვა"
                className="size-[34px] rounded-[12px] border border-[#e6d3b8] bg-[#fffdf9] hover:bg-[#fbe9cf] text-[#2b1b14] flex items-center justify-center cursor-pointer transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </svg>
              </button>
            </div>
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:flex sticky top-0 h-screen overflow-y-auto bg-white border-r border-[#e6d3b8] flex-col px-[16px] py-[24px] shrink-0 w-[272px]">
        <div className="flex items-center px-[6px] mb-[20px] shrink-0">
          <Logo size="md" />
        </div>
        {renderSidebarBody(false)}
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col gap-[24px] sm:gap-[28px] min-w-0 px-[16px] py-[20px] sm:px-[24px] sm:py-[28px] md:px-[36px] lg:px-[48px] lg:py-[40px]">
        {children}
      </main>
    </div>
  );
}
