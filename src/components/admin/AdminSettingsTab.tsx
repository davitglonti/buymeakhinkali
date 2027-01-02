import React from 'react';
import { Button } from '../Button';

interface AdminSettingsTabProps {
  commissionPct: string;
  onCommissionPctChange: (value: string) => void;
  minPayoutGel: string;
  onMinPayoutGelChange: (value: string) => void;
  defaultPrice: string;
  onDefaultPriceChange: (value: string) => void;
  supportEmail: string;
  onSupportEmailChange: (value: string) => void;
  savingPlatform: boolean;
  onSavePlatformSettings: (e: React.FormEvent) => void;
  curPass: string;
  onCurPassChange: (value: string) => void;
  newPass: string;
  onNewPassChange: (value: string) => void;
  savingPass: boolean;
  onChangePassword: (e: React.FormEvent) => void;
  cleaningDemo: boolean;
  onCleanupDemo: () => void;
}

export function AdminSettingsTab({
  commissionPct,
  onCommissionPctChange,
  minPayoutGel,
  onMinPayoutGelChange,
  defaultPrice,
  onDefaultPriceChange,
  supportEmail,
  onSupportEmailChange,
  savingPlatform,
  onSavePlatformSettings,
  curPass,
  onCurPassChange,
  newPass,
  onNewPassChange,
  savingPass,
  onChangePassword,
  cleaningDemo,
  onCleanupDemo,
}: AdminSettingsTabProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-[24px] items-start w-full">
      {/* Real Platform Settings */}
      <form
        onSubmit={onSavePlatformSettings}
        className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px]"
      >
        <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
          პლატფორმის რეალური პარამეტრები
        </h2>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">
            პლატფორმის საკომისიო (%)
          </label>
          <input
            type="number"
            step="0.5"
            min={0}
            max={50}
            required
            value={commissionPct}
            onChange={(e) => onCommissionPctChange(e.target.value)}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">
            მინიმალური გასატანი თანხა (₾)
          </label>
          <input
            type="number"
            min={1}
            max={10000}
            required
            value={minPayoutGel}
            onChange={(e) => onMinPayoutGelChange(e.target.value)}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">
            ახალი ავტორის საბაზისო ხინკლის ფასი (₾)
          </label>
          <input
            type="number"
            min={1}
            max={500}
            required
            value={defaultPrice}
            onChange={(e) => onDefaultPriceChange(e.target.value)}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">
            მხარდაჭერის ელფოსტა
          </label>
          <input
            type="email"
            required
            value={supportEmail}
            onChange={(e) => onSupportEmailChange(e.target.value)}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="pt-[4px]">
          <Button type="submit" disabled={savingPlatform}>
            {savingPlatform ? 'ინახება...' : 'პარამეტრების შენახვა'}
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-[24px]">
        {/* Admin Password */}
        <form
          onSubmit={onChangePassword}
          className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px]"
        >
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            ადმინის პაროლის შეცვლა
          </h2>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">მიმდინარე პაროლი</label>
            <input
              type="password"
              required
              value={curPass}
              onChange={(e) => onCurPassChange(e.target.value)}
              placeholder="••••••••"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[14px]">ახალი პაროლი</label>
            <input
              type="password"
              required
              minLength={10}
              maxLength={128}
              value={newPass}
              onChange={(e) => onNewPassChange(e.target.value)}
              placeholder="მინიმუმ 10 სიმბოლო"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="pt-[4px]">
            <Button type="submit" variant="secondary" disabled={savingPass}>
              {savingPass ? 'იცვლება...' : 'პაროლის განახლება'}
            </Button>
          </div>
        </form>

        {/* Demo data cleanup */}
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[12px] items-start">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[18px]">
            სატესტო მონაცემების გასუფთავება
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] leading-[22px]">
            შლის საწყის სატესტო ავტორებს (ნიკა, ანა, ლუკა, სოფო) და ტოვებს მხოლოდ შენს
            ადმინს და რეალურ დარეგისტრირებულ მომხმარებლებს.
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={cleaningDemo}
            onClick={onCleanupDemo}
          >
            {cleaningDemo ? 'იშლება...' : 'სატესტო ავტორების წაშლა'}
          </Button>
        </div>
      </div>
    </div>
  );
}
