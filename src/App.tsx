import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { AuthorsPage } from './pages/AuthorsPage';
import { CreatorPage } from './pages/CreatorPage';
import { CreatorDashboardPage } from './pages/CreatorDashboardPage';
import { SupportersPage } from './pages/SupportersPage';
import { GreetingsPage } from './pages/GreetingsPage';
import { GreetingGiftPage } from './pages/GreetingGiftPage';
import { GoalPage } from './pages/GoalPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { WidgetsPage } from './pages/WidgetsPage';
import { ProfileEditPage } from './pages/ProfileEditPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { AuthPage } from './pages/AuthPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ThankYouPage } from './pages/ThankYouPage';
import { PaymentFailedPage } from './pages/PaymentFailedPage';
import { OverlayAlertPage } from './pages/OverlayAlertPage';
import { OverlayGoalPage } from './pages/OverlayGoalPage';
import { OverlayMediaPage } from './pages/OverlayMediaPage';
import { OverlayCreditsPage } from './pages/OverlayCreditsPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ModulesPage } from './pages/ModulesPage';
import { MyDonationsPage } from './pages/MyDonationsPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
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
          <Route path="/payment-failed" element={<PaymentFailedPage />} />
          <Route path="/overlay/:slug" element={<OverlayAlertPage />} />
          <Route path="/overlay/:slug/goal" element={<OverlayGoalPage />} />
          <Route path="/overlay/:slug/goal/:goalId" element={<OverlayGoalPage />} />
          <Route path="/overlay/:slug/media" element={<OverlayMediaPage />} />
          <Route path="/overlay/:slug/credits" element={<OverlayCreditsPage />} />
          <Route path="/g/:code" element={<GreetingGiftPage />} />
          <Route path="/:slug" element={<CreatorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
