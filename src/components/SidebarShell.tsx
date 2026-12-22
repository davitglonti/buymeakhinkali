import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { useApp } from '../context/AppContext';

export interface SidebarItem {
  label: string;
  to: string;
  active?: boolean;
}

interface SidebarShellProps {
  items: SidebarItem[];
  children: React.ReactNode;
}

export function SidebarShell({ items, children }: SidebarShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col lg:flex-row">
      {/* Mobile top bar */}
      <div className="lg:hidden flex items-center justify-between bg-white border-b border-[#e6d3b8] px-[20px] py-[16px]">
        <Logo size="md" />
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-[12px] border border-[#e6d3b8] bg-[#fffdf9] px-[14px] py-[8px] text-[14px] font-bold text-[#2b1b14]"
        >
          მენიუ
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } lg:flex bg-white border-b lg:border-b-0 lg:border-r border-[#e6d3b8] flex-col gap-[8px] px-[20px] py-[24px] lg:py-[32px] shrink-0 lg:w-[276px] lg:min-h-screen`}
      >
        <div className="hidden lg:flex items-center px-[4px]">
          <Logo size="md" />
        </div>
        <div className="hidden lg:block h-[24px] w-[10px] shrink-0" />
        <nav className="flex flex-col gap-[8px] w-full flex-1">
          {items.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-start px-[14px] py-[12px] rounded-[12px] w-full text-[16px] leading-normal whitespace-nowrap no-underline transition-colors ${
                item.active
                  ? 'bg-[#fbe9cf] font-bold text-[#c8312b]'
                  : 'font-normal text-[#2b1b14] hover:bg-[#fff6e9]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {user && (
          <div className="pt-[16px] mt-[16px] border-t border-[#e6d3b8] flex flex-col gap-[8px] w-full">
            <span className="px-[14px] text-[13px] text-[#7a675b] truncate">{user.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-start px-[14px] py-[12px] rounded-[12px] w-full text-[16px] font-bold text-[#c8312b] hover:bg-[#fdecea] transition-colors text-left"
            >
              გამოსვლა
            </button>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col gap-[28px] min-w-0 px-[20px] py-[28px] md:px-[36px] lg:px-[48px] lg:py-[40px]">
        {children}
      </main>
    </div>
  );
}
