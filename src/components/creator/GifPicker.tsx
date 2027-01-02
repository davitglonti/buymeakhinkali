import { GifBadge } from '../GifBadge';
import { GIF_PRESETS, type GifPreset } from '../../data/gifLibrary';
import type { ClubTierLevel } from '../../utils/clubTier';

interface GifPickerProps {
  open: boolean;
  setOpen: (updater: (prev: boolean) => boolean) => void;
  selectedGif: string;
  setSelectedGif: (v: string) => void;
  customGifUrl: string;
  setCustomGifUrl: (v: string) => void;
  allowExternalGifs: boolean;
  isClubMember?: boolean;
  clubLevel?: ClubTierLevel | null;
  onClubLockedClick?: (requiredTier: 'club' | 'pro') => void;
}

export function GifPicker({
  open,
  setOpen,
  selectedGif,
  setSelectedGif,
  customGifUrl,
  setCustomGifUrl,
  allowExternalGifs,
  isClubMember = false,
  clubLevel = null,
  onClubLockedClick,
}: GifPickerProps) {
  const effectiveLevel: ClubTierLevel | null =
    clubLevel ?? (isClubMember ? 'bronze' : null);
  const isPro = effectiveLevel === 'gold';
  const hasAnyClub = Boolean(effectiveLevel);

  const hasSelection = Boolean(selectedGif || customGifUrl.trim());
  const previewValue =
    customGifUrl.trim() && /^https?:\/\//i.test(customGifUrl.trim())
      ? customGifUrl.trim()
      : selectedGif;

  const freePresets = GIF_PRESETS.filter((p) => !p.clubOnly && !p.proOnly);
  const clubPresets = GIF_PRESETS.filter((p) => p.clubOnly && !p.proOnly);
  const proPresets = GIF_PRESETS.filter((p) => p.proOnly);

  const renderTile = (preset: GifPreset) => {
    const isProItem = Boolean(preset.proOnly);
    const isClubItem = Boolean(preset.clubOnly && !preset.proOnly);
    const locked = isProItem ? !isPro : isClubItem ? !hasAnyClub : false;
    const active = selectedGif === preset.key && !customGifUrl.trim();
    const isDark = preset.id === 'pro_king_kantsi';

    return (
      <button
        key={preset.id}
        type="button"
        onClick={() => {
          if (locked) {
            onClubLockedClick?.(isProItem ? 'pro' : 'club');
            return;
          }
          setSelectedGif(active ? '' : preset.key);
          setCustomGifUrl('');
        }}
        title={
          locked
            ? isProItem
              ? 'ექსკლუზიური ანიმირებული GIF მხოლოდ ამ ავტორის PRO/VIP გამომწერებისთვის'
              : 'ექსკლუზიური სტიკერი ამ ავტორის ხინკლის კლუბის წევრებისთვის'
            : preset.label
        }
        className={`relative flex flex-col items-center justify-center rounded-[12px] p-[8px] bg-gradient-to-br ${preset.bgClass} cursor-pointer transition-all overflow-hidden ${
          locked
            ? isProItem
              ? 'opacity-75 grayscale-[25%] border-2 border-[#d49617]/60 hover:opacity-95'
              : 'opacity-70 grayscale-[35%] border border-[#c8312b]/30 hover:opacity-95'
            : active
              ? 'ring-2 ring-[#c8312b] scale-[1.03]'
              : isProItem
                ? 'border-2 border-[#d49617] hover:scale-[1.03]'
                : 'border border-black/5 hover:border-[#c8312b]/40'
        }`}
      >
        {(isProItem || isClubItem) && (
          <span
            className={`absolute top-[3px] right-[3px] rounded-[999px] px-[5px] py-[1px] text-[8px] font-black leading-none z-10 ${
              isProItem
                ? locked
                  ? 'bg-[#2b1b14] text-[#ffd166]'
                  : 'bg-[#d49617] text-white'
                : locked
                  ? 'bg-[#2b1b14]/85 text-white'
                  : 'bg-[#3f7d4e] text-white'
            }`}
          >
            {isProItem ? (locked ? '🔒 PRO' : 'PRO') : locked ? '🔒' : 'კლუბი'}
          </span>
        )}
        <img
          src={preset.webp}
          alt={preset.label}
          className={`size-[42px] object-contain select-none ${isProItem && !locked ? preset.animClass : ''}`}
          loading="lazy"
        />
        <span
          className={`mt-[4px] text-[10px] font-bold leading-tight text-center line-clamp-2 min-h-[24px] flex items-center justify-center w-full ${
            isDark ? 'text-[#ffd166]' : 'text-[#2b1b14]'
          }`}
        >
          {preset.label}
        </span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-[8px] w-full">
      <div className="flex items-center justify-between gap-[8px]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-[6px] rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b]/60 px-[12px] py-[6px] text-[13px] font-bold text-[#2b1b14] cursor-pointer transition-colors"
        >
          <span>✨</span>
          <span>{hasSelection ? 'GIF არჩეულია (შეცვლა)' : 'GIF / სტიკერის დამატება'}</span>
        </button>
        {hasSelection && (
          <button
            type="button"
            onClick={() => {
              setSelectedGif('');
              setCustomGifUrl('');
            }}
            className="inline-flex items-center gap-[4px] text-[12px] font-bold text-[#c8312b] bg-transparent border-0 cursor-pointer"
          >
            <span>მოშორება</span>
            <svg
              className="size-[12px] shrink-0"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </div>

      {previewValue && !open && (
        <div className="pt-[2px]">
          <GifBadge gifUrl={previewValue} size="md" />
        </div>
      )}

      {open && (
        <div className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[12px] flex flex-col gap-[12px]">
          <div className="grid grid-cols-4 gap-[6px]">{freePresets.map(renderTile)}</div>

          {/* Club & PRO sections */}
          {clubPresets.length > 0 && (
            <div className="flex flex-col gap-[6px] pt-[6px] border-t border-[#e6d3b8]/70">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[#7a675b]">
                  კლუბის სტიკერები (მეგობარი / ფანი / VIP)
                </span>
                {hasAnyClub && (
                  <span className="text-[10px] font-bold text-[#3f7d4e]">გახსნილია ✓</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-[6px]">{clubPresets.map(renderTile)}</div>
            </div>
          )}

          {proPresets.length > 0 && (
            <div className="flex flex-col gap-[6px] pt-[6px] border-t border-[#d49617]/35">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[#8c5d05]">
                  👑 PRO ანიმირებული GIF-ები (მხოლოდ VIP)
                </span>
                {isPro ? (
                  <span className="text-[10px] font-bold text-[#3f7d4e]">გახსნილია ✓</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onClubLockedClick?.('pro')}
                    className="text-[10px] font-black text-[#c8312b] bg-transparent border-0 p-0 cursor-pointer hover:underline"
                  >
                    გახსნა →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-[6px]">{proPresets.map(renderTile)}</div>
            </div>
          )}

          {!isPro && (
            <p className="m-0 text-[11px] font-bold text-[#8c5d05]">
              🔒 PRO GIF-ები მოქმედებს მხოლოდ ამ ავტორის VIP გამომწერებისთვის.
            </p>
          )}
          {allowExternalGifs ? (
            <input
              type="url"
              value={customGifUrl}
              onChange={(e) => {
                setCustomGifUrl(e.target.value);
                if (e.target.value.trim()) setSelectedGif('');
              }}
              placeholder="ან Giphy/Tenor GIF ბმული (https://media.giphy.com/...)"
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] text-[13px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          ) : (
            <p className="m-0 text-[12px] text-[#7a675b]">
              🛡️ ამ ავტორთან დაშვებულია მხოლოდ უსაფრთხო ჩაშენებული სტიკერები.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
