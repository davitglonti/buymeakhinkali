import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function PublicFooter() {
  return (
    <footer className="w-full bg-[#fff6e9] border-t border-[#e6d3b8] mt-auto">
      <div className="w-full max-w-[1440px] mx-auto px-[16px] sm:px-[20px] md:px-[48px] lg:px-[80px] py-[28px] flex flex-col gap-[16px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px]">
          <Logo size="sm" />
          <nav className="flex flex-wrap items-center gap-x-[20px] gap-y-[10px] text-[14px] text-[#7a675b]">
            <Link to="/" className="text-[#7a675b] hover:text-[#2b1b14] no-underline transition-colors">
              მთავარი
            </Link>
            <Link to="/authors" className="text-[#7a675b] hover:text-[#2b1b14] no-underline transition-colors">
              ავტორები
            </Link>
            <Link to="/dashboard" className="text-[#7a675b] hover:text-[#2b1b14] no-underline transition-colors">
              ავტორის პანელი
            </Link>
            <Link to="/terms" className="text-[#7a675b] hover:text-[#2b1b14] no-underline transition-colors">
              წესები და პირობები
            </Link>
            <Link to="/privacy" className="text-[#7a675b] hover:text-[#2b1b14] no-underline transition-colors">
              კონფიდენციალურობა
            </Link>
            <Link to="/contact" className="text-[#7a675b] hover:text-[#2b1b14] no-underline transition-colors">
              კონტაქტი
            </Link>
          </nav>
        </div>
        <div className="pt-[12px] border-t border-[#e6d3b8]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-[8px] text-[13px] text-[#8e7a6c]">
          <span>© 2027 BuyMeAKhinkali — ქართული პლატფორმა ავტორების მხარდასაჭერად.</span>
          <span>მარტივი და უსაფრთხო მხარდაჭერა.</span>
        </div>
      </div>
    </footer>
  );
}
