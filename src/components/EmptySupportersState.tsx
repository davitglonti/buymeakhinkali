import { useState } from 'react';
import { Button } from './Button';

function EmptyPlateSvg() {
  return (
    <svg
      viewBox="0 0 180 120"
      className="w-[140px] sm:w-[156px] h-auto select-none"
      aria-hidden="true"
    >
      {/* Left Fork */}
      <g stroke="#2b1b14" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M24 22v22c0 6 5 10 9 10s9-4 9-10V22" />
        <path d="M30 22v19" />
        <path d="M36 22v19" />
        <path d="M33 54v48" />
      </g>

      {/* Outer Plate */}
      <circle
        cx="90"
        cy="62"
        r="46"
        fill="#fffdf9"
        stroke="#2b1b14"
        strokeWidth="4.2"
      />
      {/* Inner Plate */}
      <circle
        cx="90"
        cy="62"
        r="32"
        fill="#f5ecdf"
        stroke="#e6d3b8"
        strokeWidth="2.5"
      />

      {/* Missing khinkali dashed silhouette */}
      <path
        d="M90 39c-2 0-3.5 2.5-3.5 4.8v2.2c-9 3-15.5 11.2-15.5 20 0 9 8.5 15 19 15s19-6 19-15c0-8.8-6.5-17-15.5-20V43.8C93.5 41.5 92 39 90 39z"
        fill="none"
        stroke="#7a675b"
        strokeWidth="2.8"
        strokeDasharray="6 5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right Knife */}
      <path
        d="M150 22c-6 10-8 24-4 36l4 2v42"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface EmptySupportersStateProps {
  pageUrl?: string;
  onCopy?: () => void;
}

export function EmptySupportersState({ pageUrl, onCopy }: EmptySupportersStateProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (onCopy) {
      onCopy();
    } else if (pageUrl) {
      try {
        await navigator.clipboard.writeText(pageUrl);
      } catch {
        // ignore
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] px-[24px] py-[44px] sm:py-[56px] flex flex-col items-center justify-center text-center gap-[12px] w-full">
      <EmptyPlateSvg />
      <h3 className="m-0 font-black text-[#2b1b14] text-[22px] sm:text-[26px] leading-tight">
        ჯერ მხარდამჭერი არ გყავს
      </h3>
      <p className="m-0 text-[#7a675b] text-[15px] max-w-[380px]">
        გააზიარე შენი ბმული და პირველი ხინკალი მალე მოვა.
      </p>
      <div className="pt-[6px]">
        <Button type="button" onClick={handleCopy} disabled={!pageUrl && !onCopy}>
          {copied ? 'დაკოპირდა ✓' : 'ბმულის კოპირება'}
        </Button>
      </div>
    </div>
  );
}
