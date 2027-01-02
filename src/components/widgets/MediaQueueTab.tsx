import { Button } from '../Button';
import { getYouTubeThumb } from '../../utils/youtube';
import { renderMessageWithEmojis } from '../../utils/brandEmojis';
import type { ApiMediaQueueItem } from '../../lib/api';

interface MediaQueueTabProps {
  mediaUrl: string;
  mediaEnabled: boolean;
  onMediaEnabledChange: (checked: boolean) => void;
  mediaMinGel: string;
  onMediaMinGelChange: (value: string) => void;
  mediaMaxSeconds: string;
  onMediaMaxSecondsChange: (value: string) => void;
  mediaAutoApprove: boolean;
  onMediaAutoApproveChange: (checked: boolean) => void;
  mediaQueue: ApiMediaQueueItem[];
  mediaBusyId: string | null;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onLoadMediaQueue: () => void;
  onTestMedia: () => void;
  onSkipCurrent: () => void;
  onPlayMedia: (id: string) => void;
  onSkipMedia: (id: string) => void;
}

export function MediaQueueTab({
  mediaUrl,
  mediaEnabled,
  onMediaEnabledChange,
  mediaMinGel,
  onMediaMinGelChange,
  mediaMaxSeconds,
  onMediaMaxSecondsChange,
  mediaAutoApprove,
  onMediaAutoApproveChange,
  mediaQueue,
  mediaBusyId,
  copiedKey,
  onCopy,
  onLoadMediaQueue,
  onTestMedia,
  onSkipCurrent,
  onPlayMedia,
  onSkipMedia,
}: MediaQueueTabProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] sm:p-[28px] flex flex-col gap-[20px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div>
          <div className="flex items-center gap-[8px] flex-wrap">
            <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
              🎉 ქეიფი · Media Share (ვიდეო / რეკლამა სტრიმზე)
            </h2>
            <span className="rounded-[999px] bg-[#fbe9cf] text-[#c8312b] px-[10px] py-[3px] text-[12px] font-bold">
              Play / Skip კონტროლი
            </span>
          </div>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            დონატორი „🎉 ქეიფი“ ტაბიდან იხდის მაღალ თანხას და აგზავნის YouTube ვიდეოს ან რეკლამას OBS-ზე გასაშვებად.
          </p>
        </div>
        <div className="flex flex-wrap gap-[8px]">
          <Button
            type="button"
            variant="secondary"
            disabled={mediaBusyId === 'test-media'}
            onClick={onTestMedia}
            className="px-[18px] py-[10px] text-[14px]"
          >
            ▶ სატესტო ვიდეო
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={mediaBusyId === 'skip-current'}
            onClick={onSkipCurrent}
            className="px-[18px] py-[10px] text-[14px]"
          >
            ⏭ Skip (გაჩერება)
          </Button>
        </div>
      </div>

      {/* Media Overlay URL + Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[16px]">
        <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col gap-[10px]">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#2b1b14] text-[15px]">
              OBS Media Share Browser Source
            </span>
            <a
              href={`${mediaUrl}&preview=1`}
              target="_blank"
              rel="noreferrer"
              className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
            >
              პრევიუ ↗
            </a>
          </div>
          <input
            readOnly
            value={mediaUrl}
            className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[10px] text-[13px] text-[#7a675b] w-full outline-none"
          />
          <div className="flex items-center justify-between gap-[10px]">
            <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
              <input
                type="checkbox"
                checked={mediaEnabled}
                onChange={(e) => onMediaEnabledChange(e.target.checked)}
                className="size-[16px] accent-[#c8312b]"
              />
              Media Share ჩართულია
            </label>
            <button
              type="button"
              onClick={() => onCopy('media', mediaUrl)}
              className="rounded-[999px] bg-[#fbe9cf] px-[14px] py-[6px] text-[13px] font-bold text-[#c8312b]"
            >
              {copiedKey === 'media' ? 'დაკოპირდა' : 'კოპირება'}
            </button>
          </div>
        </div>

        <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[18px] grid grid-cols-2 gap-[12px]">
          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[13px]">საბაზისო ფასი (₾)</label>
            <input
              type="number"
              min={1}
              max={5000}
              value={mediaMinGel}
              onChange={(e) => onMediaMinGelChange(e.target.value)}
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label className="font-bold text-[#2b1b14] text-[13px]">საბაზისო დრო (წმ)</label>
            <input
              type="number"
              min={5}
              max={300}
              value={mediaMaxSeconds}
              onChange={(e) => onMediaMaxSecondsChange(e.target.value)}
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
          </div>
          <p className="col-span-2 m-0 text-[12px] text-[#7a675b]">
            პაკეტები „🎉 ქეიფი“ ტაბში: <strong>{Number(mediaMinGel) || 5} ₾</strong> ({Number(mediaMaxSeconds) || 30} წმ) ·{' '}
            <strong>{(Number(mediaMinGel) || 5) * 2} ₾</strong> ({Math.min(300, (Number(mediaMaxSeconds) || 30) * 2)} წმ) ·{' '}
            <strong>{(Number(mediaMinGel) || 5) * 4} ₾</strong> ({Math.min(300, (Number(mediaMaxSeconds) || 30) * 4)} წმ)
          </p>
          <label className="col-span-2 inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
            <input
              type="checkbox"
              checked={mediaAutoApprove}
              onChange={(e) => onMediaAutoApproveChange(e.target.checked)}
              className="size-[16px] accent-[#c8312b]"
            />
            ავტომატური გაშვება მოდერაციის გარეშე
          </label>
        </div>
      </div>

      {/* Live Media Queue */}
      <div className="flex flex-col gap-[10px]">
        <div className="flex items-center justify-between">
          <h3 className="m-0 font-bold text-[#2b1b14] text-[16px]">
            ვიდეოების რიგი ({mediaQueue.filter((m) => m.status === 'pending' || m.status === 'playing').length})
          </h3>
          <button
            type="button"
            onClick={onLoadMediaQueue}
            className="text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0"
          >
            განახლება ↻
          </button>
        </div>

        {mediaQueue.length === 0 ? (
          <div className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] px-[20px] py-[22px] text-center text-[14px] text-[#7a675b]">
            ვიდეოების რიგი ჯერ ცარიელია — როცა დონატორი YouTube ბმულს გამოგზავნის, აქ გამოჩნდება.
          </div>
        ) : (
          <div className="flex flex-col gap-[10px]">
            {mediaQueue.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] rounded-[18px] border p-[12px] ${
                  item.status === 'playing'
                    ? 'bg-[#fdecea]/60 border-[#c8312b]'
                    : 'bg-[#fffdf9] border-[#e6d3b8]'
                }`}
              >
                <div className="flex items-center gap-[12px] min-w-0">
                  <img
                    src={getYouTubeThumb(item.youtubeVideoId)}
                    alt=""
                    className="w-[96px] h-[54px] rounded-[12px] object-cover shrink-0 bg-black"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-[8px] flex-wrap">
                      <span className="font-bold text-[#2b1b14] text-[15px]">
                        {item.supporterName} · {item.amountGel} ₾
                      </span>
                      <span className="text-[12px] font-bold text-[#7a675b]">
                        {item.durationSeconds} წმ
                      </span>
                      {item.status === 'playing' && (
                        <span className="rounded-[999px] bg-[#c8312b] text-white px-[8px] py-[2px] text-[11px] font-bold">
                          LIVE
                        </span>
                      )}
                      {item.status === 'played' && (
                        <span className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[8px] py-[2px] text-[11px] font-bold">
                          გაშვებულია
                        </span>
                      )}
                      {item.status === 'skipped' && (
                        <span className="rounded-[999px] bg-[#fbe9cf] text-[#7a675b] px-[8px] py-[2px] text-[11px] font-bold">
                          გამოტოვებულია
                        </span>
                      )}
                    </div>
                    {item.message && (
                      <p className="m-0 text-[13px] text-[#7a675b] truncate mt-[2px]">
                        „{renderMessageWithEmojis(item.message, 18)}“
                      </p>
                    )}
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[12px] text-[#c8312b] no-underline hover:underline"
                    >
                      YouTube-ზე ნახვა ↗
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-[8px] shrink-0">
                  <Button
                    type="button"
                    disabled={mediaBusyId === item.id}
                    onClick={() => onPlayMedia(item.id)}
                    className="px-[16px] py-[8px] text-[13px]"
                  >
                    ▶ გაშვება
                  </Button>
                  {item.status !== 'skipped' && (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={mediaBusyId === item.id}
                      onClick={() => onSkipMedia(item.id)}
                      className="px-[14px] py-[8px] text-[13px]"
                    >
                      ⏭ Skip
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
