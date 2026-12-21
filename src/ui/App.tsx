import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { HomePage } from './components/HomePage';
import { ProjectDetail } from './components/ProjectDetail';
import { UnitDetail } from './components/UnitDetail';
import { AboutPage } from './pages/AboutPage';
import { SettingsPage } from './components/SettingsPage';
import ToastContainer from './components/Toast';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToggleDoneTodos } from './components/ToggleDoneTodos';
import { useProjectStore } from './stores/projectStore';
import { useUiPreferencesStore } from './stores/uiPreferencesStore';
import { BASE_PATH } from '@/ui/config';

function AppBanner() {
  const location = useLocation();
  const isUnitDetailPage = location.pathname.startsWith('/units/');

  if (!isUnitDetailPage) {
    return null;
  }

  return (
    <div className="mb-6 flex justify-end">
      <ToggleDoneTodos />
    </div>
  );
}

export function App() {
  const { loadProjects } = useProjectStore();
  const { initFromStorage } = useUiPreferencesStore();

  // Load projects and restore UI preferences on mount
  useEffect(() => {
    loadProjects();
    void initFromStorage();
  }, [loadProjects, initFromStorage]);

  return (
    <Router basename={BASE_PATH}>
      <div className="min-h-screen flex flex-col bg-ground text-ink">
        <Navbar />
        <div className="flex-1 w-full max-w-4xl mx-auto px-4 pt-5 pb-28 md:px-6 md:pt-8 md:pb-12 flex flex-col">
          <AppBanner />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/units/:unitId" element={<UnitDetail />} />
            </Routes>
          </main>
          <Footer />
        </div>
        <ToastContainer />
      </div>
    </Router>
  );
}
