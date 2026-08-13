import { useState, type FormEvent } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { hasValidSupabaseConfig, supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useI18n, type TranslationKey } from '../lib/i18n';

/**
 * Mappe les erreurs Supabase courantes vers le dictionnaire FR/EN.
 * Retourne null si aucun mapping connu (message brut affiché en secours).
 */
function mapAuthError(message: string, t: (key: TranslationKey) => string): string | null {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid password'))
    return t('auth.errInvalidCredentials');
  if (m.includes('already registered') || m.includes('already been registered'))
    return t('auth.errEmailTaken');
  if (m.includes('email not confirmed')) return t('auth.errEmailNotConfirmed');
  if (m.includes('fetch') || m.includes('network') || m.includes('failed to fetch'))
    return t('auth.errNetwork');
  return null;
}

/** Écran d'authentification Supabase (connexion / inscription). */
export default function AuthPage() {
  const { t } = useI18n();
  const { enterLocalMode } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = () => {
    setMode((prev) => (prev === 'login' ? 'signup' : 'login'));
    setError(null);
    setInfo(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!hasValidSupabaseConfig) {
      setError(t('auth.errConfig'));
      return;
    }

    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes('@')) {
      setError(t('auth.invalidEmail'));
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError(t('auth.passwordTooShort'));
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmed,
          password,
        });
        if (signInError) throw signInError;
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmed,
          password,
        });
        if (signUpError) throw signUpError;

        // Crée la ligne profil (au cas où aucun trigger SQL ne le ferait).
        if (data.user) {
          try {
            await supabase
              .from('profiles')
              .upsert({ id: data.user.id, onboarded: false }, { onConflict: 'id' });
          } catch (err) {
            console.warn('Profil non créé automatiquement', err);
          }
        }

        // Confirmation d'email requise : pas de session immédiate.
        if (!data.session) {
          setInfo(t('auth.checkEmail'));
          setMode('login');
        }
      }
    } catch (err) {
      console.error('Auth error', err);
      const message = err instanceof Error ? err.message : t('auth.unknownError');
      setError(mapAuthError(message, t) ?? message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent font-display text-2xl font-bold text-accent-ink">
            N
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-fg">{t('app.name')}</h1>
            <p className="mt-1 text-sm text-mut">{t('app.tagline')}</p>
          </div>
        </div>

        <div className="card animate-fadeUp p-7 shadow-modal">
          <h2 className="font-display text-lg font-semibold text-fg">
            {mode === 'login' ? t('auth.loginTitle') : t('auth.signupTitle')}
          </h2>
          <p className="mt-1 text-sm text-mut">
            {mode === 'login' ? t('auth.loginSubtitle') : t('auth.signupSubtitle')}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="auth-email">
                {t('auth.email')}
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="input"
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="auth-password">
                {t('auth.password')}
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="input"
                placeholder={t('auth.passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === 'signup' ? 6 : undefined}
              />
            </div>

            {error && (
              <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
                {error}
              </p>
            )}
            {info && (
              <p className="rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-sm text-accent">
                {info}
              </p>
            )}

            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy && <Loader2 size={16} className="animate-spin" />}
              {mode === 'login'
                ? busy
                  ? t('auth.signingIn')
                  : t('auth.signIn')
                : busy
                  ? t('auth.creating')
                  : t('auth.signUp')}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-mut">
            {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
            <button
              type="button"
              className="font-medium text-accent underline-offset-4 hover:underline"
              onClick={switchMode}
            >
              {mode === 'login' ? t('auth.createOne') : t('auth.logIn')}
            </button>
          </p>
        </div>

        {/* Mode démonstration locale : utilisable sans compte ni schéma. */}
        <div className="mt-5 rounded-2xl border border-line/90 bg-glass/5 p-5 text-center">
          <p className="text-sm font-medium text-fg">{t('auth.localMode')}</p>
          <p className="mt-1 text-xs text-mut">{t('auth.localModeHint')}</p>
          <button
            type="button"
            className="btn btn-ghost mt-3"
            onClick={enterLocalMode}
          >
            <Sparkles size={15} className="text-accent" />
            {t('auth.localModeCta')}
          </button>
        </div>
      </div>
    </div>
  );
}
