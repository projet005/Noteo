import type { LetterGrade } from './gpa';

/** Ré-export pour les consommateurs qui importent depuis types.ts. */
export type { LetterGrade };

/** Période canonique stockée en base (indépendante de la langue d'interface). */
export type SeasonName = 'Automne' | 'Hiver' | 'Été';

export interface Profile {
  id: string;
  onboarded: boolean;
  full_name: string | null;
  created_at: string | null;
}

export interface Semester {
  id: string;
  user_id: string;
  name: SeasonName;
  year: number;
  is_active: boolean;
  created_at: string | null;
}

export interface Course {
  id: string;
  user_id: string;
  semester_id: string;
  name: string;
  code: string | null;
  credits: number;
  /** Note finale (issue de la table `grades` — jointe par course_id). */
  letter: LetterGrade | null;
  percent: number | null;
  created_at: string | null;
  /** Jointure optionnelle avec la session parente. */
  semester?: { name: SeasonName; year: number } | null;
}

/** Ligne brute de la table `grades` (schéma : letter_grade / percentage). */
export interface GradeRow {
  letter_grade: LetterGrade | null;
  percentage: number | null;
}

/**
 * Ligne brute de la table `courses` + embeddings PostgREST.
 * PostgREST renvoie les relations (semester, grade) sous forme de TABLEAUX
 * même pour des relations 1:1 — d'où les types en `[]`.
 */
export interface CourseRow {
  id: string;
  user_id: string;
  semester_id: string;
  name: string;
  code: string | null;
  credits: number;
  created_at: string | null;
  semester?: { name: SeasonName; year: number }[] | null;
  grade?: GradeRow[] | null;
}
