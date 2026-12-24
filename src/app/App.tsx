import { useAppUpdates } from './useAppUpdates';
import { useEffect } from 'react';
import { HashRouter, Route, Routes, useNavigate } from 'react-router';
import { ResetPasswordPage } from '../features/account/ResetPasswordPage';
import { SignInPage } from '../features/account/SignInPage';
import { HomePage } from '../features/dashboard/HomePage';
import { LibraryPage } from '../features/library/LibraryPage';
import { MindMapPage } from '../features/mindMaps/MindMapPage';
import { MindMapsPage } from '../features/mindMaps/MindMapsPage';
import { ProgressPage } from '../features/report/ProgressPage';
import { MoneyPage } from '../features/money/MoneyPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { SkillPage } from '../features/skills/SkillPage';
import { BadHabitPage } from '../features/badHabits/BadHabitPage';
import { useAccountStore } from '../store/accountStore';
import { useCloudSync } from '../sync/useCloudSync';
import { AppLayout } from './AppLayout';
import { CustomColorStyles } from '../features/appearance/CustomColorStyles';
import { NotFoundPage } from './NotFoundPage';
import { GuidePage } from '../features/about/GuidePage';
import { PrivacyPage } from '../features/about/PrivacyPage';
import { MorePage } from './MorePage';
import { TrackersPage } from '../features/trackers/TrackersPage';
import { useApplyTheme } from './useApplyTheme';

export function App() {
  useApplyTheme();
  useCloudSync();
  useAppUpdates();

  // Hash routing keeps deep links working on static hosts such as GitHub Pages.
  return (
    <HashRouter>
      <CustomColorStyles />
      <PasswordRecoveryRedirect />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="skills" element={<TrackersPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="skills/:skillId" element={<SkillPage />} />
          <Route path="bad-habits/:habitId" element={<BadHabitPage />} />
          <Route path="report" element={<ProgressPage />} />
          <Route path="money" element={<MoneyPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="mind-maps" element={<MindMapsPage />} />
          <Route path="mind-maps/:mapId" element={<MindMapPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="guide" element={<GuidePage />} />
          <Route path="sign-in" element={<SignInPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

/** Sends someone arriving from a password reset email to the new-password form. */
function PasswordRecoveryRedirect() {
  const navigate = useNavigate();
  const passwordRecovery = useAccountStore((state) => state.passwordRecovery);

  useEffect(() => {
    if (passwordRecovery) void navigate('/reset-password', { replace: true });
  }, [passwordRecovery, navigate]);

  return null;
}
