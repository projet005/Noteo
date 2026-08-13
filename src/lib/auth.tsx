import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Profile } from './types';
import {
  enterLocalMode as applyLocalMode,
  exitLocalMode as removeLocalMode,
  isLocalMode,
  isLocalOnboarded,
  LOCAL_USER_EMAIL,
  LOCAL_USER_ID,
  setLocalOnboarded,
} from './localmode';

interface AuthValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** true une fois la session initiale restaurée (getSession). */
  authReady: boolean;
  /** true quand le profil est chargé (ou qu'il n'y a pas de session). */
  profileReady: boolean;
  /** Mode démonstration locale (aucun compte, données localStorage). */
  localMode: boolean;
  enterLocalMode: () => void;
  exitLocalMode: () => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Utilisateur fictif du mode démonstration locale. */
const LOCAL_USER = {
  id: LOCAL_USER_ID,
  email: LOCAL_USER_EMAIL,
  created_at: new Date().toISOString(),
} as User;

const LOCAL_PROFILE: Profile = {
  id: LOCAL_USER_ID,
  onboarded: false,
  full_name: null,
  created_at: new Date().toISOString(),
};

async function fetchProfile(uid: string): Promise<Profile | null> {
  let { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;

  // Profil absent (pas de trigger SQL côté serveur) : on le crée.
  if (!data) {
    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert({ id: uid, onboarded: false }, { onConflict: 'id' });
    if (upsertError) throw upsertError;
    const res = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (res.error) throw res.error;
    data = res.data;
  }
  return (data as Profile) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [localMode, setLocalMode] = useState<boolean>(() => isLocalMode());

  // Restauration de session + écoute des changements d'état d'authentification.
  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) {
          setSession(data.session);
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSession(null);
          setAuthReady(true);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!cancelled) {
        setSession(nextSession);
        setAuthReady(true);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  // Chargement du profil quand un utilisateur est connecté.
  useEffect(() => {
    const uid = session?.user.id;
    if (!uid) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    fetchProfile(uid)
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch((err) => {
        console.error('Échec du chargement du profil', err);
        if (!cancelled) setProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [session?.user.id]);

  const enterLocalMode = useCallback(() => {
    applyLocalMode();
    setLocalMode(true);
    setSession(null);
    setProfile({ ...LOCAL_PROFILE, onboarded: isLocalOnboarded() });
  }, []);

  const exitLocalMode = useCallback(() => {
    removeLocalMode();
    setLocalMode(false);
    setProfile(null);
    setSession(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (localMode) {
      setProfile({ ...LOCAL_PROFILE, onboarded: isLocalOnboarded() });
      return;
    }
    const uid = session?.user.id;
    if (!uid) return;
    setProfile(await fetchProfile(uid));
  }, [localMode, session?.user.id]);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (localMode) {
        if (patch.onboarded) setLocalOnboarded();
        setProfile((prev) =>
          prev ? { ...prev, ...patch, onboarded: patch.onboarded ?? prev.onboarded } : prev,
        );
        return;
      }
      const uid = session?.user.id;
      if (!uid) return;
      const { error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', uid);
      if (error) throw error;
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [localMode, session?.user.id],
  );

  const signOut = useCallback(async () => {
    if (localMode) {
      exitLocalMode();
      return;
    }
    await supabase.auth.signOut();
    setProfile(null);
  }, [localMode, exitLocalMode]);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      user: localMode ? LOCAL_USER : (session?.user ?? null),
      profile: localMode ? { ...LOCAL_PROFILE, onboarded: isLocalOnboarded() } : profile,
      authReady: localMode ? true : authReady,
      profileReady: localMode ? true : !session || profile !== null,
      localMode,
      enterLocalMode,
      exitLocalMode,
      signOut,
      refreshProfile,
      updateProfile,
    }),
    [
      session,
      profile,
      authReady,
      localMode,
      enterLocalMode,
      exitLocalMode,
      signOut,
      refreshProfile,
      updateProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  return ctx;
}
