import { GifBadge } from '../GifBadge';
import { renderMessageWithEmojis } from '../../utils/brandEmojis';
import { api, type ApiPendingAlert } from '../../lib/api';

interface ModerationCardProps {
  profanityFilterEnabled: boolean;
  setProfanityFilterEnabled: (v: boolean) => void;
  blockedWords: string;
  setBlockedWords: (v: string) => void;
  alertModerationEnabled: boolean;
  setAlertModerationEnabled: (v: boolean) => void;
  allowExternalGifs: boolean;
  setAllowExternalGifs: (v: boolean) => void;
  blockLinksInMessages: boolean;
  setBlockLinksInMessages: (v: boolean) => void;
  pendingAlerts: ApiPendingAlert[];
  alertBusyId: string | null;
  setAlertBusyId: (id: string | null) => void;
  onRefreshModeration: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ModerationCard({
  profanityFilterEnabled,
  setProfanityFilterEnabled,
  blockedWords,
  setBlockedWords,
  alertModerationEnabled,
  setAlertModerationEnabled,
  allowExternalGifs,
  setAllowExternalGifs,
  blockLinksInMessages,
  setBlockLinksInMessages,
  pendingAlerts,
  alertBusyId,
  setAlertBusyId,
  onRefreshModeration,
  onToast,
}: ModerationCardProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[28px] flex flex-col gap-[18px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div>
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            🛡️ მოდერაცია და უსაფრთხოება
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            უზრდელობის, სპამ-ბმულების და ქოფირაითიანი კონტენტისგან სტრიმის დაცვა.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.skipCurrentAlert();
            onToast('მიმდინარე ალერტი და ხმა (TTS) გაჩერდა!');
          }}
          className="self-start rounded-[999px] bg-[#fdecea] border border-[#c8312b]/30 px-[16px] py-[9px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer hover:bg-[#fbd9d4] transition-colors"
        >
          🔇 ალერტის / TTS-ის გაჩერება
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
        <label className="flex items-start gap-[10px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
          <input
            type="checkbox"
            checked={profanityFilterEnabled}
            onChange={(e) => setProfanityFilterEnabled(e.target.checked)}
            className="accent-[#c8312b] size-[17px] mt-[2px]"
          />
          <span className="flex flex-col gap-[2px]">
            <strong className="text-[14px] text-[#2b1b14]">ცუდი სიტყვების ავტო-ფილტრი (***)</strong>
            <span className="text-[12px] text-[#7a675b]">
              ქართული, ინგლისური და რუსული უზრდელობა იცვლება ***-ით და TTS არ კითხულობს.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-[10px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
          <input
            type="checkbox"
            checked={blockLinksInMessages}
            onChange={(e) => setBlockLinksInMessages(e.target.checked)}
            className="accent-[#c8312b] size-[17px] mt-[2px]"
          />
          <span className="flex flex-col gap-[2px]">
            <strong className="text-[14px] text-[#2b1b14]">ბმულების დაბლოკვა მესიჯებში</strong>
            <span className="text-[12px] text-[#7a675b]">
              სპამისა და რეკლამის ლინკები (t.me, bit.ly, http...) ავტომატურად იმალება.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-[10px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
          <input
            type="checkbox"
            checked={alertModerationEnabled}
            onChange={(e) => setAlertModerationEnabled(e.target.checked)}
            className="accent-[#c8312b] size-[17px] mt-[2px]"
          />
          <span className="flex flex-col gap-[2px]">
            <strong className="text-[14px] text-[#2b1b14]">ჯერ დავამოწმო ალერტები (Manual Mode)</strong>
            <span className="text-[12px] text-[#7a675b]">
              დონაცია არ გავა OBS-ზე, სანამ ქვემოთ არ დააჭერ „ჩვენება სტრიმზე“.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-[10px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px] cursor-pointer">
          <input
            type="checkbox"
            checked={!allowExternalGifs}
            onChange={(e) => setAllowExternalGifs(!e.target.checked)}
            className="accent-[#c8312b] size-[17px] mt-[2px]"
          />
          <span className="flex flex-col gap-[2px]">
            <strong className="text-[14px] text-[#2b1b14]">მხოლოდ ჩაშენებული უსაფრთხო სტიკერები</strong>
            <span className="text-[12px] text-[#7a675b]">
              გამორთავს გარე GIF ბმულებს (Giphy/Tenor) — 0% ქოფირაითი და NSFW რისკი.
            </span>
          </span>
        </label>
      </div>

      {/* Custom Blocklist */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="custom-blocked-words" className="font-bold text-[#2b1b14] text-[14px]">
          შენი შავი სია (არასასურველი სიტყვები, მძიმით გამოყოფილი)
        </label>
        <textarea
          id="custom-blocked-words"
          value={blockedWords}
          onChange={(e) => setBlockedWords(e.target.value)}
          placeholder="მაგ. სიტყვა1, სიტყვა2, რეკლამა..."
          className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[10px] h-[72px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none resize-none focus:border-[#c8312b]"
        />
      </div>

      {/* Pending Alerts Moderation Queue */}
      {(alertModerationEnabled || pendingAlerts.length > 0) && (
        <div className="flex flex-col gap-[10px] pt-[6px] border-t border-[#e6d3b8]">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="font-bold text-[#2b1b14] text-[15px]">
              დასამოწმებელი ალერტები ({pendingAlerts.length})
            </span>
          </div>
          {pendingAlerts.length === 0 ? (
            <p className="m-0 text-[13px] text-[#7a675b]">
              ამჟამად მოლოდინში ალერტები არ არის.
            </p>
          ) : (
            <div className="flex flex-col gap-[10px]">
              {pendingAlerts.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[14px]"
                >
                  <div className="flex items-center gap-[12px] min-w-0">
                    {a.gifUrl && <GifBadge gifUrl={a.gifUrl} size="sm" />}
                    <div className="min-w-0">
                      <p className="m-0 font-bold text-[#2b1b14] text-[14px]">
                        {a.supporterName} ·{' '}
                        <span className="text-[#c8312b]">
                          {a.tierLabel || `${a.khinkaliCount} ხინკალი`} ({a.amountGel} ₾)
                        </span>
                      </p>
                      {a.message && (
                        <p className="m-0 text-[13px] text-[#7a675b] break-words">
                          „{renderMessageWithEmojis(a.message, 18)}“
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-[8px] shrink-0">
                    <button
                      type="button"
                      disabled={alertBusyId === a.id}
                      onClick={async () => {
                        setAlertBusyId(a.id);
                        try {
                          await api.approveAlert(a.id);
                          await onRefreshModeration();
                          onToast('ალერტი გაიგზავნა OBS-ზე!');
                        } finally {
                          setAlertBusyId(null);
                        }
                      }}
                      className="rounded-[999px] bg-[#3f7d4e] text-white px-[14px] py-[7px] text-[12px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      ✓ ჩვენება სტრიმზე
                    </button>
                    <button
                      type="button"
                      disabled={alertBusyId === a.id}
                      onClick={async () => {
                        setAlertBusyId(a.id);
                        try {
                          await api.rejectAlert(a.id);
                          await onRefreshModeration();
                          onToast('ალერტი დაიბლოკა და დაიმალა.');
                        } finally {
                          setAlertBusyId(null);
                        }
                      }}
                      className="rounded-[999px] bg-[#fdecea] text-[#c8312b] px-[12px] py-[7px] text-[12px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      ✕ დაბლოკვა
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
