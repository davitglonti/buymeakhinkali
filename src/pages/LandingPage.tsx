import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { LinkButton } from '../components/Button';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SupraIllustration } from '../components/SupraIllustration';
import {
  SUPRA_CATEGORIES,
  SUPRA_DISHES,
  type SupraCategory,
} from '../data/supraCatalog';
import { useApp } from '../context/AppContext';
import { api, type ApiCreator } from '../lib/api';

const PLATFORM_FEATURES = [
  {
    icon: '🥟',
    tag: 'მხარდაჭერა',
    title: 'ხინკალი და ქართული სუფრა',
    desc: 'მხარდამჭერი რეგისტრაციის გარეშე, 15 წამში აგზავნის ხინკალს ან ირჩევს 20 ილუსტრირებული კერძიდან — მწვადი, ხაჭაპური, ლობიო, ჭაჭა, ყანწი და სხვა.',
  },
  {
    icon: '🥂',
    tag: 'Escrow · 12 სთ დაცვა',
    title: 'პერსონალური სადღეგრძელო',
    desc: 'ვიდეო-მილოცვის შეკვეთა დაბადების დღისთვის, ქორწილისთვის ან ხუმრობისთვის (⚡ 24 სთ სასწრაფო). იქმნება სასაჩუქრე გვერდი და თანხა ირიცხება მიღების დადასტურების შემდეგ.',
  },
  {
    icon: '🎉',
    tag: 'სტრიმერებისთვის',
    title: 'ქეიფი — ვიდეო სტრიმზე',
    desc: 'YouTube ვიდეოს, სიმღერის ან ვიდეო-რეკლამის გაშვება პირდაპირ სტრიმზე OBS-ით — ავტორის Play / Skip კონტროლითა და ფასის მიხედვით გაზრდილი დროით.',
  },
  {
    icon: '📺',
    tag: 'OBS / YouTube / Twitch',
    title: 'Live ალერტები და მიზნის ზოლი',
    desc: 'დონაციის წამში სტრიმზე ამოდის ხინკლის ან არჩეული კერძის ანიმაცია, შეტყობინების ხმით წაკითხვა (TTS) და რეალურ დროში შევსებადი კვირის მიზნის ზოლი.',
  },
  {
    icon: '👑',
    tag: 'ყოველთვიური შემოსავალი',
    title: 'ხინკლის კლუბი (წევრობა)',
    desc: 'სტაბილური თვიური მხარდაჭერა (5 ₾ / 15 ₾ / 30 ₾ თვეში) — მხარდამჭერები იღებენ „კლუბის წევრის“ ბეჯს და ავტორის ექსკლუზიურ ბონუსებს.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'რა ღირს გვერდის შექმნა?',
    a: 'გვერდის შექმნა და გამოყენება სრულიად უფასოა — არანაირი ყოველთვიური გადასახადი. პლატფორმა იტოვებს მხოლოდ 5% საკომისიოს მიღებული მხარდაჭერიდან.',
  },
  {
    q: 'მხარდამჭერს რეგისტრაცია სჭირდება?',
    a: 'არა. მხარდამჭერი უბრალოდ ხსნის შენს ბმულს, ირჩევს ხინკალს, სუფრას, ქეიფს ან სადღეგრძელოს და იხდის ბარათით ან Apple/Google Pay-ით 15 წამში.',
  },
  {
    q: 'როგორ მუშაობს სადღეგრძელოს უსაფრთხო გადახდა?',
    a: 'თანხა იბლოკება Escrow-ში. ავტორის მიერ ვიდეოს ატვირთვის შემდეგ მიმღებს აქვს 12 საათი დასადასტურებლად — შემდეგ თანხა ავტომატურად ირიცხება ავტორის ბალანსზე.',
  },
  {
    q: 'როგორ გავიტანო თანხა?',
    a: 'დეშბორდიდან მიუთითებ შენს ქართულ IBAN ანგარიშს (TBC / BOG) და ერთი ღილაკით მოითხოვ გატანას.',
  },
];

export function LandingPage() {
  const { featuredCreator: profile, user, logout } = useApp();
  const [creators, setCreators] = useState<ApiCreator[]>([]);
  const [supraCategory, setSupraCategory] = useState<'all' | SupraCategory>('all');
  const filteredSupra =
    supraCategory === 'all'
      ? SUPRA_DISHES
      : SUPRA_DISHES.filter((d) => d.category === supraCategory);

  useEffect(() => {
    api
      .listCreators()
      .then((res) => setCreators(res.creators))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      {/* Nav */}
      <header className="w-full max-w-[1440px] mx-auto flex items-center justify-between gap-[12px] px-[16px] sm:px-[20px] md:px-[48px] lg:px-[80px] py-[16px] sm:py-[20px] lg:py-[24px]">
        <Logo size="lg" />
        <nav className="flex items-center gap-[12px] sm:gap-[20px] md:gap-[24px] lg:gap-[32px] shrink-0">
          <a
            href="#features"
            className="hidden lg:inline text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
          >
            შესაძლებლობები
          </a>
          <a
            href="#how-it-works"
            className="hidden md:inline text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
          >
            როგორ მუშაობს
          </a>
          <Link
            to="/authors"
            className="text-[14px] sm:text-[16px] font-normal text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
          >
            ავტორები
          </Link>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => logout()}
                className="hidden sm:inline text-[15px] md:text-[16px] font-normal text-[#7a675b] hover:text-[#c8312b] whitespace-nowrap bg-transparent border-0 p-0 transition-colors"
              >
                გამოსვლა
              </button>
              <LinkButton
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="hidden sm:inline-flex"
              >
                დეშბორდი
              </LinkButton>
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="sm:hidden rounded-[999px] bg-[#c8312b] px-[14px] py-[7px] text-[13px] font-bold text-white whitespace-nowrap no-underline"
              >
                დეშბორდი
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="text-[14px] sm:text-[16px] font-bold sm:font-normal text-[#c8312b] sm:text-[#2b1b14] hover:text-[#c8312b] whitespace-nowrap no-underline transition-colors"
              >
                შესვლა
              </Link>
              <LinkButton to="/auth" className="hidden sm:inline-flex">
                შექმენი გვერდი
              </LinkButton>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="w-full max-w-[1440px] mx-auto flex flex-col lg:flex-row items-center gap-[32px] lg:gap-[64px] px-[16px] sm:px-[20px] md:px-[48px] lg:px-[80px] py-[28px] sm:py-[40px] lg:py-[64px]">
        <div className="flex-1 flex flex-col gap-[20px] lg:gap-[28px] items-start min-w-0 w-full">
          <h1 className="m-0 font-black text-[#2b1b14] text-[30px] leading-[40px] sm:text-[36px] sm:leading-[46px] md:text-[48px] md:leading-[60px] lg:text-[56px] lg:leading-[70px]">
            მხარი დაუჭირე ავტორს — ერთი ხინკლით
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[15px] leading-[25px] sm:text-[17px] sm:leading-[28px] lg:text-[20px] lg:leading-[32px]">
            შექმენი პირადი გვერდი და მიიღე მხარდაჭერა ხინკლით, ქართული სუფრით, პერსონალური
            ვიდეო-სადღეგრძელოებით, სტრიმ-ალერტებით და ყოველთვიური კლუბით — რეგისტრაციის გარეშე
            მხარდამჭერისთვის.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-start gap-[12px] sm:gap-[16px] w-full sm:w-auto">
            {user ? (
              <LinkButton
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="w-full sm:w-auto"
              >
                დეშბორდზე გადასვლა
              </LinkButton>
            ) : (
              <LinkButton to="/auth" className="w-full sm:w-auto">
                შექმენი გვერდი უფასოდ
              </LinkButton>
            )}
            <LinkButton
              to={`/${profile.slug}`}
              variant="secondary"
              className="w-full sm:w-auto"
            >
              ნახე მაგალითი
            </LinkButton>
          </div>
        </div>

        {/* Preview Card */}
        <Link
          to={`/${profile.slug}`}
          className="w-full max-w-[520px] bg-white border border-[#e6d3b8] rounded-[28px] p-[24px] lg:p-[32px] flex flex-col gap-[20px] shrink-0 no-underline hover:border-[#d9c3a5] transition-colors"
        >
          <div className="bg-[#fbe9cf] rounded-[20px] h-[220px] w-full flex items-center justify-center">
            <img
              src="/assets/khinkali-hero-150.svg"
              alt="ხინკალი"
              className="size-[150px] block shrink-0"
            />
          </div>

          <div className="flex items-center gap-[14px]">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="size-[52px] rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="size-[52px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
                <span className="font-bold text-white text-[21.84px] leading-none">
                  {profile.initial}
                </span>
              </div>
            )}
            <div className="flex flex-col gap-[2px] min-w-0">
              <p className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal whitespace-nowrap inline-flex items-center gap-[6px]">
                <span>{profile.name}</span>
                {profile.verified && <VerifiedBadge size="sm" />}
              </p>
              <p className="m-0 font-normal text-[#7a675b] text-[15px] leading-normal whitespace-nowrap">
                {profile.shortTagline}
              </p>
            </div>
          </div>

          {(() => {
            const pg = profile.primaryGoal;
            const cur = pg
              ? pg.currentAmount
              : profile.goalUnit === '₾'
                ? profile.weeklyCurrent * profile.khinkaliPrice
                : profile.weeklyCurrent;
            const tgt = pg
              ? pg.targetAmount
              : profile.goalUnit === '₾'
                ? profile.weeklyGoal * profile.khinkaliPrice
                : profile.weeklyGoal;
            const unit = pg ? pg.unit : profile.goalUnit || 'ხინკალი';
            const label = pg ? pg.title : 'ამ კვირის მიზანი';
            if (tgt <= 0) return null;
            const pct = Math.min(100, Math.max(cur > 0 ? 8 : 0, Math.round((cur / tgt) * 100)));
            return (
              <>
                <p className="m-0 font-bold text-[#2b1b14] text-[16px] leading-normal">
                  {label}: {cur} / {tgt} {unit}
                </p>

                <div className="bg-[#fbe9cf] h-[10px] rounded-[5px] w-full overflow-hidden">
                  <div
                    className="bg-[#c8312b] h-[10px] rounded-[5px] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </>
            );
          })()}
        </Link>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="w-full max-w-[1440px] mx-auto flex flex-col gap-[32px] items-start px-[20px] md:px-[48px] lg:px-[80px] py-[44px] lg:py-[56px]"
      >
        <h2 className="m-0 font-black text-[#2b1b14] text-[30px] lg:text-[40px] leading-normal">
          როგორ მუშაობს?
        </h2>
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-[24px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] flex flex-col gap-[14px] items-start">
            <div className="size-[44px] rounded-full bg-[#c8312b] flex items-center justify-center shrink-0">
              <span className="font-bold text-white text-[18.48px] leading-none">1</span>
            </div>
            <h3 className="m-0 font-bold text-[#2b1b14] text-[22px] leading-normal">
              შექმენი გვერდი
            </h3>
            <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-[26px]">
              დაამატე ფოტო, აღწერა და ხინკლის ფასი.
            </p>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] flex flex-col gap-[14px] items-start">
            <div className="size-[44px] rounded-full bg-[#c8312b] flex items-center justify-center shrink-0">
              <span className="font-bold text-white text-[18.48px] leading-none">2</span>
            </div>
            <h3 className="m-0 font-bold text-[#2b1b14] text-[22px] leading-normal">
              გააზიარე ბმული
            </h3>
            <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-[26px]">
              ბმული ან QR კოდი — ბიოში, სტრიმზე ან დახლზე.
            </p>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] flex flex-col gap-[14px] items-start">
            <div className="size-[44px] rounded-full bg-[#c8312b] flex items-center justify-center shrink-0">
              <span className="font-bold text-white text-[18.48px] leading-none">3</span>
            </div>
            <h3 className="m-0 font-bold text-[#2b1b14] text-[22px] leading-normal">
              მიიღე მხარდაჭერა
            </h3>
            <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-[26px]">
              მხარდამჭერი ირჩევს ხინკლებს, წერს შეტყობინებას და იხდის ბარათით.
            </p>
          </div>
        </div>
      </section>

      {/* Platform Capabilities */}
      <section
        id="features"
        className="w-full max-w-[1440px] mx-auto flex flex-col gap-[28px] items-start px-[20px] md:px-[48px] lg:px-[80px] py-[36px] lg:py-[52px]"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[12px] w-full">
          <div className="flex flex-col gap-[6px]">
            <h2 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[40px] leading-normal">
              ყველა შესაძლებლობა ერთ პლატფორმაზე
            </h2>
            <p className="m-0 text-[#7a675b] text-[16px] lg:text-[17px]">
              სტრიმერებისთვის, მუსიკოსებისთვის, კონტენტ-კრეატორებისა და ოფლაინ ავტორებისთვის.
            </p>
          </div>
          <LinkButton
            to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/auth'}
            variant="secondary"
            className="shrink-0"
          >
            {user ? 'გახსენი დეშბორდი →' : 'დაიწყე უფასოდ →'}
          </LinkButton>
        </div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-[18px]">
          {PLATFORM_FEATURES.map((feat, idx) => (
            <div
              key={feat.title}
              className={`bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[12px] items-start hover:border-[#c8312b]/40 transition-colors ${
                idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3'
              }`}
            >
              <div className="w-full flex items-center justify-between gap-[8px]">
                <div className="size-[46px] rounded-[14px] bg-[#fbe9cf] flex items-center justify-center text-[24px] shrink-0">
                  {feat.icon}
                </div>
                <span className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[10px] py-[4px] text-[11px] font-bold text-[#c8312b]">
                  {feat.tag}
                </span>
              </div>
              <h3 className="m-0 font-extrabold text-[#2b1b14] text-[18px] leading-snug">
                {feat.title}
              </h3>
              <p className="m-0 font-normal text-[#7a675b] text-[14px] leading-[22px]">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Georgian Supra Showcase */}
      <section className="w-full max-w-[1440px] mx-auto flex flex-col gap-[24px] items-start px-[20px] md:px-[48px] lg:px-[80px] py-[36px] lg:py-[48px]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[12px] w-full">
          <div className="flex flex-col gap-[6px]">
            <h2 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[36px] leading-normal">
              არა მხოლოდ ხინკალი — მთელი ქართული სუფრა
            </h2>
            <p className="m-0 text-[#7a675b] text-[16px]">
              აირჩიე მწვადი, ხაჭაპური, ლობიო ქოთანში ან ჭაჭა და გაუგზავნე საყვარელ ავტორს.
            </p>
          </div>
          <Link
            to={`/${profile.slug}?dish=mtsvadi`}
            className="text-[15px] font-bold text-[#c8312b] hover:underline whitespace-nowrap no-underline"
          >
            სცადე სუფრიდან →
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-[8px] w-full">
          {SUPRA_CATEGORIES.map((cat) => {
            const active = supraCategory === cat.id;
            const count =
              cat.id === 'all'
                ? SUPRA_DISHES.length
                : SUPRA_DISHES.filter((d) => d.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSupraCategory(cat.id)}
                className={`rounded-[999px] px-[14px] py-[7px] text-[13px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#c8312b] text-white border border-[#c8312b]'
                    : 'bg-white text-[#2b1b14] border border-[#e6d3b8] hover:border-[#c8312b]/60'
                }`}
              >
                {cat.label} <span className={active ? 'text-white/80' : 'text-[#7a675b]'}>({count})</span>
              </button>
            );
          })}
        </div>

        <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-[16px]">
          {filteredSupra.map((dish) => (
            <Link
              key={dish.id}
              to={`/${profile.slug}?dish=${dish.id}`}
              className={`relative group rounded-[24px] p-[12px] flex flex-col items-center gap-[10px] no-underline hover:-translate-y-[2px] transition-all ${
                dish.isVip
                  ? 'bg-gradient-to-b from-[#fffaf0] to-[#fdeec8] border-2 border-[#d49617] shadow-[0_10px_28px_rgba(212,150,23,0.18)]'
                  : 'bg-white border border-[#e6d3b8] hover:border-[#c8312b]/60'
              }`}
            >
              {dish.badge && (
                <span className="absolute top-[10px] right-[10px] rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[8px] py-[2px] text-[10px] font-black z-10">
                  {dish.badge}
                </span>
              )}
              <div
                className={`rounded-[20px] w-full aspect-square flex items-center justify-center p-[8px] ${
                  dish.isVip ? 'bg-white/80' : 'bg-[#fbe9cf]'
                }`}
              >
                <SupraIllustration id={dish.id} size={136} className="max-w-full max-h-full" />
              </div>
              <span className="font-bold text-[#2b1b14] text-[15px] text-center leading-snug">
                {dish.name}
              </span>
              <span
                className={`text-[13px] font-black ${
                  dish.isVip ? 'text-[#b57909]' : 'text-[#c8312b]'
                }`}
              >
                {dish.defaultKhinkali} ₾
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Creators showcase */}
      {creators.length > 0 && (
        <section
          id="creators"
          className="w-full max-w-[1440px] mx-auto flex flex-col gap-[28px] items-start px-[20px] md:px-[48px] lg:px-[80px] py-[36px] lg:py-[48px]"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[12px] w-full">
            <div className="flex flex-col gap-[6px]">
              <h2 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[36px] leading-normal">
                ავტორები BuyMeAKhinkali-ზე
              </h2>
              <p className="m-0 text-[#7a675b] text-[16px]">
                მუსიკოსები, ილუსტრატორები, პოდკასტერები და ვიდეოგრაფები საქართველოდან.
              </p>
            </div>
            <Link
              to="/authors"
              className="text-[15px] font-bold text-[#c8312b] hover:underline whitespace-nowrap no-underline"
            >
              ყველა ავტორი →
            </Link>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[20px]">
            {creators.slice(0, 4).map((c) => (
              <Link
                key={c.id}
                to={`/${c.slug}`}
                className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[14px] no-underline hover:border-[#c8312b]/50 transition-colors"
              >
                <div className="flex items-center gap-[12px]">
                  {c.avatarUrl ? (
                    <img
                      src={c.avatarUrl}
                      alt={c.name}
                      className="size-[48px] rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="size-[48px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
                      <span className="font-bold text-white text-[20px] leading-none">
                        {c.initial}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="m-0 font-bold text-[#2b1b14] text-[17px] truncate">{c.name}</p>
                    <p className="m-0 text-[#7a675b] text-[13px] truncate">{c.shortTagline}</p>
                  </div>
                </div>
                <p className="m-0 text-[#7a675b] text-[14px] leading-[22px] line-clamp-2">
                  {c.about}
                </p>
                <div className="mt-auto pt-[6px] flex items-center justify-between text-[13px] font-bold">
                  <span className="text-[#c8312b]">1 ხინკალი = {c.khinkaliPrice} ₾</span>
                  <span className="text-[#2b1b14]">გახსნა →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="w-full max-w-[1440px] mx-auto flex flex-col gap-[24px] items-start px-[20px] md:px-[48px] lg:px-[80px] py-[36px] lg:py-[56px]">
        <h2 className="m-0 font-black text-[#2b1b14] text-[28px] lg:text-[36px] leading-normal">
          ხშირად დასმული კითხვები
        </h2>
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-[20px]">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[10px]"
            >
              <h3 className="m-0 font-bold text-[#2b1b14] text-[18px] leading-snug">{item.q}</h3>
              <p className="m-0 text-[#7a675b] text-[15px] leading-[24px]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="w-full bg-[#c8312b] flex flex-col gap-[24px] items-center justify-center px-[20px] md:px-[48px] lg:px-[80px] py-[60px] lg:py-[72px] mt-auto">
        <h2 className="m-0 font-black text-white text-[30px] lg:text-[40px] leading-normal text-center">
          მზად ხარ პირველი ხინკლისთვის?
        </h2>
        <p className="m-0 font-normal text-[#ffe3df] text-[16px] lg:text-[18px] leading-normal text-center">
          გვერდის შექმნა უფასოა და 2 წუთს გრჩება.
        </p>
        <LinkButton
          to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/auth'}
          variant="white"
        >
          {user ? 'გადადი დეშბორდზე' : 'დაიწყე უფასოდ'}
        </LinkButton>
      </section>

      {/* Footer */}
      <footer className="w-full bg-[#fff6e9] border-t border-[#e6d3b8]">
        <div className="w-full max-w-[1440px] mx-auto px-[20px] md:px-[48px] lg:px-[80px] py-[28px] flex flex-col sm:flex-row items-center justify-between gap-[16px]">
          <Logo size="sm" />
          <div className="flex flex-wrap items-center gap-[20px] text-[14px] text-[#7a675b]">
            <Link to="/nika" className="text-[#7a675b] hover:text-[#2b1b14] no-underline">
              მაგალითი
            </Link>
            <Link to="/dashboard" className="text-[#7a675b] hover:text-[#2b1b14] no-underline">
              ავტორის პანელი
            </Link>
            <Link to="/admin" className="text-[#7a675b] hover:text-[#2b1b14] no-underline">
              ადმინ-პანელი
            </Link>
            <span>© 2026 BuyMeAKhinkali</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
