import React from 'react';
import { Link } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'white';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-[#c8312b] text-white hover:bg-[#b22a24]',
  secondary: 'bg-white border border-[#d9c3a5] text-[#2b1b14] hover:bg-[#fffdf9]',
  white: 'bg-white text-[#c8312b] hover:bg-[#fff6e9]',
};

const DISPLAY_CLASS_RE = /(?:^|\s)(?:hidden|block|inline-block|flex|inline-flex|grid|inline-grid)(?:\s|$)/;

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const displayClass = DISPLAY_CLASS_RE.test(className) ? '' : 'inline-flex';
  return (
    <button
      className={`${displayClass} items-center justify-center rounded-[999px] px-[24px] sm:px-[28px] py-[13px] sm:py-[14px] text-[15px] sm:text-[16px] font-bold leading-normal whitespace-nowrap transition-colors ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface LinkButtonProps {
  to: string;
  variant?: Variant;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function LinkButton({
  to,
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
}: LinkButtonProps) {
  const displayClass = DISPLAY_CLASS_RE.test(className) ? '' : 'inline-flex';
  return (
    <Link
      to={to}
      className={`${displayClass} items-center justify-center rounded-[999px] px-[24px] sm:px-[28px] py-[13px] sm:py-[14px] text-[15px] sm:text-[16px] font-bold leading-normal whitespace-nowrap transition-colors no-underline ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </Link>
  );
}
