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
import { GuildAutorolePage } from '@/pages/dashboard/GuildAutorolePage';
import { GuildChannelsPage } from '@/pages/dashboard/GuildChannelsPage';
import { GuildCountersPage } from '@/pages/dashboard/GuildCountersPage';
import { GuildGiveawaysPage } from '@/pages/dashboard/GuildGiveawaysPage';
import { GuildInvitesPage } from '@/pages/dashboard/GuildInvitesPage';
import { GuildOverviewPage } from '@/pages/dashboard/GuildOverviewPage';
import { GuildRolesPage } from '@/pages/dashboard/GuildRolesPage';
import { GuildSettingsPage } from '@/pages/dashboard/GuildSettingsPage';
import { GuildSuggestionsPage } from '@/pages/dashboard/GuildSuggestionsPage';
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
            <Route path=':guildId/autorole' element={<GuildAutorolePage />} />
            <Route path=':guildId/roles' element={<GuildRolesPage />} />
            <Route path=':guildId/invites' element={<GuildInvitesPage />} />
            <Route path=':guildId/giveaways' element={<GuildGiveawaysPage />} />
            <Route path=':guildId/suggestions' element={<GuildSuggestionsPage />} />
            <Route path=':guildId/counters' element={<GuildCountersPage />} />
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
