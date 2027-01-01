import { BRAND_EMOJI_BY_ID, renderMessageWithEmojis, type BrandEmojiDef } from '../utils/brandEmojis';

interface GiftCardProps {
  title?: string;
  badgeText: string;
  message?: string;
  supporterName: string;
  creatorSlug: string;
  stickerId?: BrandEmojiDef['id'];
}

function HappyKhinkaliSvg() {
  return (
    <svg
      viewBox="0 0 180 140"
      className="w-[150px] sm:w-[175px] h-auto select-none"
      aria-hidden="true"
    >
      {/* Left floating heart */}
      <path
        d="M34 52c0-5 4-9 8.5-9 3 0 5.5 1.8 6.5 4.2 1-2.4 3.5-4.2 6.5-4.2 4.5 0 8.5 4 8.5 9 0 8-15 15-15 15s-15-7-15-15z"
        transform="translate(-14, -4) rotate(-14 49 54)"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right floating heart */}
      <path
        d="M128 38c0-5 4-9 8.5-9 3 0 5.5 1.8 6.5 4.2 1-2.4 3.5-4.2 6.5-4.2 4.5 0 8.5 4 8.5 9 0 8-15 15-15 15s-15-7-15-15z"
        transform="translate(-4, -2) rotate(12 143 40)"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Khinkali body */}
      <path
        d="M90 19c-5 0-8 5-8 10v6c-22 6-39 27-39 48 0 21 21 36 47 36s47-15 47-36c0-21-17-42-39-48v-6c0-5-3-10-8-10z"
        fill="#fdf0da"
        stroke="#2b1b14"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Top pleat lines */}
      <path d="M90 42v24" stroke="#2b1b14" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M77 45l-7 19" stroke="#2b1b14" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M103 45l7 19" stroke="#2b1b14" strokeWidth="4.2" strokeLinecap="round" />

      {/* Rosy cheeks */}
      <ellipse cx="62" cy="86" rx="9" ry="5.5" fill="#f2a7a2" opacity="0.8" />
      <ellipse cx="118" cy="86" rx="9" ry="5.5" fill="#f2a7a2" opacity="0.8" />

      {/* Happy squinting eyes ^ ^ */}
      <path
        d="M62 79c3-7 12-7 15 0"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M103 79c3-7 12-7 15 0"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Cute smile */}
      <path
        d="M81 86c3 6 15 6 18 0"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Open happy little chin/mouth */}
      <ellipse
        cx="90"
        cy="108"
        rx="12"
        ry="7"
        fill="none"
        stroke="#2b1b14"
        strokeWidth="4"
      />
    </svg>
  );
}

export function GiftCard({
  title = 'ვუყიდე ხინკალი...',
  badgeText,
  message,
  supporterName,
  creatorSlug,
  stickerId,
}: GiftCardProps) {
  const sticker = stickerId ? BRAND_EMOJI_BY_ID[stickerId] : null;
  return (
    <div className="w-full bg-white border border-[#e6d3b8] rounded-[24px] overflow-hidden flex flex-col sm:flex-row shadow-[0_8px_28px_rgba(43,27,20,0.06)]">
      {/* Left white info panel */}
      <div className="flex-1 p-[24px] sm:p-[32px] flex flex-col gap-[12px] items-start justify-center min-w-0">
        <span className="text-[#c8312b] text-[13px] font-bold">საჩუქარი შენთვის</span>

        <h2 className="m-0 font-black text-[#2b1b14] text-[26px] sm:text-[32px] leading-tight">
          {title}
        </h2>

        <span className="inline-flex items-center rounded-[999px] bg-[#fbe9cf] text-[#c8312b] px-[14px] py-[5px] text-[13px] font-bold">
          {badgeText}
        </span>

        {message && message.trim().length > 0 && (
          <p className="m-0 text-[#2b1b14] text-[15px] leading-relaxed pt-[4px]">
            „{renderMessageWithEmojis(message.trim(), 22)}“
          </p>
        )}

        <p className="m-0 font-bold text-[#2b1b14] text-[15px]">— {supporterName}</p>

        <span className="text-[#8e7a6c] text-[13px] pt-[4px]">
          {typeof window !== 'undefined' ? window.location.host : 'buymeakhinkali.ge'}/{creatorSlug}
        </span>
      </div>

      {/* Right red illustration panel */}
      <div className="sm:w-[36%] min-h-[180px] sm:min-h-[240px] bg-[#c8312b] flex items-center justify-center p-[20px] shrink-0">
        {sticker ? (
          <img
            src={sticker.png512}
            alt={sticker.label}
            className="w-[155px] sm:w-[180px] h-auto object-contain select-none drop-shadow-[0_10px_20px_rgba(0,0,0,0.22)]"
          />
        ) : (
          <HappyKhinkaliSvg />
        )}
      </div>
    </div>
  );
}
