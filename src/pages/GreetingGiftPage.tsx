import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { LinkButton } from '../components/Button';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SkeletonBlock } from '../components/Skeleton';
import { extractYouTubeId } from '../utils/youtube';
import { api, type ApiPublicGreetingResponse } from '../lib/api';

export function GreetingGiftPage() {
  const { code = '' } = useParams<{ code: string }>();
  const [data, setData] = useState<ApiPublicGreetingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = () => {
    setLoading(true);
    api
      .getPublicGreeting(code)
      .then((res) => {
        setData(res);
        setNotFound(false);
        document.title = `🥂 სადღეგრძელო ${res.greeting.recipientName}-სთვის — BuyMeAKhinkali`;
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => {
    if (data?.greeting.status !== 'delivered' || !data.greeting.autoConfirmAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [data?.greeting.status, data?.greeting.autoConfirmAt]);

  const handleConfirmDelivery = async () => {
    setConfirming(true);
    setActionErr(null);
    try {
      await api.confirmGreeting(code);
      setActionMsg('მიღება დადასტურებულია! თანხა გადაეცა ავტორს ✓');
      load();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'დადასტურება ვერ მოხერხდა');
    } finally {
      setConfirming(false);
    }
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirming(true);
    setActionErr(null);
    try {
      await api.disputeGreeting(code, disputeReason.trim());
      setDisputeOpen(false);
      setActionMsg('გასაჩივრება გაიგზავნა — ავტომატური ჩარიცხვა შეჩერებულია ადმინის შემოწმებამდე.');
      load();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'გასაჩივრება ვერ მოხერხდა');
    } finally {
      setConfirming(false);
    }
  };

  const formatRemaining = (iso: string | null) => {
    if (!iso) return '12 საათში';
    const diffMs = Math.max(0, new Date(iso).getTime() - nowMs);
    const totalMins = Math.ceil(diffMs / 60_000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hrs > 0) return `${hrs} სთ ${mins} წთ`;
    return `${mins} წთ`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col items-center justify-center p-[24px] gap-[20px]">
        <Logo size="lg" />
        <SkeletonBlock className="w-full max-w-[640px] h-[420px] rounded-[28px]" />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col items-center justify-center p-[24px] gap-[20px]">
        <Logo size="lg" />
        <div className="w-full max-w-[520px] bg-white border border-[#e6d3b8] rounded-[28px] p-[36px] flex flex-col items-center gap-[14px] text-center">
          <span className="text-[48px]">🥂</span>
          <h1 className="m-0 font-black text-[26px] text-[#2b1b14]">სადღეგრძელო ვერ მოიძებნა</h1>
          <p className="m-0 text-[#7a675b] text-[15px]">
            ბმული არასწორია ან სადღეგრძელო წაშლილია.
          </p>
          <LinkButton to="/">მთავარ გვერდზე დაბრუნება</LinkButton>
        </div>
      </div>
    );
  }

  const { greeting, creator } = data;
  const ytId = greeting.videoUrl ? extractYouTubeId(greeting.videoUrl) : null;
  const isLocalOrDirectVideo =
    Boolean(greeting.videoUrl) &&
    (greeting.videoUrl.startsWith('/uploads/') || /\.(mp4|webm|mov)(\?.*)?$/i.test(greeting.videoUrl));

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col items-center px-[20px] py-[32px] lg:py-[48px] gap-[28px]">
      <Logo size="lg" />

      <div className="w-full max-w-[680px] bg-white border border-[#e6d3b8] rounded-[32px] p-[24px] sm:p-[40px] flex flex-col items-center gap-[22px] shadow-[0_14px_40px_rgba(43,27,20,0.06)]">
        {/* Occasion pill */}
        <div className="inline-flex items-center gap-[8px] rounded-[999px] bg-[#fbe9cf] px-[16px] py-[7px] text-[14px] font-extrabold text-[#c8312b]">
          <span>🥂 პერსონალური სადღეგრძელო</span>
          <span>·</span>
          <span>{greeting.occasion}</span>
        </div>

        {/* Title */}
        <div className="flex flex-col items-center gap-[6px] text-center">
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] sm:text-[36px] leading-[1.2]">
            {greeting.recipientName}
          </h1>
          <p className="m-0 text-[#7a675b] text-[16px]">
            <strong className="text-[#2b1b14]">{greeting.buyerName}</strong>-სგან ·{' '}
            <Link
              to={`/${creator.slug}`}
              className="font-bold text-[#c8312b] no-underline hover:underline inline-flex items-center gap-[4px]"
            >
              {creator.name}
              {creator.verified && <VerifiedBadge size="sm" />}
            </Link>
            -ს შესრულებით
          </p>
        </div>

        {/* Status-specific content */}
        {greeting.status === 'delivered' ||
        greeting.status === 'confirmed' ||
        greeting.status === 'disputed' ? (
          <>
            {actionMsg && (
              <div className="w-full rounded-[14px] bg-[#e3f2e7] border border-[#3f7d4e]/30 px-[16px] py-[10px] text-[14px] font-bold text-[#3f7d4e] text-center">
                {actionMsg}
              </div>
            )}
            {actionErr && (
              <div className="w-full rounded-[14px] bg-[#fdecea] border border-[#c8312b]/25 px-[16px] py-[10px] text-[14px] font-bold text-[#c8312b] text-center">
                {actionErr}
              </div>
            )}

            <div className="w-full rounded-[22px] overflow-hidden bg-[#1a110d] border border-[#e6d3b8]">
              {isLocalOrDirectVideo ? (
                <video
                  src={greeting.videoUrl}
                  controls
                  playsInline
                  className="w-full max-h-[520px] block bg-black"
                />
              ) : ytId ? (
                <div className="relative w-full aspect-video">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}`}
                    title="პერსონალური სადღეგრძელო"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="p-[32px] text-center flex flex-col items-center gap-[12px]">
                  <span className="text-[40px]">🎬</span>
                  <a
                    href={greeting.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-[999px] bg-[#c8312b] text-white font-bold px-[22px] py-[11px] no-underline hover:opacity-90"
                  >
                    ვიდეოს გახსნა ↗
                  </a>
                </div>
              )}
            </div>

            {greeting.creatorNote && (
              <div className="w-full rounded-[16px] bg-[#fff6e9] border border-[#e6d3b8] px-[18px] py-[14px] text-center">
                <p className="m-0 text-[#2b1b14] font-bold text-[15px]">
                  „{greeting.creatorNote}“ — {creator.shortName}
                </p>
              </div>
            )}

            {/* 12-hour delivery confirmation box */}
            {greeting.status === 'delivered' && (
              <div className="w-full rounded-[20px] bg-[#fff6e9] border-2 border-[#f2a93b] p-[18px] flex flex-col gap-[12px]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[6px]">
                  <span className="font-extrabold text-[#2b1b14] text-[15px]">
                    🕒 დაადასტურე ვიდეოს მიღება
                  </span>
                  <span className="rounded-[999px] bg-white border border-[#e6d3b8] px-[10px] py-[3px] text-[12px] font-bold text-[#c8312b] self-start sm:self-auto">
                    ავტო-დადასტურებამდე: {formatRemaining(greeting.autoConfirmAt)}
                  </span>
                </div>
                <p className="m-0 text-[13px] text-[#7a675b] leading-[20px]">
                  თუ ვიდეო მოგეწონა და ყველაფერი სწორია, დაადასტურე მიღება — თანხა გადაერიცხება{' '}
                  {creator.shortName}ს. დაუდასტურებლობის შემთხვევაში, 12 საათის გასვლის შემდეგ მიღება{' '}
                  <strong>ავტომატურად დადასტურდება</strong>.
                </p>
                <div className="flex flex-wrap items-center gap-[8px]">
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={handleConfirmDelivery}
                    className="rounded-[999px] bg-[#3f7d4e] text-white font-bold text-[14px] px-[20px] py-[10px] hover:opacity-90 disabled:opacity-60"
                  >
                    {confirming ? 'დასტურდება...' : '✓ მიღების დადასტურება'}
                  </button>
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => setDisputeOpen((v) => !v)}
                    className="rounded-[999px] bg-white border border-[#d9c3a5] text-[#7a675b] hover:text-[#c8312b] font-bold text-[13px] px-[16px] py-[10px]"
                  >
                    ⚠ პრობლემა მაქვს
                  </button>
                </div>

                {disputeOpen && (
                  <form onSubmit={handleSubmitDispute} className="flex flex-col gap-[8px] pt-[6px]">
                    <textarea
                      required
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      placeholder="აღწერე პრობლემა (მაგ. ვიდეო არ იხსნება ან სხვა სახელია ნათქვამი)..."
                      className="bg-white border border-[#e6d3b8] rounded-[12px] p-[12px] text-[14px] text-[#2b1b14] h-[76px] resize-none outline-none focus:border-[#c8312b]"
                    />
                    <div className="flex gap-[8px]">
                      <button
                        type="submit"
                        disabled={confirming}
                        className="rounded-[999px] bg-[#c8312b] text-white font-bold text-[13px] px-[16px] py-[8px]"
                      >
                        გასაჩივრების გაგზავნა
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisputeOpen(false)}
                        className="rounded-[999px] bg-white border border-[#e6d3b8] text-[#7a675b] font-bold text-[13px] px-[14px] py-[8px]"
                      >
                        გაუქმება
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {greeting.status === 'confirmed' && (
              <div className="w-full rounded-[14px] bg-[#e3f2e7] border border-[#3f7d4e]/30 px-[16px] py-[10px] text-center text-[13px] font-bold text-[#3f7d4e]">
                ✓ მიღება დადასტურებულია{greeting.confirmedAt ? ` (${greeting.confirmedAt})` : ''}
              </div>
            )}

            {greeting.status === 'disputed' && (
              <div className="w-full rounded-[16px] bg-[#fdecea] border border-[#c8312b]/25 px-[16px] py-[12px] text-center flex flex-col gap-[4px]">
                <span className="font-bold text-[#c8312b] text-[14px]">
                  ⚠ შეკვეთა გასაჩივრებულია — ავტო-ჩარიცხვა შეჩერებულია
                </span>
                {greeting.disputeReason && (
                  <span className="text-[13px] text-[#2b1b14]">„{greeting.disputeReason}“</span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-[10px] w-full">
              {isLocalOrDirectVideo && (
                <a
                  href={greeting.videoUrl}
                  download={`sadghegrdzelo-${greeting.code}.mp4`}
                  className="inline-flex items-center justify-center rounded-[999px] bg-[#c8312b] text-white font-bold text-[15px] px-[22px] py-[12px] no-underline hover:opacity-90"
                >
                  ⬇ გადმოწერე ვიდეო
                </a>
              )}
              <button
                type="button"
                onClick={handleCopyLink}
                className="rounded-[999px] bg-white border border-[#d9c3a5] text-[#2b1b14] font-bold text-[15px] px-[22px] py-[12px] hover:bg-[#fffdf9]"
              >
                {copied ? 'ბმული დაკოპირდა ✓' : 'გაუზიარე ბმული'}
              </button>
            </div>
          </>
        ) : greeting.status === 'pending' ? (
          <div className="w-full rounded-[22px] bg-[#fff6e9] border border-[#e6d3b8] p-[28px] flex flex-col items-center gap-[12px] text-center">
            <span className="text-[48px]">⏳</span>
            <h2 className="m-0 font-extrabold text-[#2b1b14] text-[20px]">
              {creator.shortName} ამზადებს სადღეგრძელოს!
            </h2>
            <p className="m-0 text-[#7a675b] text-[15px] max-w-[440px] leading-[24px]">
              შეკვეთა მიღებულია ({greeting.createdAt}). ვიდეო აქ გამოჩნდება მაქსიმუმ{' '}
              <strong>{greeting.turnaroundDays} დღეში</strong> — შეინახე ეს ბმული!
            </p>
            <div className="flex flex-wrap gap-[10px] pt-[6px]">
              <button
                type="button"
                onClick={load}
                className="rounded-[999px] bg-[#c8312b] text-white font-bold text-[14px] px-[20px] py-[10px]"
              >
                განახლება ↻
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="rounded-[999px] bg-white border border-[#d9c3a5] text-[#2b1b14] font-bold text-[14px] px-[18px] py-[10px]"
              >
                {copied ? 'დაკოპირდა ✓' : 'ბმულის კოპირება'}
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full rounded-[22px] bg-[#fdecea] border border-[#c8312b]/25 p-[24px] text-center flex flex-col gap-[8px]">
            <h2 className="m-0 font-extrabold text-[#c8312b] text-[19px]">
              შეკვეთა გაუქმებულია
            </h2>
            <p className="m-0 text-[#2b1b14] text-[14px]">
              {greeting.rejectReason || 'ავტორმა შეკვეთა ვერ მიიღო — თანხა დაგიბრუნდებათ.'}
            </p>
          </div>
        )}

        {/* Creator CTA */}
        <div className="w-full pt-[14px] border-t border-[#f0e2cc] flex flex-col sm:flex-row items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[12px]">
            {creator.avatarUrl ? (
              <img
                src={creator.avatarUrl}
                alt={creator.name}
                className="size-[44px] rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="size-[44px] rounded-full bg-[#f2a93b] flex items-center justify-center font-bold text-white text-[18px] shrink-0">
                {creator.initial}
              </div>
            )}
            <div className="flex flex-col">
              <span className="font-bold text-[#2b1b14] text-[15px]">{creator.name}</span>
              <span className="text-[12px] text-[#7a675b]">{creator.tagline}</span>
            </div>
          </div>
          <LinkButton to={`/${creator.slug}?tab=sadghegrdzelo`} variant="secondary">
            შეუკვეთე შენც სადღეგრძელო →
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
