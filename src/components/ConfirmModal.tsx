import { useEffect } from 'react';
import { Button } from './Button';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'დადასტურება',
  cancelLabel = 'გაუქმება',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2b1b14]/50 backdrop-blur-[2px] flex items-center justify-center p-[16px] bmak-fade-in"
      onClick={() => !busy && onCancel()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[16px] shadow-2xl bmak-pop-in"
      >
        <div className="flex flex-col gap-[6px]">
          <h3 id="confirm-modal-title" className="m-0 font-black text-[#2b1b14] text-[19px]">
            {title}
          </h3>
          <p className="m-0 text-[14px] text-[#7a675b] leading-relaxed">{description}</p>
        </div>
        <div className="flex items-center justify-end gap-[10px]">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[16px] py-[9px] text-[14px] font-bold text-[#2b1b14] cursor-pointer disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <Button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={danger ? 'bg-[#c8312b] hover:bg-[#a92621]' : ''}
          >
            {busy ? 'იცდის...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
