import { getYouTubeThumb } from '../../utils/youtube';

interface QeifiTabContentProps {
  mediaMinGel: number;
  mediaBaseSeconds: number;
  qeifiTier: 1 | 2 | 4 | 'custom';
  qeifiCustomGel: string;
  qeifiDurationSec: number;
  youtubeUrl: string;
  ytId: string | null;
  onSelectTier: (tier: 1 | 2 | 4 | 'custom') => void;
  onCustomGelChange: (value: string) => void;
  onYoutubeUrlChange: (value: string) => void;
  onClearError: () => void;
}

export function QeifiTabContent({
  mediaMinGel,
  mediaBaseSeconds,
  qeifiTier,
  qeifiCustomGel,
  qeifiDurationSec,
  youtubeUrl,
  ytId,
  onSelectTier,
  onCustomGelChange,
  onYoutubeUrlChange,
  onClearError,
}: QeifiTabContentProps) {
  return (
    <div className="flex flex-col gap-[14px] w-full">
      <div className="rounded-[18px] bg-[#fff6e9] border border-[#e6d3b8] px-[14px] py-[12px] flex items-start gap-[10px]">
        <span className="text-[22px] leading-none shrink-0">🎬</span>
        <div className="flex flex-col gap-[2px]">
          <span className="font-extrabold text-[#2b1b14] text-[14px]">
            ვიდეო / რეკლამა / სიმღერა სტრიმზე
          </span>
          <span className="text-[12px] text-[#7a675b] leading-[18px]">
            აირჩიე ქეიფის პაკეტი და ჩასვი YouTube ბმული — ვიდეო პირდაპირ სტრიმზე გაეშვება.
          </span>
        </div>
      </div>

      {/* Premium Qeifi tiers */}
      <div className="grid grid-cols-3 gap-[8px] w-full">
        {(
          [
            { mult: 1 as const, label: 'სტანდარტი' },
            { mult: 2 as const, label: 'გაორმაგებული' },
            { mult: 4 as const, label: 'VIP რეკლამა' },
          ] as const
        ).map((pkg) => {
          const active = qeifiTier === pkg.mult;
          const pkgGel = mediaMinGel * pkg.mult;
          const pkgSec = Math.min(300, mediaBaseSeconds * pkg.mult);
          return (
            <button
              key={pkg.mult}
              type="button"
              onClick={() => {
                onSelectTier(pkg.mult);
                onCustomGelChange(String(pkgGel));
                onClearError();
              }}
              className={`flex flex-col items-center justify-center gap-[4px] py-[12px] px-[8px] rounded-[18px] transition-colors text-center ${
                active
                  ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                  : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
              }`}
            >
              <span className="text-[11px] font-bold text-[#7a675b]">{pkg.label}</span>
              <span
                className={`font-black text-[18px] leading-tight ${
                  active ? 'text-[#c8312b]' : 'text-[#2b1b14]'
                }`}
              >
                {pkgGel} ₾
              </span>
              <span className="text-[12px] font-bold text-[#7a675b]">{pkgSec} წმ</span>
            </button>
          );
        })}
      </div>

      {/* Custom higher amount input */}
      <div className="flex items-center justify-between gap-[10px] rounded-[12px] bg-[#fffdf9] border border-[#e6d3b8] px-[14px] py-[10px]">
        <div className="flex flex-col">
          <span className="font-bold text-[#2b1b14] text-[13px]">
            ან ჩაწერე სხვა თანხა (₾)
          </span>
          <span className="text-[12px] text-[#7a675b]">
            მინ. {mediaMinGel} ₾ · გაეშვება {qeifiDurationSec} წმ
          </span>
        </div>
        <input
          type="number"
          min={mediaMinGel}
          max={5000}
          inputMode="numeric"
          aria-label="ქეიფის თანხა ლარში"
          value={qeifiCustomGel}
          onFocus={() => onSelectTier('custom')}
          onChange={(e) => {
            onSelectTier('custom');
            onCustomGelChange(e.target.value);
            onClearError();
          }}
          onBlur={() => {
            const parsed = parseInt(qeifiCustomGel, 10);
            const clamped =
              Number.isNaN(parsed) || parsed < mediaMinGel
                ? mediaMinGel
                : Math.min(5000, parsed);
            onCustomGelChange(String(clamped));
          }}
          className={`w-[86px] h-[36px] rounded-[12px] bg-white text-center font-extrabold text-[15px] outline-none px-[8px] ${
            qeifiTier === 'custom'
              ? 'border-2 border-[#c8312b] text-[#c8312b]'
              : 'border border-[#e6d3b8] text-[#2b1b14] focus:border-[#c8312b]'
          }`}
        />
      </div>

      {/* Required YouTube URL field */}
      <div className="flex flex-col gap-[8px] w-full">
        <div className="flex items-center justify-between gap-[8px]">
          <label htmlFor="supporter-yt" className="font-bold text-[#2b1b14] text-[14px]">
            🎬 YouTube ბმული (სავალდებულო)
          </label>
          <span className="text-[12px] font-bold text-[#c8312b] whitespace-nowrap">
            {qeifiDurationSec} წმ სტრიმზე
          </span>
        </div>
        <input
          id="supporter-yt"
          type="url"
          required
          value={youtubeUrl}
          onChange={(e) => {
            onYoutubeUrlChange(e.target.value);
            onClearError();
          }}
          placeholder="https://youtu.be/... ან youtube.com/watch?v=..."
          className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
        />

        {ytId && (
          <div className="flex items-center gap-[12px] rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] p-[10px]">
            <img
              src={getYouTubeThumb(ytId)}
              alt="YouTube preview"
              className="w-[84px] h-[48px] rounded-[8px] object-cover shrink-0 bg-black"
            />
            <div className="min-w-0 flex-1 flex flex-col gap-[2px]">
              <span className="text-[13px] font-bold text-[#2b1b14]">
                ვიდეო მზადაა ({qeifiDurationSec} წმ)
              </span>
              <span className="text-[12px] text-[#3f7d4e] font-bold">
                ✓ გადახდის შემდეგ გაიგზავნება სტრიმზე
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
