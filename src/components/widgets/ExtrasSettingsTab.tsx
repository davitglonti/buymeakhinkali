interface ExtrasSettingsTabProps {
  rewardTitle: string;
  onRewardTitleChange: (value: string) => void;
  rewardUrl: string;
  onRewardUrlChange: (value: string) => void;
  rewardMinKhinkali: string;
  onRewardMinKhinkaliChange: (value: string) => void;
  telegramChatId: string;
  onTelegramChatIdChange: (value: string) => void;
}

export function ExtrasSettingsTab({
  rewardTitle,
  onRewardTitleChange,
  rewardUrl,
  onRewardUrlChange,
  rewardMinKhinkali,
  onRewardMinKhinkaliChange,
  telegramChatId,
  onTelegramChatIdChange,
}: ExtrasSettingsTabProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-[24px]">
      {/* Digital Reward */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[14px]">
        <div>
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            ციფრული ბონუსი (Digital Reward)
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            დონაციის შემდეგ ავტომატურად გაეხსნება მადლობის გვერდზე.
          </p>
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">ბონუსის სათაური</label>
          <input
            type="text"
            value={rewardTitle}
            onChange={(e) => onRewardTitleChange(e.target.value)}
            placeholder="მაგ. დახურული პოდკასტის ეპიზოდი / Preset pack"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">ფაილის / ჯგუფის ბმული</label>
          <input
            type="url"
            value={rewardUrl}
            onChange={(e) => onRewardUrlChange(e.target.value)}
            placeholder="https://drive.google.com/... ან https://t.me/..."
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">
            მინიმალური ხინკლების რაოდენობა გასახსნელად
          </label>
          <input
            type="number"
            min={1}
            value={rewardMinKhinkali}
            onChange={(e) => onRewardMinKhinkaliChange(e.target.value)}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
        </div>
      </div>

      {/* Telegram Notifications */}
      <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[14px]">
        <div>
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            Telegram მომენტალური შეტყობინებები
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            ყოველ ახალ ხინკალზე მაშინვე მიიღებ შეტყობინებას Telegram-ში.
          </p>
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-bold text-[#2b1b14] text-[14px]">შენი Telegram Chat ID</label>
          <input
            type="text"
            value={telegramChatId}
            onChange={(e) => onTelegramChatIdChange(e.target.value)}
            placeholder="მაგ. 123456789"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />
        </div>

        <div className="bg-[#fff6e9] border border-[#e6d3b8] rounded-[18px] p-[16px] text-[14px] text-[#7a675b] leading-[22px]">
          <strong className="text-[#2b1b14]">როგორ ჩართო:</strong>
          <br />
          1. მიწერე <code>@userinfobot</code>-ს Telegram-ში შენი <code>Chat ID</code>-ის გასაგებად.
          <br />
          2. ჩასვი Chat ID აქ და შეინახე. სერვერზე <code>TELEGRAM_BOT_TOKEN</code>-ის მითითებისთანავე
          ბოტი ავტომატურად გამოგიგზავნის შეტყობინებებს.
        </div>
      </div>
    </div>
  );
}
