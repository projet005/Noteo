import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/auth';
import { I18nProvider } from './lib/i18n';
import { ThemeProvider } from './lib/theme';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import CoursesPage from './pages/CoursesPage';
import DashboardPage from './pages/DashboardPage';
import SemestersPage from './pages/SemestersPage';
import SettingsPage from './pages/SettingsPage';

/** Écran de démarrage pendant la restauration de session. */
function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent font-display text-2xl font-bold text-accent-ink">
        N
      </span>
      <Loader2 size={20} className="animate-spin text-accent" />
    </div>
  );
}

/**
 * Porte d'entrée : pas de session → écran d'authentification,
 * sinon le layout applicatif (avec ses routes imbriquées).
 */
function Gate() {
  const { authReady, session, localMode } = useAuth();

  if (localMode) return <Layout />;
  if (!authReady) return <Splash />;
  if (!session) return <AuthPage />;
  return (
    <Layout />
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <HashRouter>
            <Routes>
              <Route path="/" element={<Gate />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="semesters" element={<SemestersPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
