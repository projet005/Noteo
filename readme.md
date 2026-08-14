# Noteo — suivi de notes pour étudiants

Application **desktop** (Tauri 2) de suivi de notes : sessions (Automne / Hiver / Été),
cours avec crédits et note finale, calcul du **GPA sur l'échelle 4.33**, statistiques
graphiques et onboarding guidé. Backend d'authentification et de données : **Supabase**.

Projet 005 — dossier `projects/noteo-app/`.

## Stack

| Couche       | Technologie                                        |
| ------------ | -------------------------------------------------- |
| Shell        | Tauri 2.x (Rust) — bundler NSIS (Windows)          |
| Frontend     | React 18.3 · Vite 5.x · TypeScript 5.x (strict)    |
| Style        | Tailwind CSS 3.4.x — design system « 11 Build »    |
| Routing      | react-router-dom 6 — **HashRouter** (protocole custom Tauri) |
| Graphiques   | recharts 2.x                                        |
| Onboarding   | react-joyride 2.x                                  |
| Données      | @supabase/supabase-js 2.x (auth + CRUD)            |

## Commandes

```bash
npm install          # installe les dépendances
npm run dev          # serveur Vite (http://localhost:1420)
npm run build        # vérification TypeScript (tsc) + build de production (vite build → dist/)
npm run preview      # prévisualisation du build de production

# Icônes (une seule fois, avant le premier bundle) :
npm run tauri icon src-tauri/icons/app-icon-source.svg

# Application desktop :
npm run tauri dev    # fenêtre Tauri + hot reload
npm run tauri build  # bundle Windows (NSIS) dans src-tauri/target/release/bundle/
```

> Note : `src-tauri/tauri.conf.json` référence des icônes binaires (`icons/32x32.png`,
> `icons/icon.ico`, …) générées par `tauri icon` à partir de `app-icon-source.svg`.
> Exécutez cette commande **avant** le premier `tauri build`.

## Clés d'environnement

Copiez `.env` (déjà fourni, gitignoré) ou créez-le à la racine :

```
VITE_SUPABASE_URL=https://oovdeyfixjiggygxfmtf.supabase.co
# Clé COMPLÈTE (JWT 208 caractères) — certains affichages la tronquent visuellement (« … »).
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9vdmRleWZpeGppZ2d5Z3hmbXRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2Mjc0MzIsImV4cCI6MjEwMjIwMzQzMn0.Wp0nbVPg4Nvti8d98-Q05L1gsV8tjkDU4R1zkNYfRQ8
```

Ce sont des **clés anon publiques** (le contrôle d'accès se fait via les policies RLS
côté Supabase, jamais via la clé). Ne stockez jamais une clé `service_role` dans le client.

> ✅ **Clés vérifiées** (2026-08-13) : les clés des `.env` sont complètes (JWT 208
> caractères, 3 segments) et acceptées par l'API Supabase (health OK, auth OK,
> seule la table `profiles` est signalée absente car le schéma n'est pas encore
> appliqué). Lancez `node scripts/verify-supabase.mjs` pour re-vérifier à tout
> moment — il affiche un rapport clair (clé, health, auth, schéma).

## Structure

```
noteo-app/
├── .env                     # clés Supabase (gitignoré)
├── index.html               # entrée HTML (classe .dark par défaut)
├── vite.config.ts           # base './', port 1420
├── tailwind.config.js       # tokens design system (couleurs, fonts, rayons)
├── src/
│   ├── main.tsx             # entrée React (+ polices @fontsource)
│   ├── App.tsx              # providers + HashRouter + porte d'entrée auth
│   ├── index.css            # variables CSS des thèmes + classes composant
│   ├── components/          # Layout (sidebar glass), Modal, ConfirmDialog,
│   │                        # EmptyState, StatCard, Spinner, ErrorBanner,
│   │                        # ChartTooltip, Onboarding (joyride)
│   ├── pages/               # AuthPage, DashboardPage, CoursesPage,
│   │                        # SemestersPage, SettingsPage
│   └── lib/
│       ├── gpa.ts           # ⭐ échelle 4.33, calculs GPA (source de vérité)
│       ├── supabase.ts      # client Supabase
│       ├── auth.tsx         # session + profil (contexte)
│       ├── i18n.tsx         # FR/EN (contexte maison)
│       ├── theme.tsx        # sombre/clair (contexte maison)
│       ├── queries.ts       # CRUD semesters/courses + seed démo
│       ├── types.ts         # types Profile / Semester / Course
│       └── format.ts        # dates et crédits localisés
└── src-tauri/
    ├── Cargo.toml           # tauri = "2", tauri-build = "2", serde
    ├── build.rs             # tauri_build::build()
    ├── tauri.conf.json      # productName, identifiant, fenêtre, bundle NSIS
    ├── capabilities/default.json   # permissions core:default
    ├── icons/app-icon-source.svg   # source d'icône (SVG 1024) — pipeline ico/png
    └── src/                 # main.rs + lib.rs (Builder Tauri)
```

## Schéma Supabase (source de vérité : `schema.sql`)

> ⚠️ Le schéma officiel est livré dans `.cluster/noteo-005/sql/schema.sql`
> (racine de livraison du projet) et se compose de **4 tables** :
> `profiles`, `semesters`, `courses`, **`grades`** (note finale par cours :
> `letter_grade` + `percentage`, `course_id UNIQUE`). Les vues `gpa_by_semester`
> et `gpa_overall` (échelle 4.33, `security_invoker`) sont incluses, ainsi que
> 16 policies RLS (`auth.uid() = user_id`) et les triggers `updated_at`.
> Exécutez `schema.sql` puis `demo-seed.sql` dans le SQL Editor Supabase.

```sql
-- Résumé du modèle (extrait) — voir schema.sql pour la version complète :
create table public.profiles  (id uuid primary key references auth.users (id) on delete cascade, onboarded boolean not null default false, full_name text, created_at timestamptz not null default now());
create table public.semesters (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, name text not null check (name in ('Automne','Hiver','Été')), year int not null, is_active boolean not null default false, created_at timestamptz not null default now(), unique (user_id, name, year));
create table public.courses   (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, semester_id uuid not null references public.semesters (id) on delete cascade, name text not null, code text, credits numeric(3,1) check (credits > 0), created_at timestamptz not null default now(), unique (user_id, id));
create table public.grades    (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, course_id uuid not null unique references public.courses (id) on delete cascade, letter_grade text check (letter_grade in ('A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-','F')), percentage numeric(5,2) check (percentage between 0 and 100), created_at timestamptz not null default now(), foreign key (user_id, course_id) references public.courses (user_id, id) on delete cascade);

-- RLS : 4 tables × 4 policies (select/insert/update/delete) avec auth.uid() = user_id
```

## Échelle de notes (GPA 4.33)

| Lettre | Points | Pourcentage | Lettre | Points | Pourcentage |
| ------ | -----: | ----------- | ------ | -----: | ----------- |
| A+     | 4.33   | 90–100      | C+     | 2.33   | 67–69       |
| A      | 4.00   | 85–89       | C      | 2.00   | 63–66       |
| A-     | 3.67   | 80–84       | C-     | 1.67   | 60–62       |
| B+     | 3.33   | 77–79       | D+     | 1.33   | 57–59       |
| B      | 3.00   | 73–76       | D      | 1.00   | 53–56       |
| B-     | 2.67   | 70–72       | D-     | 0.67   | 50–52       |
|        |        |             | F      | 0.00   | 0–49        |

- **GPA** = Σ(points × crédits) / Σ(crédits), arrondi à 2 décimales (0 si aucun crédit).
- Seuls les cours avec une **lettre** comptent dans le GPA ; la moyenne % est pondérée
  par les crédits.
- Toute la logique vit dans `src/lib/gpa.ts` (`LETTER_GRADES`, `percentToLetter`,
  `letterToPoints`, `calculateGpa`, `calculateAveragePercent`).

## Données de démonstration

Sans aucun cours, le tableau de bord propose « Charger les données de démonstration » :
un seed **côté client** identique à `demo-seed.sql` (3 sessions — Automne 2024,
Hiver 2025, Automne 2025 active — et 6 cours fictifs) — marqué par un badge
« Données de démonstration » avec bouton de suppression.

## Mode démonstration locale (sans compte)

L'écran de connexion propose « Explorer en mode démonstration locale » :
- **Aucun compte ni serveur requis** : toutes les données (sessions, cours, notes)
sont stockées dans `localStorage`, sur cet appareil uniquement.
- **Fonctionnalités identiques** : CRUD complet, dashboard/GPA, onboarding 3 étapes,
thème et langue — la couche `src/lib/localmode.ts` réplique exactement les formes
de données Supabase (la façade `src/lib/queries.ts` bascule automatiquement).
- Un badge « Démo locale » s'affiche dans la barre latérale ; « Se déconnecter »
(dans Réglages) quitte le mode local et revient à l'écran de connexion.
- Tests : `node scripts/test-localmode.mjs` (23 assertions : CRUD, jointures
courses↔grades, seed, invariant session active, cascades).

## Personnalisation

- **Textes** : `src/lib/i18n.tsx` (dictionnaire `fr` / `en` ; ajoutez une clé dans les
  deux langues, appelez-la via `t('clé.chemin')`). La langue se détecte via
  `navigator.language` et se mémorise dans `localStorage` (`noteo.lang`).
- **Couleurs** : variables CSS dans `src/index.css` (`:root` = clair, `.dark` = sombre) +
  `tailwind.config.js` (classes utilitaires). Accent unique : `--accent: 228 169 74` (#E4A94A).
- **Polices** : `@fontsource` (Space Grotesk titres, Inter texte) importées dans `src/main.tsx`.
- **Fenêtre / bundle** : `src-tauri/tauri.conf.json`.
- **Tutoriel d'onboarding** : `src/components/Onboarding.tsx` (3 étapes, joyride ;
  `profiles.onboarded` bascule à `true` en fin de tour ; rejouable depuis Réglages).

## Limitations / notes

- L'application suppose que le schéma ci-dessus et les policies RLS sont appliqués
  au projet Supabase `oovdeyfixjiggygxfmtf`.
- La confirmation d'email Supabase (si activée) bloque la session immédiate après
  inscription : un message invite alors à vérifier sa boîte mail.
- Router en `HashRouter` : obligatoire pour le chargement de `dist/index.html` via le
  protocole custom Tauri (`tauri://localhost`).
