import { GifBadge } from '../GifBadge';
import { GIF_PRESETS } from '../../data/gifLibrary';

interface GifPickerProps {
  open: boolean;
  setOpen: (updater: (prev: boolean) => boolean) => void;
  selectedGif: string;
  setSelectedGif: (v: string) => void;
  customGifUrl: string;
  setCustomGifUrl: (v: string) => void;
  allowExternalGifs: boolean;
  isClubMember?: boolean;
  onClubLockedClick?: () => void;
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
  onClubLockedClick,
}: GifPickerProps) {
  const hasSelection = Boolean(selectedGif || customGifUrl.trim());
  const previewValue =
    customGifUrl.trim() && /^https?:\/\//i.test(customGifUrl.trim())
      ? customGifUrl.trim()
      : selectedGif;

  return (
    <div className="flex flex-col gap-[8px] w-full">
      <div className="flex items-center justify-between gap-[8px]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-[6px] rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b]/60 px-[12px] py-[6px] text-[13px] font-bold text-[#2b1b14] cursor-pointer transition-colors"
        >
          <span>✨</span>
          <span>{hasSelection ? 'GIF არჩეულია (შეცვლა)' : 'GIF-ის დამატება'}</span>
        </button>
        {hasSelection && (
          <button
            type="button"
            onClick={() => {
              setSelectedGif('');
              setCustomGifUrl('');
            }}
            className="text-[12px] font-bold text-[#c8312b] bg-transparent border-0 cursor-pointer"
          >
            მოშორება ✕
          </button>
        )}
      </div>

      {previewValue && !open && (
        <div className="pt-[2px]">
          <GifBadge gifUrl={previewValue} size="md" />
        </div>
      )}

      {open && (
        <div className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[12px] flex flex-col gap-[10px]">
          <div className="grid grid-cols-4 gap-[6px]">
            {GIF_PRESETS.map((preset) => {
              const locked = Boolean(preset.clubOnly && !isClubMember);
              const active = selectedGif === preset.key && !customGifUrl.trim();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (locked) {
                      onClubLockedClick?.();
                      return;
                    }
                    setSelectedGif(active ? '' : preset.key);
                    setCustomGifUrl('');
                  }}
                  title={
                    locked
                      ? 'ექსკლუზიური სტიკერი ხინკლის კლუბის წევრებისთვის'
                      : preset.label
                  }
                  className={`relative flex flex-col items-center justify-center rounded-[12px] p-[8px] bg-gradient-to-br ${preset.bgClass} cursor-pointer transition-all ${
                    locked
                      ? 'opacity-65 grayscale-[35%] border border-[#d49617]/50 hover:opacity-90'
                      : active
                        ? 'ring-2 ring-[#c8312b] scale-[1.03]'
                        : 'border border-black/5 hover:border-[#c8312b]/40'
                  }`}
                >
                  {preset.clubOnly && (
                    <span
                      className={`absolute top-[3px] right-[3px] rounded-[999px] px-[4px] py-[1px] text-[9px] font-black leading-none ${
                        locked ? 'bg-[#2b1b14] text-[#ffd166]' : 'bg-[#d49617] text-white'
                      }`}
                    >
                      {locked ? '🔒' : 'VIP'}
                    </span>
                  )}
                  <img
                    src={preset.webp}
                    alt={preset.label}
                    className="size-[42px] object-contain select-none"
                    loading="lazy"
                  />
                  <span className="mt-[4px] text-[10px] font-bold text-[#2b1b14] truncate max-w-full">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
          {!isClubMember && (
            <p className="m-0 text-[11px] font-bold text-[#8c5d05]">
              🔒 დაბლოკილი ოქროსფერი სტიკერები იხსნება ხინკლის კლუბის წევრებისთვის (ფანი / VIP).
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
