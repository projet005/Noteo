import { createClient } from '@supabase/supabase-js';

/**
 * Client Supabase central.
 * Les clés sont des clés « anon » publiques (protégées par RLS côté serveur) —
 * elles sont documentées dans le README et stockées dans .env (gitignoré).
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Vrai si les deux variables sont présentes ET ressemblent à une vraie
 * clé anon (JWT). Les clés tronquées du type « eyJhbG… » (avec points de
 * suspension) sont refusées : l'authentification échouerait silencieusement.
 */
function looksLikeJwt(value: string | undefined): value is string {
  if (!value || value.includes('…')) return false;
  return /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value);
}

function looksLikeSupabaseUrl(value: string | undefined): boolean {
  return Boolean(value && /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(value));
}

export const hasValidSupabaseConfig =
  looksLikeSupabaseUrl(supabaseUrl) && looksLikeJwt(supabaseAnonKey);

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variables VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY manquantes. Voir README.md.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
