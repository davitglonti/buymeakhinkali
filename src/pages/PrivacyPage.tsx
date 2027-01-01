import { Link } from 'react-router-dom';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';

const SECTIONS = [
  {
    title: '1. რა მონაცემებს ვაგროვებთ',
    body: 'ანგარიშის შექმნისას ვინახავთ თქვენს ელფოსტას, არჩეულ პირად ბმულს (slug), პროფილის აღწერას და ფოტოს. ავტორისთვის ასევე ინახება თანხის გასატანი საბანკო რეკვიზიტები (IBAN და მფლობელის სახელი). მხარდაჭერისას ინახება დონატორის მიერ მითითებული სახელი, თანხა და შეტყობინება.',
  },
  {
    title: '2. როგორ ვიყენებთ მონაცემებს',
    body: 'მონაცემები გამოიყენება მხოლოდ პლატფორმის მუშაობისთვის: ავტორის გვერდის ჩვენებისთვის, დონაციებისა და მიზნების აღრიცხვისთვის, OBS ალერტების გაშვებისთვის, სადღეგრძელოების მიწოდებისთვის და თანხის გადარიცხვისთვის.',
  },
  {
    title: '3. უსაფრთხოება და შენახვა',
    body: 'პაროლები ინახება დაშიფრული (ჰეშირებული) ფორმით. სესიები დაცულია HttpOnly ქუქებით. საბარათე მონაცემებს პლატფორმა არ ინახავს — გადახდის პროვაიდერის ინტეგრაციისას ბარათის დამუშავება სრულად ხდება სერტიფიცირებულ საგადახდო სისტემაში.',
  },
  {
    title: '4. მესამე მხარეებთან გაზიარება',
    body: 'თქვენი პირადი ელფოსტა და საბანკო რეკვიზიტები არასოდეს ქვეყნდება საჯაროდ და არ იყიდება მესამე მხარეებზე. მონაცემები შეიძლება გადაეცეს მხოლოდ ტექნიკურ სერვისებს, რომლებიც აუცილებელია პლატფორმის ფუნქციონირებისთვის (მაგ. გადახდის პროვაიდერი, ელფოსტის სერვისი) ან კანონის მოთხოვნით.',
  },
  {
    title: '5. თქვენი უფლებები',
    body: 'ნებისმიერ დროს შეგიძლიათ შეცვალოთ პროფილის მონაცემები პარამეტრების გვერდიდან ან მოითხოვოთ ანგარიშისა და მონაცემების წაშლა კონტაქტის გვერდის საშუალებით.',
  },
];

export function PrivacyPage() {
  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      <PublicHeader />
      <main className="w-full max-w-[920px] mx-auto flex-1 px-[16px] sm:px-[24px] md:px-[40px] py-[28px] sm:py-[40px] flex flex-col gap-[24px]">
        <div className="flex flex-col gap-[8px]">
          <Link to="/" className="text-[14px] font-bold text-[#c8312b] no-underline hover:underline self-start">
            ← მთავარზე დაბრუნება
          </Link>
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] sm:text-[38px] leading-tight">
            კონფიდენციალურობის პოლიტიკა
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px]">
            ბოლო განახლება: იანვარი 2027
          </p>
        </div>

        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[36px] flex flex-col gap-[22px]">
          {SECTIONS.map((s) => (
            <section key={s.title} className="flex flex-col gap-[6px]">
              <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] sm:text-[20px]">{s.title}</h2>
              <p className="m-0 text-[#7a675b] text-[15px] leading-[25px]">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap gap-[12px] text-[14px]">
          <Link to="/terms" className="font-bold text-[#c8312b] no-underline hover:underline">
            წესები და პირობები →
          </Link>
          <Link to="/contact" className="font-bold text-[#2b1b14] no-underline hover:underline">
            კონტაქტი / მხარდაჭერა →
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
