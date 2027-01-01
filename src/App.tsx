import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { RouteTitleSync } from './components/RouteTitleSync';
import { LandingPage } from './pages/LandingPage';

// Lazy-load secondary, dashboard, admin, and lightweight OBS overlay routes
const AuthorsPage = lazy(() => import('./pages/AuthorsPage').then((m) => ({ default: m.AuthorsPage })));
const CreatorPage = lazy(() => import('./pages/CreatorPage').then((m) => ({ default: m.CreatorPage })));
const CreatorDashboardPage = lazy(() => import('./pages/CreatorDashboardPage').then((m) => ({ default: m.CreatorDashboardPage })));
const SupportersPage = lazy(() => import('./pages/SupportersPage').then((m) => ({ default: m.SupportersPage })));
const GreetingsPage = lazy(() => import('./pages/GreetingsPage').then((m) => ({ default: m.GreetingsPage })));
const GreetingGiftPage = lazy(() => import('./pages/GreetingGiftPage').then((m) => ({ default: m.GreetingGiftPage })));
const GoalPage = lazy(() => import('./pages/GoalPage').then((m) => ({ default: m.GoalPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const WidgetsPage = lazy(() => import('./pages/WidgetsPage').then((m) => ({ default: m.WidgetsPage })));
const ProfileEditPage = lazy(() => import('./pages/ProfileEditPage').then((m) => ({ default: m.ProfileEditPage })));
const PaymentsPage = lazy(() => import('./pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminPanelPage = lazy(() => import('./pages/AdminPanelPage').then((m) => ({ default: m.AdminPanelPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const ThankYouPage = lazy(() => import('./pages/ThankYouPage').then((m) => ({ default: m.ThankYouPage })));
const PaymentFailedPage = lazy(() => import('./pages/PaymentFailedPage').then((m) => ({ default: m.PaymentFailedPage })));
const OverlayAlertPage = lazy(() => import('./pages/OverlayAlertPage').then((m) => ({ default: m.OverlayAlertPage })));
const OverlayGoalPage = lazy(() => import('./pages/OverlayGoalPage').then((m) => ({ default: m.OverlayGoalPage })));
const OverlayMediaPage = lazy(() => import('./pages/OverlayMediaPage').then((m) => ({ default: m.OverlayMediaPage })));
const OverlayCreditsPage = lazy(() => import('./pages/OverlayCreditsPage').then((m) => ({ default: m.OverlayCreditsPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const ModulesPage = lazy(() => import('./pages/ModulesPage').then((m) => ({ default: m.ModulesPage })));
const MyDonationsPage = lazy(() => import('./pages/MyDonationsPage').then((m) => ({ default: m.MyDonationsPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

function RouteFallback() {
  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex items-center justify-center">
      <div className="size-[36px] rounded-full border-4 border-[#fbe9cf] border-t-[#c8312b] animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <RouteTitleSync />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/authors" element={<AuthorsPage />} />
            <Route path="/creator" element={<Navigate to="/authors" replace />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<CreatorDashboardPage />} />
            <Route path="/dashboard/modules" element={<ModulesPage />} />
            <Route path="/dashboard/supporters" element={<SupportersPage />} />
            <Route path="/dashboard/sent" element={<MyDonationsPage />} />
            <Route path="/dashboard/greetings" element={<GreetingsPage />} />
            <Route path="/dashboard/goal" element={<GoalPage />} />
            <Route path="/dashboard/analytics" element={<AnalyticsPage />} />
            <Route path="/dashboard/widgets" element={<WidgetsPage />} />
            <Route path="/dashboard/profile" element={<ProfileEditPage />} />
            <Route path="/dashboard/payments" element={<PaymentsPage />} />
            <Route path="/dashboard/settings" element={<SettingsPage />} />
            <Route path="/admin" element={<AdminPanelPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/login" element={<Navigate to="/auth?mode=login" replace />} />
            <Route path="/signup" element={<Navigate to="/auth?mode=signup" replace />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/thank-you/:code" element={<ThankYouPage />} />
            <Route path="/payment-failed" element={<PaymentFailedPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/overlay/:slug" element={<OverlayAlertPage />} />
            <Route path="/overlay/:slug/goal" element={<OverlayGoalPage />} />
            <Route path="/overlay/:slug/goal/:goalId" element={<OverlayGoalPage />} />
            <Route path="/overlay/:slug/media" element={<OverlayMediaPage />} />
            <Route path="/overlay/:slug/credits" element={<OverlayCreditsPage />} />
            <Route path="/g/:code" element={<GreetingGiftPage />} />
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="/:slug" element={<CreatorPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
}
