import { Link } from 'react-router-dom';
import { Button } from '../Button';
import type { ApiDashboardResponse } from '../../lib/api';

interface OverlaysTabProps {
  dashboard: ApiDashboardResponse | null;
  alertUrl: string;
  goalUrl: string;
  creditsUrl: string;
  ttsEnabled: boolean;
  onTtsChange: (checked: boolean) => void;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  testingAlert: boolean;
  onTestAlert: () => void;
}

export function OverlaysTab({
  dashboard,
  alertUrl,
  goalUrl,
  creditsUrl,
  ttsEnabled,
  onTtsChange,
  copiedKey,
  onCopy,
  testingAlert,
  onTestAlert,
}: OverlaysTabProps) {
  const hasSavedGoal = (dashboard?.creator.weeklyGoal ?? 0) > 0;
  const unit = dashboard?.creator.goalUnit || 'ხინკალი';
  const unitPrice = Math.max(1, dashboard?.creator.khinkaliPrice || 1);

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] sm:p-[28px] flex flex-col gap-[20px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div>
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            OBS / YouTube / Twitch Live ვიჯეტები
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            ჩასვი Browser Source-ში OBS Studio-ში — რეალურ დროში აჩვენებს ხინკლის ალერტს და მიზანს.
          </p>
        </div>
        <Button onClick={onTestAlert} disabled={testingAlert} variant="secondary">
          {testingAlert ? 'იგზავნება...' : 'სატესტო ალერტის გაშვება'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[16px]">
        {/* Alert Overlay Box */}
        <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#2b1b14] text-[15px]">1. Live Alert Overlay</span>
            <a
              href={`${alertUrl}&preview=1`}
              target="_blank"
              rel="noreferrer"
              className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
            >
              პრევიუ ↗
            </a>
          </div>
          <input
            readOnly
            value={alertUrl}
            className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] w-full outline-none"
          />
          <div className="flex items-center justify-between gap-[10px] pt-[2px]">
            <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
              <input
                type="checkbox"
                checked={ttsEnabled}
                onChange={(e) => onTtsChange(e.target.checked)}
                className="size-[16px] accent-[#c8312b]"
              />
              ხმით წაკითხვა (TTS)
            </label>
            <button
              type="button"
              onClick={() => onCopy('alert', alertUrl)}
              className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[6px] text-[13px] font-bold text-[#c8312b]"
            >
              {copiedKey === 'alert' ? 'დაკოპირდა' : 'ბმულის კოპირება'}
            </button>
          </div>
        </div>

        {/* Goal Bar Box */}
        <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="font-bold text-[#2b1b14] text-[15px]">2. Live Goal Bar (მიზანი)</span>
            {hasSavedGoal && (
              <a
                href={goalUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
              >
                გახსნა ↗
              </a>
            )}
          </div>

          {hasSavedGoal ? (
            <>
              <p className="m-0 text-[13px] text-[#7a675b]">
                <strong className="text-[#2b1b14]">
                  {dashboard?.creator.goalTitle || 'ამ კვირის მიზანი'}
                </strong>{' '}
                ·{' '}
                {unit === '₾'
                  ? `${(dashboard?.creator.weeklyCurrent ?? 0) * unitPrice} / ${(dashboard?.creator.weeklyGoal ?? 0) * unitPrice} ₾`
                  : `${dashboard?.creator.weeklyCurrent ?? 0} / ${dashboard?.creator.weeklyGoal ?? 0} ${unit}`}
              </p>
              <div className="flex items-center gap-[8px]">
                <input
                  readOnly
                  value={goalUrl}
                  className="flex-1 bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[13px] text-[#7a675b] outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() => onCopy('goal', goalUrl)}
                  className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[8px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer shrink-0"
                >
                  {copiedKey === 'goal' ? 'დაკოპირდა' : 'კოპირება'}
                </button>
              </div>
              <Link
                to="/dashboard/goal"
                className="self-start text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
              >
                მიზნის რედაქტირება →
              </Link>
            </>
          ) : (
            <>
              <p className="m-0 text-[13px] text-[#7a675b]">
                OBS Goal ბმული გაიხსნება მას შემდეგ, რაც მიზანს შექმნი „მიზნების“ გვერდზე.
              </p>
              <Link
                to="/dashboard/goal?create=1"
                className="self-start rounded-[999px] bg-[#fbe9cf] px-[16px] py-[8px] text-[13px] font-bold text-[#c8312b] no-underline hover:bg-[#f6ddb7] transition-colors"
              >
                + მიზნის შექმნა →
              </Link>
            </>
          )}
        </div>

        {/* Credits Roll Overlay Box */}
        <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px] lg:col-span-2">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="font-bold text-[#2b1b14] text-[15px]">
              3. სტრიმის ტიტრები (ხინკლის კლუბის წევრები)
            </span>
            <a
              href={creditsUrl ? `${creditsUrl}&preview=1` : '#'}
              target="_blank"
              rel="noreferrer"
              className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
            >
              პრევიუ ↗
            </a>
          </div>
          <p className="m-0 text-[13px] text-[#7a675b]">
            სტრიმის დასასრულისთვის: ავტომატურად ატრიალებს ყველა აქტიური VIP, ფანი და მეგობარი წევრის სახელს.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[8px]">
            <input
              readOnly
              value={creditsUrl}
              className="flex-1 bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] min-w-0 outline-none"
            />
            <button
              type="button"
              onClick={() => creditsUrl && onCopy('credits', creditsUrl)}
              className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[8px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer shrink-0"
            >
              {copiedKey === 'credits' ? 'დაკოპირდა' : 'ბმულის კოპირება'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
