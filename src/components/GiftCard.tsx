import { BRAND_EMOJI_BY_ID, renderMessageWithEmojis, type BrandEmojiDef } from '../utils/brandEmojis';

interface GiftCardProps {
  eyebrow?: string;
  title?: string;
  badgeText: string;
  message?: string;
  supporterName: string;
  creatorSlug: string;
  stickerId?: BrandEmojiDef['id'];
  isVip?: boolean;
  receiptCode?: string;
}

function HappyKhinkaliSvg() {
  return (
    <svg
      viewBox="0 0 180 140"
      className="w-[120px] sm:w-[175px] h-auto select-none"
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
  eyebrow = 'მადლობის ბარათი',
  title = 'ვუყიდე ხინკალი!',
  badgeText,
  message,
  supporterName,
  creatorSlug,
  stickerId,
  isVip = false,
  receiptCode,
}: GiftCardProps) {
  const sticker = stickerId ? BRAND_EMOJI_BY_ID[stickerId] : null;
  const shortCode = receiptCode ? receiptCode.slice(0, 8).toUpperCase() : null;

  return (
    <div
      className={`w-full rounded-[24px] overflow-hidden flex flex-col sm:flex-row shadow-[0_8px_28px_rgba(43,27,20,0.07)] ${
        isVip
          ? 'bg-gradient-to-br from-[#fffdf7] to-[#fff5dc] border-2 border-[#d49617]'
          : 'bg-white border border-[#e6d3b8]'
      }`}
    >
      {/* Left info panel */}
      <div className="flex-1 p-[20px] sm:p-[32px] flex flex-col gap-[10px] sm:gap-[12px] items-start justify-center min-w-0">
        <div className="flex flex-wrap items-center gap-[8px] w-full">
          <span
            className={`text-[12.5px] sm:text-[13px] font-bold ${
              isVip ? 'text-[#9e6605]' : 'text-[#c8312b]'
            }`}
          >
            {isVip ? '👑 VIP თამადის ბარათი' : eyebrow}
          </span>
          {shortCode && (
            <span className="inline-flex items-center gap-[4px] rounded-[999px] bg-[#e3f2e7] text-[#2b5b36] px-[8px] py-[2px] text-[11px] font-bold tabular-nums ml-auto">
              <svg
                className="size-[11px] shrink-0"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3.5 8.5l3 3 6-6.5" />
              </svg>
              <span>გადახდილია · #{shortCode}</span>
            </span>
          )}
        </div>

        <h2 className="m-0 font-black text-[#2b1b14] text-[24px] sm:text-[32px] leading-tight break-words">
          {title}
        </h2>

        <span
          className={`inline-flex items-center rounded-[999px] px-[13px] py-[4px] text-[13px] font-bold tabular-nums ${
            isVip ? 'bg-[#2b1b14] text-[#ffd166]' : 'bg-[#fbe9cf] text-[#c8312b]'
          }`}
        >
          {badgeText}
        </span>

        {message && message.trim().length > 0 && (
          <p className="m-0 text-[#2b1b14] text-[15px] leading-relaxed pt-[2px] break-words">
            „{renderMessageWithEmojis(message.trim(), 22)}“
          </p>
        )}

        <p className="m-0 font-bold text-[#2b1b14] text-[15px]">— {supporterName}</p>

        <span className="text-[#6b5a4e] text-[12.5px] sm:text-[13px] pt-[2px] break-all">
          {typeof window !== 'undefined' ? window.location.host : 'buymeakhinkali.ge'}/{creatorSlug}
        </span>
      </div>

      {/* Right illustration panel */}
      <div
        className={`sm:w-[36%] min-h-[136px] sm:min-h-[240px] flex items-center justify-center p-[16px] sm:p-[20px] shrink-0 ${
          isVip
            ? 'bg-gradient-to-br from-[#e2a92c] via-[#c88a14] to-[#9e6605]'
            : 'bg-[#c8312b]'
        }`}
      >
        {sticker ? (
          <img
            src={sticker.png512}
            alt={sticker.label}
            className="w-[116px] sm:w-[175px] h-auto object-contain select-none drop-shadow-[0_10px_20px_rgba(0,0,0,0.22)]"
          />
        ) : (
          <HappyKhinkaliSvg />
        )}
      </div>
    </div>
  );
}
