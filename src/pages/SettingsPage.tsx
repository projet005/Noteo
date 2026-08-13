import { useState } from 'react';
import { Loader2, LogOut, Moon, Play, Sun, User } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { formatDate } from '../lib/format';

/** Segment control générique (apparence / langue). */
function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-xl border border-line/90 bg-glass/5 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
            value === option.value
              ? 'bg-accent text-accent-ink'
              : 'text-mut hover:text-fg'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const { user, profile, signOut } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch (err) {
      console.error('Sign out error', err);
      setSignOutError(err instanceof Error ? err.message : t('auth.unknownError'));
    } finally {
      setSigningOut(false);
    }
  };

  const replayTour = () => {
    window.dispatchEvent(new Event('noteo:start-tour'));
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold text-fg">{t('settings.title')}</h1>
        <p className="mt-1 text-sm text-mut">{t('settings.subtitle')}</p>
      </header>

      {/* Profil */}
      <section className="card p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-fg">
          <User size={16} className="text-accent" />
          {t('settings.profile')}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="label">{t('settings.email')}</p>
            <p className="text-sm text-fg">{user?.email ?? '—'}</p>
          </div>
          <div>
            <p className="label">{t('settings.memberSince')}</p>
            <p className="text-sm text-fg">
              {formatDate(lang, profile?.created_at ?? user?.created_at ?? null)}
            </p>
          </div>
        </div>
      </section>

      {/* Préférences */}
      <section className="card p-6">
        <h2 className="font-display text-base font-semibold text-fg">
          {t('settings.preferences')}
        </h2>
        <div className="mt-4 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {theme === 'dark' ? <Moon size={16} className="text-mut" /> : <Sun size={16} className="text-mut" />}
              <span className="text-sm font-medium text-fg">{t('settings.appearance')}</span>
            </div>
            <Segmented
              options={[
                { value: 'dark', label: t('settings.dark') },
                { value: 'light', label: t('settings.light') },
              ]}
              value={theme}
              onChange={setTheme}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-fg">{t('settings.language')}</span>
            <Segmented
              options={[
                { value: 'fr', label: t('settings.french') },
                { value: 'en', label: t('settings.english') },
              ]}
              value={lang}
              onChange={setLang}
            />
          </div>
        </div>
      </section>

      {/* Données */}
      <section className="card p-6">
        <h2 className="font-display text-base font-semibold text-fg">{t('settings.data')}</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-fg">{t('settings.replayTour')}</p>
            <p className="mt-0.5 text-xs text-mut">{t('settings.replayTourHint')}</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={replayTour}>
            <Play size={15} />
            {t('settings.replayTour')}
          </button>
        </div>
      </section>

      {/* Compte */}
      <section className="card border-danger/25 p-6">
        <h2 className="font-display text-base font-semibold text-fg">{t('settings.account')}</h2>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-mut">{user?.email ?? '—'}</p>
            {signOutError && (
              <p className="mt-1 text-xs text-danger">{signOutError}</p>
            )}
          </div>
          <button type="button" className="btn btn-danger" onClick={() => void handleSignOut()} disabled={signingOut}>
            {signingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
            {t('settings.signOut')}
          </button>
        </div>
      </section>

      {/* À propos */}
      <section className="card p-6">
        <h2 className="font-display text-base font-semibold text-fg">{t('settings.about')}</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="space-y-1">
            <p className="text-mut">{t('settings.madeWith')}</p>
            <p className="text-mut">{t('settings.stack')}</p>
          </div>
          <p className="font-display font-semibold text-fg">
            {t('settings.version')} 0.1.0
          </p>
        </div>
      </section>
    </div>
  );
}
