import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { SiteLayout } from '@/components/layout/SiteLayout';
import { AuthProvider } from '@/context/AuthContext';
import { HomePage } from '@/pages/Home';
import { FeaturesPage } from '@/pages/Features';
import { CommandsPage } from '@/pages/Commands';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { TranscriptPage } from '@/pages/Transcript';
import { AuthCallbackPage } from '@/pages/dashboard/AuthCallbackPage';
import { DashboardLayout } from '@/pages/dashboard/DashboardLayout';
import { DashboardHomePage } from '@/pages/dashboard/DashboardHomePage';
import { GuildChannelsPage } from '@/pages/dashboard/GuildChannelsPage';
import { GuildOverviewPage } from '@/pages/dashboard/GuildOverviewPage';
import { GuildSettingsPage } from '@/pages/dashboard/GuildSettingsPage';
import { GuildWelcomePage } from '@/pages/dashboard/GuildWelcomePage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path='transcripts/:transcriptId' element={<TranscriptPage />} />
          <Route path='dashboard/auth/callback' element={<AuthCallbackPage />} />
          <Route path='dashboard' element={<DashboardLayout />}>
            <Route index element={<DashboardHomePage />} />
            <Route path=':guildId' element={<GuildOverviewPage />} />
            <Route path=':guildId/channels' element={<GuildChannelsPage />} />
            <Route path=':guildId/welcome' element={<GuildWelcomePage />} />
            <Route path=':guildId/settings' element={<GuildSettingsPage />} />
          </Route>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path='features' element={<FeaturesPage />} />
            <Route path='commands' element={<CommandsPage />} />
            <Route path='terms' element={<TermsPage />} />
            <Route path='privacy' element={<PrivacyPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
