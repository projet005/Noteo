/**
 * Vérification de la configuration Supabase de Noteo (app).
 * Usage : node scripts/verify-supabase.mjs
 *
 * Contrôle, sans rien modifier :
 *  1. présence + format des variables d'environnement
 *  2. joignabilité du projet (GET /auth/v1/health)
 *  3. validité de la clé anon (POST /auth/v1/token avec identifiants bidons :
 *     400 = clé acceptée · 401 = clé invalide · 429 = rate-limit temporaire)
 *  4. état du schéma (GET /rest/v1/profiles : 200 = tables OK · 404 PGRST205 =
 *     schéma non appliqué · 401 = clé invalide)
 *
 * Sortie : rapport lisible + code de sortie 0 si tout est OK (schéma appliqué).
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, '.env');

function loadEnv() {
  if (!existsSync(envPath)) return {};
  const out = {};
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq > 0) out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

const env = loadEnv();
const url = env.VITE_SUPABASE_URL ?? '';
const key = env.VITE_SUPABASE_ANON_KEY ?? '';

let ok = true;
const line = (label, status, detail = '') =>
  console.log(`${status ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);

console.log('=== Vérification Supabase Noteo ===\n');

// 1. Format
const urlOk = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url);
const keyOk =
  !!key && !key.includes('…') && /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key);
line('URL Supabase présente et valide', urlOk, url);
line('Clé anon présente et au format JWT (3 segments)', keyOk, keyOk ? `longueur ${key.length}` : '');
ok = ok && urlOk && keyOk;

if (!urlOk || !keyOk) {
  console.log('\n➡️  Corrigez .env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) puis relancez.');
  process.exit(1);
}

// 2. Health
try {
  const r = await fetch(`${url}/auth/v1/health`, { signal: AbortSignal.timeout(15000) });
  line('Projet joignable (auth health)', r.ok || r.status === 401, `HTTP ${r.status}`);
  ok = ok && (r.ok || r.status === 401);
} catch (e) {
  line('Projet joignable (auth health)', false, e.message);
  ok = false;
}

// 3. Clé anon (endpoint token, identifiants bidons)
try {
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verify@noteo.invalid', password: 'x' }),
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 400) line('Clé anon valide (auth accepte la requête)', true, 'HTTP 400 = credentials refusés, clé OK');
  else if (r.status === 401) line('Clé anon valide (auth accepte la requête)', false, 'HTTP 401 = clé invalide');
  else if (r.status === 429) line('Clé anon valide (auth accepte la requête)', true, 'HTTP 429 = rate-limit temporaire, clé OK');
  else line('Clé anon valide (auth accepte la requête)', false, `HTTP ${r.status} inattendu`);
} catch (e) {
  line('Clé anon valide (auth accepte la requête)', false, e.message);
  ok = false;
}

// 4. Schéma
try {
  const r = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 200) line('Schéma appliqué (table profiles accessible)', true);
  else if (r.status === 404) {
    const body = await r.text();
    line('Schéma appliqué (table profiles accessible)', false, 'table absente — exécutez schema.sql dans le SQL Editor');
    ok = false;
  } else if (r.status === 401) {
    line('Schéma appliqué (table profiles accessible)', false, 'HTTP 401 = clé invalide');
    ok = false;
  } else {
    line('Schéma appliqué (table profiles accessible)', false, `HTTP ${r.status} — ${(await r.text()).slice(0, 120)}`);
    ok = false;
  }
} catch (e) {
  line('Schéma appliqué (table profiles accessible)', false, e.message);
  ok = false;
}

console.log(`\n${ok ? '✅ Configuration Supabase prête.' : '❌ Points à corriger (voir ci-dessus).'}`);
process.exit(ok ? 0 : 1);
