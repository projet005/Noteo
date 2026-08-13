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

interface AuthValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** true une fois la session initiale restaurée (getSession). */
  authReady: boolean;
  /** true quand le profil est chargé (ou qu'il n'y a pas de session). */
  profileReady: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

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

  const refreshProfile = useCallback(async () => {
    const uid = session?.user.id;
    if (!uid) return;
    setProfile(await fetchProfile(uid));
  }, [session?.user.id]);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const uid = session?.user.id;
      if (!uid) return;
      const { error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', uid);
      if (error) throw error;
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [session?.user.id],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      authReady,
      profileReady: !session || profile !== null,
      signOut,
      refreshProfile,
      updateProfile,
    }),
    [session, profile, authReady, signOut, refreshProfile, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  return ctx;
}
