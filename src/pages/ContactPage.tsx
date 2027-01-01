import { Link } from 'react-router-dom';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';

export function ContactPage() {
  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      <PublicHeader />
      <main className="w-full max-w-[920px] mx-auto flex-1 px-[16px] sm:px-[24px] md:px-[40px] py-[28px] sm:py-[40px] flex flex-col gap-[24px]">
        <div className="flex flex-col gap-[8px]">
          <Link to="/" className="text-[14px] font-bold text-[#c8312b] no-underline hover:underline self-start">
            ← მთავარზე დაბრუნება
          </Link>
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] sm:text-[38px] leading-tight">
            კონტაქტი და მხარდაჭერა
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px] sm:text-[16px]">
            გაქვს კითხვა გადახდებზე, OBS ვიჯეტებზე ან სადღეგრძელოს შეკვეთაზე? დაგვიკავშირდი.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[10px]">
            <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">ელფოსტა მხარდაჭერისთვის</h2>
            <p className="m-0 text-[#7a675b] text-[14px] leading-relaxed">
              მოგვწერე შენი პროფილის ბმული და პრობლემის მოკლე აღწერა — ვპასუხობთ სამუშაო დღეებში 24 საათში.
            </p>
            <a
              href="mailto:support@buymeakhinkali.ge"
              className="mt-[4px] font-black text-[#c8312b] text-[16px] no-underline hover:underline self-start"
            >
              support@buymeakhinkali.ge
            </a>
          </div>

          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[10px]">
            <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">სამუშაო საათები</h2>
            <p className="m-0 text-[#7a675b] text-[14px] leading-relaxed">
              ორშაბათი – პარასკევი: <strong>10:00 – 19:00</strong> (თბილისის დროით)
            </p>
            <p className="m-0 text-[#7a675b] text-[14px] leading-relaxed">
              სადავო სადღეგრძელოებისა და გატანების შემოწმება ხდება პრიორიტეტულად.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[28px] flex flex-col gap-[12px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[19px]">სწრაფი დახმარება</h2>
          <ul className="m-0 pl-[18px] text-[#7a675b] text-[15px] leading-[26px] flex flex-col gap-[6px]">
            <li>
              <strong className="text-[#2b1b14]">საკომისიო:</strong> პლატფორმის საკომისიოა 5%, დეტალები იხილეთ{' '}
              <Link to="/terms" className="text-[#c8312b] font-bold no-underline hover:underline">
                წესებსა და პირობებში
              </Link>
              .
            </li>
            <li>
              <strong className="text-[#2b1b14]">OBS ვიჯეტები:</strong> ალერტების, მიზნისა და ტიტრების ბმულები ხელმისაწვდომია{' '}
              <Link to="/dashboard/widgets" className="text-[#c8312b] font-bold no-underline hover:underline">
                სტრიმის და ბონუსების
              </Link>{' '}
              გვერდზე.
            </li>
            <li>
              <strong className="text-[#2b1b14]">მონაცემების წაშლა:</strong> ანგარიშის წაშლის მოთხოვნისთვის მოგვწერე რეგისტრირებული ელფოსტიდან.
            </li>
          </ul>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
