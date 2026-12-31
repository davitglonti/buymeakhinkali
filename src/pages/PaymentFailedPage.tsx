import { Logo } from '../components/Logo';
import { LinkButton } from '../components/Button';
import { useApp } from '../context/AppContext';

export function PaymentFailedPage() {
  const { lastSupport, featuredCreator } = useApp();
  const retryPath = lastSupport?.creatorSlug
    ? `/${lastSupport.creatorSlug}`
    : featuredCreator?.slug
      ? `/${featuredCreator.slug}`
      : '/authors';

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[32px] items-center justify-center px-[20px] py-[40px]">
      <Logo size="lg" />

      <div className="w-full max-w-[560px] bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] sm:p-[40px] flex flex-col gap-[18px] items-center">
        <div className="size-[96px] rounded-[48px] bg-[#fdecea] flex items-center justify-center shrink-0">
          <span className="font-black text-[#c8312b] text-[52px] leading-none">!</span>
        </div>

        <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] sm:text-[32px] leading-normal text-center w-full">
          გადახდა ვერ შესრულდა
        </h1>

        <p className="m-0 font-normal text-[#7a675b] text-[17px] leading-[26px] text-center w-full">
          თანხა არ ჩამოგჭრია. სცადე თავიდან ან გამოიყენე სხვა ბარათი.
        </p>

        <LinkButton to={retryPath} fullWidth>
          სცადე თავიდან
        </LinkButton>

        <LinkButton to="/" variant="secondary" fullWidth>
          უკან დაბრუნება
        </LinkButton>
      </div>
    </div>
  );
}
