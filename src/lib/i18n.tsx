import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { SeasonName } from './types';

export type Lang = 'fr' | 'en';

/* ------------------------------------------------------------------ */
/* Dictionnaire — édition FR (source de vérité pour la forme des clés) */
/* ------------------------------------------------------------------ */
const fr = {
  app: {
    name: 'Noteo',
    tagline: 'Suivi de notes pour étudiants',
  },
  nav: {
    dashboard: 'Tableau de bord',
    courses: 'Cours',
    semesters: 'Sessions',
    settings: 'Réglages',
    theme: 'Thème',
    language: 'Langue',
    localBadge: 'Démo locale',
  },
  common: {
    add: 'Ajouter',
    edit: 'Modifier',
    delete: 'Supprimer',
    cancel: 'Annuler',
    save: 'Enregistrer',
    confirm: 'Confirmer',
    close: 'Fermer',
    loading: 'Chargement…',
    retry: 'Réessayer',
    active: 'Active',
    optional: 'optionnel',
    yes: 'Oui',
    no: 'Non',
  },
  auth: {
    loginTitle: 'Bon retour parmi nous',
    loginSubtitle: 'Connectez-vous pour retrouver vos notes et vos statistiques.',
    signupTitle: 'Créer votre compte',
    signupSubtitle: 'Suivez vos sessions, vos cours et votre GPA en un seul endroit.',
    email: 'Adresse e-mail',
    emailPlaceholder: 'vous@exemple.fr',
    password: 'Mot de passe',
    passwordPlaceholder: '••••••••',
    signIn: 'Se connecter',
    signUp: 'Créer mon compte',
    noAccount: 'Pas encore de compte ?',
    hasAccount: 'Déjà un compte ?',
    createOne: 'S’inscrire',
    logIn: 'Se connecter',
    invalidEmail: 'Veuillez saisir une adresse e-mail valide.',
    passwordTooShort: 'Le mot de passe doit contenir au moins 6 caractères.',
    checkEmail:
      'Compte créé ! Vérifiez votre boîte mail pour confirmer votre adresse, puis connectez-vous.',
    unknownError: 'Connexion impossible. Vérifiez votre connexion internet et réessayez.',
    errInvalidCredentials: 'Identifiants incorrects. Vérifiez votre adresse e-mail et votre mot de passe.',
    errEmailTaken: 'Un compte existe déjà avec cette adresse e-mail.',
    errEmailNotConfirmed: 'Adresse e-mail non confirmée. Vérifiez votre boîte mail.',
    errNetwork: 'Problème de connexion. Vérifiez votre réseau puis réessayez.',
    errConfig: 'Configuration Supabase incomplète : ajoutez la clé anon complète dans le fichier .env (voir README.md).',
    localMode: 'Pas de compte ? Pas de problème.',
    localModeHint: 'Explorez Noteo avec des données fictives stockées sur cet appareil — aucun compte ni serveur requis.',
    localModeCta: 'Explorer en mode démonstration locale',
    signingIn: 'Connexion…',
    creating: 'Création du compte…',
  },
  dashboard: {
    title: 'Tableau de bord',
    subtitle: 'Votre progression en un coup d’œil.',
    statGpa: 'GPA global',
    statGpaHint: 'Toutes sessions confondues',
    statActive: 'GPA de la session active',
    statActiveHint: 'Session marquée active',
    statCredits: 'Crédits',
    statCreditsHint: 'Crédits notés',
    statAvg: 'Moyenne générale',
    statAvgHint: 'Pondérée par les crédits',
    noActive: 'Aucune session active',
    gpaEvolution: 'Évolution du GPA',
    gpaEvolutionHint: 'Par session, sur l’échelle 4.33',
    avgBySession: 'Moyenne % par session',
    noDataTitle: 'Aucune donnée pour le moment',
    noDataBody: 'Ajoutez un cours pour voir apparaître vos statistiques.',
    demoTitle: 'Découvrir Noteo avec des données de démonstration',
    demoBody:
      'Chargez un jeu de données fictif (3 sessions, 6 cours) pour explorer le tableau de bord, les graphiques et le calcul du GPA. Vous pourrez tout supprimer ensuite.',
    demoLoad: 'Charger les données de démonstration',
    demoLoading: 'Chargement…',
    demoBadge: 'Données de démonstration',
    demoRemove: 'Supprimer les données de démo',
    demoClearing: 'Suppression…',
    demoRemoved: 'Données de démonstration supprimées.',
  },
  courses: {
    title: 'Cours',
    subtitle: 'Gérez vos cours et vos notes finales.',
    add: 'Ajouter un cours',
    editTitle: 'Modifier le cours',
    addTitle: 'Nouveau cours',
    name: 'Nom du cours',
    namePlaceholder: 'ex. Algorithmique et structures',
    code: 'Code (optionnel)',
    codePlaceholder: 'ex. INFO-101',
    credits: 'Crédits',
    semester: 'Session',
    gradeLetter: 'Note (lettre)',
    percent: 'Note (%)',
    percentHint: 'Lettre et pourcentage restent synchronisés.',
    noGrade: 'Non noté',
    emptyTitle: 'Aucun cours pour le moment',
    emptyBody: 'Ajoutez votre premier cours pour commencer à suivre votre GPA.',
    deleteTitle: 'Supprimer ce cours ?',
    deleteBody: 'Le cours « {name} » sera retiré de vos statistiques. Cette action est irréversible.',
    filterAll: 'Toutes les sessions',
    selectSemester: 'Choisir une session',
    invalidName: 'Le nom du cours est obligatoire.',
    invalidCredits: 'Les crédits doivent être compris entre 0,5 et 30.',
    invalidPercent: 'Le pourcentage doit être compris entre 0 et 100.',
    invalidSemester: 'Veuillez choisir une session.',
  },
  semesters: {
    title: 'Sessions',
    subtitle: 'Automne, Hiver, Été — structurez votre parcours universitaire.',
    add: 'Nouvelle session',
    editTitle: 'Modifier la session',
    addTitle: 'Créer une session',
    name: 'Période',
    year: 'Année',
    active: 'Session active',
    setActive: 'Définir comme active',
    courseCount: '{n} cours',
    courseCountZero: 'Aucun cours',
    deleteTitle: 'Supprimer cette session ?',
    deleteBody:
      'Tous les cours de cette session seront supprimés avec elle. Cette action est irréversible.',
    emptyTitle: 'Aucune session',
    emptyBody:
      'Créez votre première session (Automne, Hiver ou Été) pour organiser vos cours.',
    activeHint:
      'La session active alimente la carte « GPA de la session active » du tableau de bord.',
    invalidYear: 'L’année doit être comprise entre 2000 et 2100.',
  },
  settings: {
    title: 'Réglages',
    subtitle: 'Compte, préférences et données.',
    profile: 'Profil',
    email: 'Adresse e-mail',
    memberSince: 'Membre depuis',
    preferences: 'Préférences',
    appearance: 'Apparence',
    dark: 'Sombre',
    light: 'Clair',
    language: 'Langue',
    french: 'Français',
    english: 'English',
    data: 'Données',
    replayTour: 'Rejouer le tutoriel',
    replayTourHint: 'Revoyez la visite guidée des trois étapes clés de Noteo.',
    account: 'Compte',
    signOut: 'Se déconnecter',
    about: 'À propos',
    version: 'Version',
    stack: 'Tauri 2 · React 18 · TypeScript · Supabase',
    madeWith: 'Noteo, suivi de notes pour étudiants — Projet 005.',
  },
  onboarding: {
    step1Title: '1 · Créez une session',
    step1Body:
      'Ajoutez une session (Automne, Hiver ou Été) avec son année pour structurer votre parcours.',
    step2Title: '2 · Ajoutez un cours',
    step2Body:
      'Renseignez le nom, les crédits et la note finale. La lettre et le pourcentage restent synchronisés.',
    step3Title: '3 · Consultez vos stats',
    step3Body:
      'Le tableau de bord calcule votre GPA (échelle 4.33) et votre moyenne par session.',
    skip: 'Passer',
    next: 'Suivant',
    back: 'Retour',
    last: 'Terminer',
  },
  errors: {
    load: 'Impossible de charger les données.',
    save: 'Impossible d’enregistrer. Réessayez.',
    delete: 'Impossible de supprimer. Réessayez.',
    seed: 'Impossible de charger les données de démonstration.',
    clear: 'Impossible de supprimer les données de démonstration.',
  },
  seasons: {
    autumn: 'Automne',
    winter: 'Hiver',
    summer: 'Été',
  },
};

const en: typeof fr = {
  app: {
    name: 'Noteo',
    tagline: 'Grade tracking for students',
  },
  nav: {
    dashboard: 'Dashboard',
    courses: 'Courses',
    semesters: 'Semesters',
    settings: 'Settings',
    theme: 'Theme',
    language: 'Language',
    localBadge: 'Local demo',
  },
  common: {
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    cancel: 'Cancel',
    save: 'Save',
    confirm: 'Confirm',
    close: 'Close',
    loading: 'Loading…',
    retry: 'Retry',
    active: 'Active',
    optional: 'optional',
    yes: 'Yes',
    no: 'No',
  },
  auth: {
    loginTitle: 'Welcome back',
    loginSubtitle: 'Sign in to find your grades and statistics.',
    signupTitle: 'Create your account',
    signupSubtitle: 'Track your semesters, courses and GPA in one place.',
    email: 'Email address',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passwordPlaceholder: '••••••••',
    signIn: 'Sign in',
    signUp: 'Create account',
    noAccount: 'No account yet?',
    hasAccount: 'Already have an account?',
    createOne: 'Sign up',
    logIn: 'Sign in',
    invalidEmail: 'Please enter a valid email address.',
    passwordTooShort: 'The password must be at least 6 characters long.',
    checkEmail:
      'Account created! Check your inbox to confirm your address, then sign in.',
    unknownError: 'Unable to connect. Check your internet connection and try again.',
    errInvalidCredentials: 'Invalid credentials. Check your email address and password.',
    errEmailTaken: 'An account already exists with this email address.',
    errEmailNotConfirmed: 'Email address not confirmed. Check your inbox.',
    errNetwork: 'Network issue. Check your connection and try again.',
    errConfig: 'Incomplete Supabase configuration: add the full anon key in the .env file (see README.md).',
    localMode: 'No account? No problem.',
    localModeHint: 'Explore Noteo with fictional data stored on this device — no account or server required.',
    localModeCta: 'Explore in local demo mode',
    signingIn: 'Signing in…',
    creating: 'Creating account…',
  },
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Your progress at a glance.',
    statGpa: 'Overall GPA',
    statGpaHint: 'All semesters combined',
    statActive: 'Active semester GPA',
    statActiveHint: 'Semester marked active',
    statCredits: 'Credits',
    statCreditsHint: 'Graded credits',
    statAvg: 'Average grade',
    statAvgHint: 'Weighted by credits',
    noActive: 'No active semester',
    gpaEvolution: 'GPA evolution',
    gpaEvolutionHint: 'Per semester, on the 4.33 scale',
    avgBySession: 'Average % per semester',
    noDataTitle: 'No data yet',
    noDataBody: 'Add a course to see your statistics.',
    demoTitle: 'Try Noteo with demo data',
    demoBody:
      'Load a fictional dataset (3 semesters, 6 courses) to explore the dashboard, charts and GPA calculation. You can remove it afterwards.',
    demoLoad: 'Load demo data',
    demoLoading: 'Loading…',
    demoBadge: 'Demo data',
    demoRemove: 'Remove demo data',
    demoClearing: 'Removing…',
    demoRemoved: 'Demo data removed.',
  },
  courses: {
    title: 'Courses',
    subtitle: 'Manage your courses and final grades.',
    add: 'Add a course',
    editTitle: 'Edit course',
    addTitle: 'New course',
    name: 'Course name',
    namePlaceholder: 'e.g. Algorithms & Data Structures',
    code: 'Code (optional)',
    codePlaceholder: 'e.g. CS-101',
    credits: 'Credits',
    semester: 'Semester',
    gradeLetter: 'Grade (letter)',
    percent: 'Grade (%)',
    percentHint: 'Letter and percentage stay in sync.',
    noGrade: 'Not graded',
    emptyTitle: 'No courses yet',
    emptyBody: 'Add your first course to start tracking your GPA.',
    deleteTitle: 'Delete this course?',
    deleteBody:
      'The course “{name}” will be removed from your statistics. This cannot be undone.',
    filterAll: 'All semesters',
    selectSemester: 'Choose a semester',
    invalidName: 'The course name is required.',
    invalidCredits: 'Credits must be between 0.5 and 30.',
    invalidPercent: 'The percentage must be between 0 and 100.',
    invalidSemester: 'Please choose a semester.',
  },
  semesters: {
    title: 'Semesters',
    subtitle: 'Fall, Winter, Summer — structure your academic path.',
    add: 'New semester',
    editTitle: 'Edit semester',
    addTitle: 'Create a semester',
    name: 'Period',
    year: 'Year',
    active: 'Active semester',
    setActive: 'Set as active',
    courseCount: '{n} courses',
    courseCountZero: 'No courses',
    deleteTitle: 'Delete this semester?',
    deleteBody:
      'All courses in this semester will be deleted along with it. This cannot be undone.',
    emptyTitle: 'No semesters',
    emptyBody: 'Create your first semester (Fall, Winter or Summer) to organize your courses.',
    activeHint:
      'The active semester feeds the “Active semester GPA” card on the dashboard.',
    invalidYear: 'The year must be between 2000 and 2100.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Account, preferences and data.',
    profile: 'Profile',
    email: 'Email address',
    memberSince: 'Member since',
    preferences: 'Preferences',
    appearance: 'Appearance',
    dark: 'Dark',
    light: 'Light',
    language: 'Language',
    french: 'Français',
    english: 'English',
    data: 'Data',
    replayTour: 'Replay the tutorial',
    replayTourHint: 'Go through the guided tour of Noteo’s three key steps again.',
    account: 'Account',
    signOut: 'Sign out',
    about: 'About',
    version: 'Version',
    stack: 'Tauri 2 · React 18 · TypeScript · Supabase',
    madeWith: 'Noteo, grade tracking for students — Project 005.',
  },
  onboarding: {
    step1Title: '1 · Create a semester',
    step1Body: 'Add a semester (Fall, Winter or Summer) with its year to structure your path.',
    step2Title: '2 · Add a course',
    step2Body:
      'Enter the name, credits and final grade. Letter and percentage stay in sync.',
    step3Title: '3 · Check your stats',
    step3Body: 'The dashboard computes your GPA (4.33 scale) and per-semester averages.',
    skip: 'Skip',
    next: 'Next',
    back: 'Back',
    last: 'Finish',
  },
  errors: {
    load: 'Unable to load data.',
    save: 'Unable to save. Please try again.',
    delete: 'Unable to delete. Please try again.',
    seed: 'Unable to load the demo data.',
    clear: 'Unable to remove the demo data.',
  },
  seasons: {
    autumn: 'Autumn',
    winter: 'Winter',
    summer: 'Summer',
  },
};

/* ------------------------------------------------------------------ */
/* Contexte                                                             */
/* ------------------------------------------------------------------ */

type Dict = typeof fr;

/** Clés de traduction typées : 'auth.loginTitle', 'dashboard.statGpa', … */
type NestedKeyOf<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${NestedKeyOf<T[K]>}`;
}[keyof T & string];

export type TranslationKey = NestedKeyOf<Dict>;

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Traduction par chemin de clé, avec interpolation `{var}`. */
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  /** Libellé complet d'une période (ex. Automne). */
  tSeason: (season: SeasonName) => string;
  /** Libellé court d'une période (ex. Aut). */
  tSeasonShort: (season: SeasonName) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

const SEASON_LABELS: Record<SeasonName, { fr: string; en: string }> = {
  Automne: { fr: 'Automne', en: 'Autumn' },
  Hiver: { fr: 'Hiver', en: 'Winter' },
  'Été': { fr: 'Été', en: 'Summer' },
};

const SEASON_SHORT: Record<SeasonName, { fr: string; en: string }> = {
  Automne: { fr: 'Aut', en: 'Aut' },
  Hiver: { fr: 'Hiv', en: 'Win' },
  'Été': { fr: 'Été', en: 'Sum' },
};

function detectLang(): Lang {
  const stored = localStorage.getItem('noteo.lang');
  if (stored === 'fr' || stored === 'en') return stored;
  return navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem('noteo.lang', next);
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      const dict: Dict = lang === 'fr' ? fr : en;
      const raw = key.split('.').reduce<unknown>((acc, part) => {
        if (acc && typeof acc === 'object' && part in acc) {
          return (acc as Record<string, unknown>)[part];
        }
        return undefined;
      }, dict);
      const str = typeof raw === 'string' ? raw : key;
      if (!vars) return str;
      return str.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in vars ? String(vars[name]) : match,
      );
    },
    [lang],
  );

  const tSeason = useCallback(
    (season: SeasonName) => SEASON_LABELS[season][lang],
    [lang],
  );
  const tSeasonShort = useCallback(
    (season: SeasonName) => SEASON_SHORT[season][lang],
    [lang],
  );

  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, t, tSeason, tSeasonShort }),
    [lang, setLang, t, tSeason, tSeasonShort],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n doit être utilisé dans <I18nProvider>.');
  return ctx;
}
