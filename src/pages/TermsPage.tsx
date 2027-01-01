import { Link } from 'react-router-dom';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';

const SECTIONS = [
  {
    title: '1. პლატფორმის დანიშნულება',
    body: 'BuyMeAKhinkali არის ქართული პლატფორმა, რომელიც ავტორებს, სტრიმერებს და შემოქმედებით ადამიანებს ეხმარება მიიღონ ნებაყოფლობითი მხარდაჭერა ხინკლის, ქართული სუფრის კერძების, ვიდეო-სადღეგრძელოების და ყოველთვიური კლუბის წევრობის სახით.',
  },
  {
    title: '2. საკომისიო და გადახდები',
    body: 'გვერდის შექმნა და გამოყენება უფასოა. პლატფორმა იტოვებს 5%-იან საკომისიოს თითოეული მიღებული მხარდაჭერიდან, ხოლო დარჩენილი 95% ირიცხება ავტორის ბალანსზე. თანხის გატანა შესაძლებელია ავტორის მიერ მითითებულ ქართულ საბანკო ანგარიშზე (IBAN).',
  },
  {
    title: '3. სადღეგრძელოების 12-საათიანი დაცვა',
    body: 'ვიდეო-სადღეგრძელოს შეკვეთისას თანხა დროებით ინახება პლატფორმაზე. ავტორის მიერ ვიდეოს ატვირთვის შემდეგ დამკვეთს/მიმღებს აქვს 12 საათი მიღების დასადასტურებლად. ამ ვადის გასვლის შემდეგ (თუ დავა არ გახსნილა), თანხა ავტომატურად ირიცხება ავტორის ბალანსზე. თუ ავტორი შეკვეთას უარყოფს, თანხა უბრუნდება დამკვეთს.',
  },
  {
    title: '4. კონტენტი, მოდერაცია და აკრძალვები',
    body: 'მხარდაჭერის შეტყობინებებსა და ვიდეო-გაგზავნებში აკრძალულია შეურაცხყოფა, სიძულვილის ენა, თაღლითობა, სპამი და საავტორო უფლებების დამრღვევი ან უკანონო მასალა. პლატფორმა იტოვებს უფლებას წაშალოს დამრღვევი კონტენტი ან დროებით შეაჩეროს ანგარიში.',
  },
  {
    title: '5. პასუხისმგებლობის შეზღუდვა',
    body: 'BuyMeAKhinkali უზრუნველყოფს ტექნიკურ შუამავლობას მხარდამჭერებსა და ავტორებს შორის. ავტორები თავად აგებენ პასუხს თავიანთ საჯარო კონტენტსა და დაპირებულ ბონუსებზე. სადავო საკითხებზე მოგვწერეთ კონტაქტის გვერდიდან.',
  },
];

export function TermsPage() {
  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      <PublicHeader />
      <main className="w-full max-w-[920px] mx-auto flex-1 px-[16px] sm:px-[24px] md:px-[40px] py-[28px] sm:py-[40px] flex flex-col gap-[24px]">
        <div className="flex flex-col gap-[8px]">
          <Link to="/" className="text-[14px] font-bold text-[#c8312b] no-underline hover:underline self-start">
            ← მთავარზე დაბრუნება
          </Link>
          <h1 className="m-0 font-black text-[#2b1b14] text-[28px] sm:text-[38px] leading-tight">
            წესები და პირობები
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
          <Link to="/privacy" className="font-bold text-[#c8312b] no-underline hover:underline">
            კონფიდენციალურობის პოლიტიკა →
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
