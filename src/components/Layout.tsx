import { NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  CalendarRange,
  Globe,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { useAuth } from '../lib/auth';
import Onboarding from './Onboarding';

/** Logo Noteo : marque ambre sur fond sombre, typographie Space Grotesk. */
function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-accent font-display font-bold text-accent-ink"
      style={{ width: size, height: size, fontSize: size * 0.52 }}
    >
      N
    </span>
  );
}

export default function Layout() {
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { localMode } = useAuth();

  const navItems = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/courses', label: t('nav.courses'), icon: BookOpen },
    { to: '/semesters', label: t('nav.semesters'), icon: CalendarRange },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-surface">
      {/* ------- Sidebar bureau (≥900px) ------- */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line/90 bg-elevated/40 px-4 py-6 backdrop-blur-xl sidebar:flex">
        <div className="flex items-center gap-3 px-2">
          <LogoMark />
          <div>
            <p className="font-display text-lg font-bold leading-none text-fg">
              {t('app.name')}
            </p>
            <p className="mt-1 text-[11px] leading-none text-mut">{t('app.tagline')}</p>
          </div>
        </div>

        {localMode && (
          <p className="mt-4 rounded-lg border border-accent/25 bg-accent/10 px-2.5 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-accent">
            {t('nav.localBadge')}
          </p>
        )}

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent/10 text-accent'
                    : 'text-mut hover:bg-glass/10 hover:text-fg'
                }`
              }
            >
              <Icon size={17} strokeWidth={1.9} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 flex flex-col gap-1 border-t border-line/90 pt-4">
          <button
            type="button"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-mut transition-colors hover:bg-glass/10 hover:text-fg"
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={17} strokeWidth={1.9} /> : <Moon size={17} strokeWidth={1.9} />}
            {t('nav.theme')}
          </button>
          <button
            type="button"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-mut transition-colors hover:bg-glass/10 hover:text-fg"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
          >
            <Globe size={17} strokeWidth={1.9} />
            <span className="flex items-center gap-2">
              {t('nav.language')}
              <span className="rounded-md border border-line/90 bg-glass/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-mut">
                {lang}
              </span>
            </span>
          </button>
        </div>
      </aside>

      {/* ------- Barre compacte (mobile <900px) ------- */}
      <header className="sticky top-0 z-30 flex w-full flex-col border-b border-line/90 bg-elevated/50 backdrop-blur-xl sidebar:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <LogoMark size={30} />
            <p className="font-display text-base font-bold text-fg">{t('app.name')}</p>
            {localMode && (
              <span className="rounded-md border border-accent/25 bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">
                {t('nav.localBadge')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" className="btn-icon" onClick={toggleTheme} aria-label={t('nav.theme')}>
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              className="rounded-lg px-2 py-1.5 text-xs font-semibold uppercase text-mut hover:bg-glass/10 hover:text-fg"
              onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            >
              {lang}
            </button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  isActive ? 'bg-accent/10 text-accent' : 'text-mut hover:bg-glass/10 hover:text-fg'
                }`
              }
            >
              <Icon size={15} strokeWidth={1.9} />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* ------- Zone principale ------- */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>

      <Onboarding />
    </div>
  );
}
