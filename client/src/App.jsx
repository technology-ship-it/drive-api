// All pages (routes) of the website are defined here.
import { Routes, Route } from 'react-router-dom';

import DashboardLayout from './layouts/DashboardLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ComingSoon from './pages/ComingSoon.jsx';
import GoogleDrive from './pages/GoogleDrive.jsx';
import Files from './pages/Files.jsx';
import Reports from './pages/Reports.jsx';
import NotFound from './pages/NotFound.jsx';

function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/files" element={<Files />} />
        <Route path="/drive" element={<GoogleDrive />} />
        <Route path="/analysis" element={<ComingSoon title="AI Analysis" phase="Phase 8" />} />
        <Route path="/chat" element={<ComingSoon title="AI Chat Assistant" phase="Phase 11" />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<ComingSoon title="Settings" phase="Phase 3" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
