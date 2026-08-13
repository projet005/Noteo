/**
 * Calcul du GPA — échelle 4.33 exacte.
 * Module central de Noteo : aucune autre source de vérité pour les notes.
 */

export type LetterGrade =
  | 'A+'
  | 'A'
  | 'A-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'C+'
  | 'C'
  | 'C-'
  | 'D+'
  | 'D'
  | 'D-'
  | 'F';

/** Échelle 4.33 : points par lettre. */
export const LETTER_GRADES: Record<LetterGrade, number> = {
  'A+': 4.33,
  A: 4.0,
  'A-': 3.67,
  'B+': 3.33,
  B: 3.0,
  'B-': 2.67,
  'C+': 2.33,
  C: 2.0,
  'C-': 1.67,
  'D+': 1.33,
  D: 1.0,
  'D-': 0.67,
  F: 0.0,
};

/** Ordre d'affichage (du meilleur au moins bon). */
export const LETTER_GRADE_ORDER: LetterGrade[] = [
  'A+',
  'A',
  'A-',
  'B+',
  'B',
  'B-',
  'C+',
  'C',
  'C-',
  'D+',
  'D',
  'D-',
  'F',
];

/** Plages de pourcentage associées à chaque lettre (bornes incluses). */
const LETTER_RANGES: Record<LetterGrade, [number, number]> = {
  'A+': [90, 100],
  A: [85, 89],
  'A-': [80, 84],
  'B+': [77, 79],
  B: [73, 76],
  'B-': [70, 72],
  'C+': [67, 69],
  C: [63, 66],
  'C-': [60, 62],
  'D+': [57, 59],
  D: [53, 56],
  'D-': [50, 52],
  F: [0, 49],
};

/** Convertit un pourcentage (0-100) en lettre. */
export function percentToLetter(percent: number): LetterGrade {
  if (Number.isNaN(percent) || percent < 0) return 'F';
  if (percent >= 90) return 'A+';
  if (percent >= 85) return 'A';
  if (percent >= 80) return 'A-';
  if (percent >= 77) return 'B+';
  if (percent >= 73) return 'B';
  if (percent >= 70) return 'B-';
  if (percent >= 67) return 'C+';
  if (percent >= 63) return 'C';
  if (percent >= 60) return 'C-';
  if (percent >= 57) return 'D+';
  if (percent >= 53) return 'D';
  if (percent >= 50) return 'D-';
  return 'F';
}

/** Convertit une lettre en points (échelle 4.33). */
export function letterToPoints(letter: LetterGrade): number {
  return LETTER_GRADES[letter];
}

/** Valeur de pourcentage représentative (milieu de plage) pour une lettre. */
export function letterToPercent(letter: LetterGrade): number {
  const [lo, hi] = LETTER_RANGES[letter];
  return Math.round((lo + hi) / 2);
}

export interface GradeInput {
  /** Points de la note (lettre convertie via letterToPoints). */
  points: number;
  /** Crédits du cours. */
  credits: number;
}

/**
 * GPA pondéré par les crédits : Σ(points × crédits) / Σ(crédits).
 * Arrondi à 2 décimales. Retourne 0 si aucun crédit (division par zéro).
 */
export function calculateGpa(grades: GradeInput[]): number {
  const totalCredits = grades.reduce((sum, g) => sum + g.credits, 0);
  if (totalCredits === 0) return 0;
  const weighted = grades.reduce((sum, g) => sum + g.points * g.credits, 0);
  return Math.round((weighted / totalCredits) * 100) / 100;
}

/** Moyenne des pourcentages, pondérée par les crédits, 1 décimale. */
export function calculateAveragePercent(
  grades: { percent: number; credits: number }[],
): number | null {
  const totalCredits = grades.reduce((sum, g) => sum + g.credits, 0);
  if (totalCredits === 0) return null;
  const weighted = grades.reduce((sum, g) => sum + g.percent * g.credits, 0);
  return Math.round((weighted / totalCredits) * 10) / 10;
}
