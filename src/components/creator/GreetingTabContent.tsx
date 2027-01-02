import { Button } from '../Button';

interface GreetingTabContentProps {
  creatorShortName: string;
  greetingTurnaround: number;
  greetingTurnaroundDays?: number;
  greetingRushEnabled?: boolean;
  greetingOccasions: readonly string[];
  greetingOccasion: string;
  onSelectOccasion: (occ: string) => void;
  greetingRush: boolean;
  onSelectRush: (rush: boolean) => void;
  greetingBasePrice: number;
  greetingRushPrice: number;
  greetingFinalGel: number;
  greetingDiscountPct: number;
  greetingRecipient: string;
  onRecipientChange: (value: string) => void;
  name: string;
  onNameChange: (value: string) => void;
  greetingContact: string;
  onContactChange: (value: string) => void;
  message: string;
  onMessageChange: (value: string) => void;
  error: string | null;
  submitting: boolean;
}

export function GreetingTabContent({
  creatorShortName,
  greetingTurnaround,
  greetingTurnaroundDays,
  greetingRushEnabled,
  greetingOccasions,
  greetingOccasion,
  onSelectOccasion,
  greetingRush,
  onSelectRush,
  greetingBasePrice,
  greetingRushPrice,
  greetingFinalGel,
  greetingDiscountPct,
  greetingRecipient,
  onRecipientChange,
  name,
  onNameChange,
  greetingContact,
  onContactChange,
  message,
  onMessageChange,
  error,
  submitting,
}: GreetingTabContentProps) {
  return (
    <>
      <div className="rounded-[18px] bg-[#fff6e9] border border-[#e6d3b8] px-[14px] py-[12px] flex items-start gap-[10px]">
        <span className="text-[22px] leading-none shrink-0">🥂</span>
        <div className="flex flex-col gap-[2px]">
          <span className="font-extrabold text-[#2b1b14] text-[14px]">
            პერსონალური ვიდეო-სადღეგრძელო
          </span>
          <span className="text-[12px] text-[#7a675b] leading-[18px]">
            {creatorShortName} ჩაწერს პერსონალურ ვიდეო-მილოცვას და მიიღებ გასაზიარებელ სასაჩუქრე ბმულს ({greetingTurnaround} დღეში).
          </span>
        </div>
      </div>

      {/* Occasion chips */}
      <div className="flex flex-col gap-[8px] w-full">
        <span className="font-bold text-[#2b1b14] text-[14px]">მიზეზი</span>
        <div className="flex flex-wrap gap-[6px]">
          {greetingOccasions.map((occ) => {
            const active = greetingOccasion === occ;
            return (
              <button
                key={occ}
                type="button"
                onClick={() => onSelectOccasion(occ)}
                className={`rounded-[999px] px-[12px] py-[7px] text-[12px] font-bold transition-colors ${
                  active
                    ? 'bg-[#fdecea] border-2 border-[#c8312b] text-[#c8312b]'
                    : 'bg-[#fffdf9] border border-[#e6d3b8] text-[#2b1b14] hover:border-[#d9c3a5]'
                }`}
              >
                {occ}
              </button>
            );
          })}
        </div>
      </div>

      {/* Speed option: Standard vs Rush 24h */}
      <div className="grid grid-cols-2 gap-[8px] w-full">
        <button
          type="button"
          onClick={() => onSelectRush(false)}
          className={`flex flex-col items-start gap-[2px] p-[12px] rounded-[12px] text-left transition-colors ${
            !greetingRush
              ? 'bg-[#fdecea] border-2 border-[#c8312b]'
              : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
          }`}
        >
          <span className="text-[12px] font-bold text-[#7a675b]">
            სტანდარტული ({greetingTurnaroundDays} დღე)
          </span>
          <span className="font-black text-[18px] text-[#2b1b14]">
            {greetingBasePrice} ₾
          </span>
        </button>
        {greetingRushEnabled && (
          <button
            type="button"
            onClick={() => onSelectRush(true)}
            className={`flex flex-col items-start gap-[2px] p-[12px] rounded-[12px] text-left transition-colors ${
              greetingRush
                ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
            }`}
          >
            <span className="text-[12px] font-bold text-[#c8312b]">
              ⚡ სასწრაფო (24 სთ)
            </span>
            <span className="font-black text-[18px] text-[#2b1b14]">
              {greetingRushPrice} ₾
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-[10px] w-full">
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="greeting-recipient" className="font-bold text-[#2b1b14] text-[13px]">
            ვისთვისაა?
          </label>
          <input
            id="greeting-recipient"
            type="text"
            required
            value={greetingRecipient}
            onChange={(e) => onRecipientChange(e.target.value)}
            placeholder="მაგ. ჩემს დას, ნინოს"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />
        </div>
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="greeting-buyer" className="font-bold text-[#2b1b14] text-[13px]">
            ვისგანაა?
          </label>
          <input
            id="greeting-buyer"
            type="text"
            required
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="მაგ. დათოსგან"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />
        </div>
      </div>

      <div className="flex flex-col gap-[6px] w-full">
        <label htmlFor="greeting-contact" className="font-bold text-[#2b1b14] text-[13px]">
          ელფოსტა ან Telegram / ტელეფონი (ვიდეოს მისაღებად)
        </label>
        <input
          id="greeting-contact"
          type="text"
          required
          value={greetingContact}
          onChange={(e) => onContactChange(e.target.value)}
          placeholder="dato@example.com ან @dato"
          className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
        />
      </div>

      <div className="flex flex-col gap-[6px] w-full">
        <label htmlFor="greeting-instructions" className="font-bold text-[#2b1b14] text-[13px]">
          რა უნდა ახსენოს {creatorShortName}მ ვიდეოში?
        </label>
        <textarea
          id="greeting-instructions"
          required
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          placeholder="მაგ. 25 წლის ხდება, ძალიან უყვარს შენი სტრიმები და ხინკალი..."
          className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] h-[84px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none resize-none focus:border-[#c8312b]"
        />
      </div>

      <div className="rounded-[12px] bg-[#e3f2e7]/80 border border-[#3f7d4e]/25 px-[12px] py-[8px] text-[12px] text-[#2b1b14]">
        🔒 <strong>უსაფრთხო გადახდა (Escrow):</strong> ვიდეოს მიღების შემდეგ გექნება 12 საათი დასადასტურებლად — შემდეგ თანხა ავტომატურად გადაერიცხება ავტორს.
      </div>

      {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}

      <div data-support-cta className="w-full">
        <Button type="submit" fullWidth disabled={submitting}>
          შეუკვეთე სადღეგრძელო · {greetingFinalGel} ₾
          {greetingDiscountPct > 0 ? ` (-${greetingDiscountPct}%)` : ''}
        </Button>
      </div>
    </>
  );
}
