import { LinkButton } from '../components/Button';

function ConfusedKhinkaliSvg() {
  return (
    <svg
      viewBox="0 0 130 116"
      className="w-[100px] sm:w-[126px] h-auto select-none shrink-0"
      aria-hidden="true"
    >
      {/* Left tiny ear/handle */}
      <ellipse
        cx="19"
        cy="74"
        rx="8"
        ry="7"
        fill="#fdf0da"
        stroke="#2b1b14"
        strokeWidth="4.2"
      />
      {/* Right tiny ear/handle */}
      <ellipse
        cx="111"
        cy="74"
        rx="8"
        ry="7"
        fill="#fdf0da"
        stroke="#2b1b14"
        strokeWidth="4.2"
      />

      {/* Body */}
      <path
        d="M65 10c-5 0-8 5-8 10v6c-20 6-36 25-36 45 0 20 19 35 44 35s44-15 44-35c0-20-16-39-36-45v-6c0-5-3-10-8-10z"
        fill="#fdf0da"
        stroke="#2b1b14"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Pleats */}
      <path d="M65 32v22" stroke="#2b1b14" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M52 35l-6 18" stroke="#2b1b14" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M78 35l6 18" stroke="#2b1b14" strokeWidth="3.8" strokeLinecap="round" />

      {/* X mark / bump on left forehead */}
      <path d="M40 46l10 10M50 46l-10 10" stroke="#2b1b14" strokeWidth="3.2" strokeLinecap="round" />

      {/* Sweat drop on right */}
      <path
        d="M100 39c0 0 6 8 6 12a6 6 0 1 1-12 0c0-4 6-12 6-12z"
        fill="#cde7fa"
        stroke="#2b1b14"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Confused eyes */}
      <circle cx="52" cy="70" r="4.5" fill="#2b1b14" />
      <circle cx="78" cy="70" r="4.5" fill="#2b1b14" />

      {/* Wavy confused mouth */}
      <path
        d="M52 86c4-6 9-6 13 0s9 6 13 0"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface NotFoundPageProps {
  title?: string;
  description?: string;
  ctaLabel?: string;
  ctaTo?: string;
}

export function NotFoundPage({
  title = 'გვერდი ვერ მოიძებნა',
  description = 'ხინკალს გზა აერია. დაბრუნდი მთავარ გვერდზე.',
  ctaLabel = 'მთავარზე დაბრუნება',
  ctaTo = '/',
}: NotFoundPageProps) {
  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex items-center justify-center p-[16px] sm:p-[28px]">
      <div className="w-full max-w-[1120px] bg-[#fbe9cf] rounded-[24px] px-[24px] py-[64px] sm:py-[88px] flex flex-col items-center justify-center text-center gap-[18px]">
        <div className="flex items-center justify-center gap-[6px] sm:gap-[14px]">
          <span className="font-black text-[#c8312b] text-[88px] sm:text-[132px] leading-none select-none">
            4
          </span>
          <ConfusedKhinkaliSvg />
          <span className="font-black text-[#c8312b] text-[88px] sm:text-[132px] leading-none select-none">
            4
          </span>
        </div>

        <h1 className="m-0 font-black text-[#2b1b14] text-[26px] sm:text-[34px] leading-tight">
          {title}
        </h1>

        <p className="m-0 text-[#7a675b] text-[15px] sm:text-[17px] max-w-[440px]">
          {description}
        </p>

        <div className="pt-[6px]">
          <LinkButton to={ctaTo}>{ctaLabel}</LinkButton>
        </div>
      </div>
    </div>
  );
}
