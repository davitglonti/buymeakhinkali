import { Link } from 'react-router-dom';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  to?: string;
}

export function Logo({ size = 'lg', to = '/' }: LogoProps) {
  const iconSrc =
    size === 'sm'
      ? '/assets/khinkali-mobile-28.svg'
      : size === 'md'
        ? '/assets/khinkali-logo-32.svg'
        : '/assets/khinkali-logo-36.svg';

  const iconSize =
    size === 'sm'
      ? 'size-[28px]'
      : size === 'md'
        ? 'size-[30px] sm:size-[32px]'
        : 'size-[30px] sm:size-[36px]';
  const textSize =
    size === 'sm'
      ? 'text-[16px]'
      : size === 'md'
        ? 'text-[17px] sm:text-[18px]'
        : 'text-[17px] sm:text-[22px]';
  const gap = size === 'sm' ? 'gap-[8px]' : 'gap-[8px] sm:gap-[10px]';

  return (
    <Link to={to} className={`inline-flex items-center ${gap} shrink-0 no-underline`}>
      <img src={iconSrc} alt="BuyMeAKhinkali" className={`${iconSize} shrink-0 block`} />
      <span className={`font-black leading-none text-[#2b1b14] ${textSize} whitespace-nowrap`}>
        BuyMeAKhinkali
      </span>
    </Link>
  );
}
