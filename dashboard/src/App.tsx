import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { SiteLayout } from '@/components/layout/SiteLayout';
import { HomePage } from '@/pages/Home';
import { FeaturesPage } from '@/pages/Features';
import { CommandsPage } from '@/pages/Commands';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { TranscriptPage } from '@/pages/Transcript';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="transcripts/:transcriptId" element={<TranscriptPage />} />
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="features" element={<FeaturesPage />} />
          <Route path="commands" element={<CommandsPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
