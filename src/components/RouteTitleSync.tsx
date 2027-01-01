import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const STATIC_TITLES: Record<string, string> = {
  '/': 'BuyMeAKhinkali — მხარი დაუჭირე ავტორს ერთი ხინკლით',
  '/authors': 'ავტორები — BuyMeAKhinkali',
  '/onboarding': 'პროფილის მოწყობა — BuyMeAKhinkali',
  '/dashboard': 'მთავარი — BuyMeAKhinkali',
  '/dashboard/modules': 'მოდულები — BuyMeAKhinkali',
  '/dashboard/supporters': 'მხარდამჭერები — BuyMeAKhinkali',
  '/dashboard/sent': 'გაცემული თანხები — BuyMeAKhinkali',
  '/dashboard/greetings': 'სადღეგრძელოები — BuyMeAKhinkali',
  '/dashboard/goal': 'მიზნები — BuyMeAKhinkali',
  '/dashboard/analytics': 'ანალიტიკა — BuyMeAKhinkali',
  '/dashboard/widgets': 'სტრიმი და ბონუსები — BuyMeAKhinkali',
  '/dashboard/profile': 'გვერდის რედაქტირება — BuyMeAKhinkali',
  '/dashboard/payments': 'გადახდები — BuyMeAKhinkali',
  '/dashboard/settings': 'პარამეტრები — BuyMeAKhinkali',
  '/admin': 'ადმინ-პანელი — BuyMeAKhinkali',
  '/auth': 'შესვლა / რეგისტრაცია — BuyMeAKhinkali',
  '/forgot-password': 'პაროლის აღდგენა — BuyMeAKhinkali',
  '/reset-password': 'ახალი პაროლი — BuyMeAKhinkali',
  '/thank-you': 'მადლობა მხარდაჭერისთვის! — BuyMeAKhinkali',
  '/payment-failed': 'გადახდა ვერ შესრულდა — BuyMeAKhinkali',
  '/terms': 'წესები და პირობები — BuyMeAKhinkali',
  '/privacy': 'კონფიდენციალურობის პოლიტიკა — BuyMeAKhinkali',
  '/contact': 'კონტაქტი — BuyMeAKhinkali',
  '/404': 'გვერდი ვერ მოიძებნა — BuyMeAKhinkali',
};

export function RouteTitleSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    const exact = STATIC_TITLES[pathname];
    if (exact) {
      document.title = exact;
      return;
    }
    if (pathname.startsWith('/thank-you/')) {
      document.title = 'მადლობა მხარდაჭერისთვის! — BuyMeAKhinkali';
      return;
    }
    if (pathname.startsWith('/overlay/')) {
      document.title = 'OBS Overlay — BuyMeAKhinkali';
    }
  }, [pathname]);

  return null;
}
