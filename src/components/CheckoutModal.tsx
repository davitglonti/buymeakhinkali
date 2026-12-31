import { useState } from 'react';
import { Button } from './Button';

interface CheckoutModalProps {
  open: boolean;
  creatorName: string;
  khinkaliCount: number;
  totalGel: number;
  itemLabel?: string;
  submitting: boolean;
  onConfirm: (outcome: 'paid' | 'failed') => Promise<void>;
  onClose: () => void;
}

export function CheckoutModal({
  open,
  creatorName,
  khinkaliCount,
  totalGel,
  itemLabel,
  submitting,
  onConfirm,
  onClose,
}: CheckoutModalProps) {
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12 / 29');
  const [cvc, setCvc] = useState('123');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1b14]/50 backdrop-blur-[2px] p-[20px] bmak-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full max-w-[460px] bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[32px] flex flex-col gap-[18px] relative bmak-pop-in">
        <div className="flex items-start justify-between gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <h2 id="checkout-modal-title" className="m-0 font-black text-[#2b1b14] text-[22px]">
              გადახდის დადასტურება
            </h2>
            <p className="m-0 text-[#7a675b] text-[14px]">
              {creatorName} · სატესტო გადახდის ფანჯარა
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="size-[36px] rounded-full border border-[#e6d3b8] bg-[#fffdf9] text-[#2b1b14] font-bold text-[18px] leading-none flex items-center justify-center hover:bg-[#fbe9cf]"
            aria-label="დახურვა"
          >
            ×
          </button>
        </div>

        <div className="bg-[#fbe9cf] rounded-[16px] px-[20px] py-[14px] flex items-center justify-between gap-[12px] font-bold text-[16px]">
          <span className="text-[#2b1b14] truncate">
            {itemLabel?.trim() ? itemLabel.trim() : `${khinkaliCount} ხინკალი`}
          </span>
          <span className="text-[#c8312b] whitespace-nowrap shrink-0">{totalGel} ₾</span>
        </div>

        <div className="flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[13px]">ბარათის ნომერი</label>
            <input
              type="text"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="grid grid-cols-2 gap-[12px]">
            <div className="flex flex-col gap-[6px]">
              <label className="font-bold text-[#2b1b14] text-[13px]">ვადა</label>
              <input
                type="text"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="font-bold text-[#2b1b14] text-[13px]">CVC</label>
              <input
                type="text"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[14px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-[10px] pt-[4px]">
          <Button
            type="button"
            fullWidth
            disabled={submitting}
            onClick={() => onConfirm('paid')}
          >
            {submitting ? 'მუშავდება...' : `გადახდა · ${totalGel} ₾`}
          </Button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onConfirm('failed')}
            className="w-full py-[10px] rounded-[999px] bg-transparent border border-dashed border-[#d9c3a5] text-[#7a675b] text-[13px] font-bold hover:text-[#c8312b] hover:border-[#c8312b] transition-colors"
          >
            სატესტო უარყოფა (გადახდის შეცდომის ნახვა)
          </button>
        </div>
      </div>
    </div>
  );
}
