import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { LinkButton } from './Button';
import { useApp } from '../context/AppContext';

interface PublicHeaderProps {
  active?: 'home' | 'authors';
}

export function PublicHeader({ active }: PublicHeaderProps) {
  const { user, logout } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <header className="relative w-full max-w-[1440px] mx-auto px-[16px] sm:px-[20px] md:px-[48px] lg:px-[80px] py-[16px] sm:py-[20px] lg:py-[24px]">
      <div className="flex items-center justify-between gap-[12px]">
        <Logo size="lg" />

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-[20px] lg:gap-[28px] shrink-0">
          <a
            href={active === 'home' ? '#features' : '/#features'}
            className="text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
          >
            შესაძლებლობები
          </a>
          <a
            href={active === 'home' ? '#how-it-works' : '/#how-it-works'}
            className="text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
          >
            როგორ მუშაობს
          </a>
          <Link
            to="/authors"
            className={`text-[16px] whitespace-nowrap no-underline transition-colors ${
              active === 'authors'
                ? 'font-bold text-[#c8312b]'
                : 'font-normal text-[#2b1b14] hover:text-[#c8312b]'
            }`}
          >
            ავტორები
          </Link>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => logout()}
                className="text-[16px] font-normal text-[#7a675b] hover:text-[#c8312b] whitespace-nowrap bg-transparent border-0 p-0 transition-colors cursor-pointer"
              >
                გამოსვლა
              </button>
              <LinkButton to={dashboardPath}>დეშბორდი</LinkButton>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
              >
                შესვლა
              </Link>
              <LinkButton to="/auth">შექმენი გვერდი</LinkButton>
            </>
          )}
        </nav>

        {/* Mobile hamburger button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? 'მენიუს დახურვა' : 'მენიუს გახსნა'}
          aria-expanded={menuOpen}
          className="md:hidden inline-flex items-center justify-center size-[42px] rounded-[12px] bg-white border border-[#e6d3b8] text-[#2b1b14] shrink-0 cursor-pointer"
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="md:hidden mt-[12px] bg-white border border-[#e6d3b8] rounded-[18px] p-[14px] shadow-[0_14px_32px_rgba(43,27,20,0.12)] flex flex-col gap-[6px]">
          <Link
            to="/"
            onClick={closeMenu}
            className={`px-[14px] py-[11px] rounded-[12px] text-[15px] no-underline transition-colors ${
              active === 'home'
                ? 'bg-[#fbe9cf] font-bold text-[#c8312b]'
                : 'font-semibold text-[#2b1b14] hover:bg-[#fff6e9]'
            }`}
          >
            მთავარი
          </Link>
          <a
            href={active === 'home' ? '#features' : '/#features'}
            onClick={closeMenu}
            className="px-[14px] py-[11px] rounded-[12px] text-[15px] font-semibold text-[#2b1b14] hover:bg-[#fff6e9] no-underline transition-colors"
          >
            შესაძლებლობები
          </a>
          <a
            href={active === 'home' ? '#how-it-works' : '/#how-it-works'}
            onClick={closeMenu}
            className="px-[14px] py-[11px] rounded-[12px] text-[15px] font-semibold text-[#2b1b14] hover:bg-[#fff6e9] no-underline transition-colors"
          >
            როგორ მუშაობს
          </a>
          <Link
            to="/authors"
            onClick={closeMenu}
            className={`px-[14px] py-[11px] rounded-[12px] text-[15px] no-underline transition-colors ${
              active === 'authors'
                ? 'bg-[#fbe9cf] font-bold text-[#c8312b]'
                : 'font-semibold text-[#2b1b14] hover:bg-[#fff6e9]'
            }`}
          >
            ავტორები
          </Link>

          <div className="h-[1px] bg-[#e6d3b8] my-[4px]" />

          {user ? (
            <>
              <LinkButton to={dashboardPath} fullWidth>
                დეშბორდი
              </LinkButton>
              <button
                type="button"
                onClick={async () => {
                  closeMenu();
                  await logout();
                }}
                className="w-full px-[14px] py-[11px] rounded-[12px] text-[15px] font-bold text-[#c8312b] bg-transparent border-0 hover:bg-[#fdecea] cursor-pointer text-center"
              >
                გამოსვლა
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-[8px]">
              <LinkButton to="/auth" fullWidth>
                შექმენი გვერდი
              </LinkButton>
              <LinkButton to="/auth?mode=login" variant="secondary" fullWidth>
                შესვლა
              </LinkButton>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
