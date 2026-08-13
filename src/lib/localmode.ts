/**
 * Mode démonstration locale — Noteo.
 *
 * Permet d'utiliser l'application COMPLÈTEMENT (auth contournée, CRUD,
 * dashboard, GPA) sans compte Supabase ni schéma appliqué : toutes les
 * données sont stockées dans localStorage, sur cet appareil uniquement.
 *
 * Les formes de données sont identiques à celles des tables Supabase
 * (profiles/semesters/courses/grades) pour que les pages fonctionnent
 * sans modification. Le seed de démonstration est aligné sur demo-seed.sql
 * (3 sessions, 6 cours, échelle 4.33).
 */
import type { Course, LetterGrade, SeasonName, Semester } from './types';

const MODE_KEY = 'noteo.localMode';
const DEMO_FLAG = 'noteo.demoLoaded';
const ONBOARDED_KEY = 'noteo.local.onboarded';

export const LOCAL_USER_ID = 'local-user';
export const LOCAL_USER_EMAIL = 'demo@noteo.local';

const SEM_KEY = 'noteo.local.semesters';
const COURSE_KEY = 'noteo.local.courses';
const GRADE_KEY = 'noteo.local.grades';

/* ------------------------------------------------------------------ */
/* Persistance générique                                                */
/* ------------------------------------------------------------------ */

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

interface StoredSemester {
  id: string;
  user_id: string;
  name: SeasonName;
  year: number;
  is_active: boolean;
  created_at: string;
}

interface StoredCourse {
  id: string;
  user_id: string;
  semester_id: string;
  name: string;
  code: string | null;
  credits: number;
  created_at: string;
}

interface StoredGrade {
  id: string;
  user_id: string;
  course_id: string;
  letter_grade: LetterGrade;
  percentage: number;
  created_at: string;
}

const empty = <T,>(): T[] => [] as T[];

/* ------------------------------------------------------------------ */
/* Mode                                                                 */
/* ------------------------------------------------------------------ */

export function isLocalMode(): boolean {
  return localStorage.getItem(MODE_KEY) === '1';
}

export function enterLocalMode(): void {
  localStorage.setItem(MODE_KEY, '1');
}

export function exitLocalMode(): void {
  localStorage.removeItem(MODE_KEY);
}

export function isLocalOnboarded(): boolean {
  return localStorage.getItem(ONBOARDED_KEY) === '1';
}

export function setLocalOnboarded(): void {
  localStorage.setItem(ONBOARDED_KEY, '1');
}

/* ------------------------------------------------------------------ */
/* Semesters                                                            */
/* ------------------------------------------------------------------ */

export interface LocalSemesterInput {
  name: SeasonName;
  year: number;
  is_active: boolean;
}

function allSemesters(): StoredSemester[] {
  return read<StoredSemester[]>(SEM_KEY, empty());
}

function saveSemesters(list: StoredSemester[]): void {
  write(SEM_KEY, list);
}

export async function localFetchSemesters(userId: string): Promise<Semester[]> {
  return allSemesters()
    .filter((s) => s.user_id === userId)
    .sort((a, b) => b.year - a.year || (a.created_at < b.created_at ? 1 : -1))
    .map((s) => ({ ...s }));
}

export async function localCreateSemester(
  userId: string,
  input: LocalSemesterInput,
): Promise<string | null> {
  const list = allSemesters();
  const id = crypto.randomUUID();
  list.push({ id, user_id: userId, ...input, created_at: new Date().toISOString() });
  saveSemesters(list);
  return id;
}

export async function localUpdateSemester(id: string, input: LocalSemesterInput): Promise<void> {
  saveSemesters(allSemesters().map((s) => (s.id === id ? { ...s, ...input } : s)));
}

export async function localDeleteSemester(id: string): Promise<void> {
  const courseIds = new Set(
    read<StoredCourse[]>(COURSE_KEY, empty())
      .filter((c) => c.semester_id === id)
      .map((c) => c.id),
  );
  write(
    COURSE_KEY,
    read<StoredCourse[]>(COURSE_KEY, empty()).filter((c) => c.semester_id !== id),
  );
  write(
    GRADE_KEY,
    read<StoredGrade[]>(GRADE_KEY, empty()).filter((g) => !courseIds.has(g.course_id)),
  );
  saveSemesters(allSemesters().filter((s) => s.id !== id));
}

export async function localSetActiveSemester(userId: string, id: string): Promise<void> {
  saveSemesters(
    allSemesters().map((s) =>
      s.user_id === userId ? { ...s, is_active: s.id === id } : s,
    ),
  );
}

/* ------------------------------------------------------------------ */
/* Cours + notes                                                        */
/* ------------------------------------------------------------------ */

export interface LocalCourseInput {
  semester_id: string;
  name: string;
  code: string | null;
  credits: number;
  letter: LetterGrade | null;
  percent: number | null;
}

function allCourses(): StoredCourse[] {
  return read<StoredCourse[]>(COURSE_KEY, empty());
}

function allGrades(): StoredGrade[] {
  return read<StoredGrade[]>(GRADE_KEY, empty());
}

export async function localFetchCourses(userId: string): Promise<Course[]> {
  const semesters = allSemesters();
  const grades = allGrades();
  return allCourses()
    .filter((c) => c.user_id === userId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((c) => {
      const grade = grades.find((g) => g.course_id === c.id);
      const sem = semesters.find((s) => s.id === c.semester_id);
      return {
        id: c.id,
        user_id: c.user_id,
        semester_id: c.semester_id,
        name: c.name,
        code: c.code,
        credits: c.credits,
        letter: (grade?.letter_grade ?? null) as LetterGrade | null,
        percent: grade?.percentage ?? null,
        created_at: c.created_at,
        semester: sem ? { name: sem.name, year: sem.year } : null,
      };
    });
}

async function setGrade(
  userId: string,
  courseId: string,
  letter: LetterGrade | null,
  percent: number | null,
): Promise<void> {
  let grades = allGrades().filter((g) => g.course_id !== courseId);
  if (letter && percent !== null) {
    grades.push({
      id: crypto.randomUUID(),
      user_id: userId,
      course_id: courseId,
      letter_grade: letter,
      percentage: percent,
      created_at: new Date().toISOString(),
    });
  }
  write(GRADE_KEY, grades);
}

export async function localCreateCourse(userId: string, input: LocalCourseInput): Promise<void> {
  const id = crypto.randomUUID();
  const courses = allCourses();
  courses.push({
    id,
    user_id: userId,
    semester_id: input.semester_id,
    name: input.name,
    code: input.code,
    credits: input.credits,
    created_at: new Date().toISOString(),
  });
  write(COURSE_KEY, courses);
  await setGrade(userId, id, input.letter, input.percent);
}

export async function localUpdateCourse(
  userId: string,
  id: string,
  input: LocalCourseInput,
): Promise<void> {
  write(
    COURSE_KEY,
    allCourses().map((c) =>
      c.id === id
        ? {
            ...c,
            semester_id: input.semester_id,
            name: input.name,
            code: input.code,
            credits: input.credits,
          }
        : c,
    ),
  );
  await setGrade(userId, id, input.letter, input.percent);
}

export async function localDeleteCourse(id: string): Promise<void> {
  write(COURSE_KEY, allCourses().filter((c) => c.id !== id));
  write(GRADE_KEY, allGrades().filter((g) => g.course_id !== id));
}

/* ------------------------------------------------------------------ */
/* Données de démonstration (alignées sur demo-seed.sql)                */
/* ------------------------------------------------------------------ */

interface DemoCourse {
  semester: { name: SeasonName; year: number; is_active: boolean };
  name: string;
  code: string;
  credits: number;
  letter: LetterGrade;
  percent: number;
}

const DEMO_COURSES: DemoCourse[] = [
  { semester: { name: 'Automne', year: 2024, is_active: false }, name: 'Calcul I', code: 'MATH-101', credits: 4, letter: 'A-', percent: 82 },
  { semester: { name: 'Automne', year: 2024, is_active: false }, name: 'Intro à la programmation', code: 'INFO-101', credits: 3, letter: 'A+', percent: 94 },
  { semester: { name: 'Hiver', year: 2025, is_active: false }, name: 'Algèbre linéaire', code: 'MATH-201', credits: 3, letter: 'B', percent: 74 },
  { semester: { name: 'Hiver', year: 2025, is_active: false }, name: 'Bases de données', code: 'INFO-201', credits: 3, letter: 'A', percent: 86 },
  { semester: { name: 'Hiver', year: 2025, is_active: false }, name: 'Anglais académique', code: 'ENGL-101', credits: 3, letter: 'B+', percent: 78 },
  { semester: { name: 'Automne', year: 2025, is_active: true }, name: 'Probabilités', code: 'MATH-301', credits: 3, letter: 'A-', percent: 83 },
];

export async function localSeedDemoData(
  userId: string,
): Promise<{ semesters: number; courses: number }> {
  const semesterIds = new Map<string, string>();
  const semesters: StoredSemester[] = [];
  const seen = new Set<string>();
  const now = new Date().toISOString();

  for (const c of DEMO_COURSES) {
    const key = `${c.semester.name}|${c.semester.year}`;
    if (!seen.has(key)) {
      seen.add(key);
      const id = crypto.randomUUID();
      semesterIds.set(key, id);
      semesters.push({
        id,
        user_id: userId,
        name: c.semester.name,
        year: c.semester.year,
        is_active: c.semester.is_active,
        created_at: now,
      });
    }
  }

  const courses: StoredCourse[] = [];
  const grades: StoredGrade[] = [];
  for (const c of DEMO_COURSES) {
    const courseId = crypto.randomUUID();
    courses.push({
      id: courseId,
      user_id: userId,
      semester_id: semesterIds.get(`${c.semester.name}|${c.semester.year}`) as string,
      name: c.name,
      code: c.code,
      credits: c.credits,
      created_at: now,
    });
    grades.push({
      id: crypto.randomUUID(),
      user_id: userId,
      course_id: courseId,
      letter_grade: c.letter,
      percentage: c.percent,
      created_at: now,
    });
  }

  // Invariant : une seule session active par utilisateur — désactive les
  // sessions existantes avant d'insérer la démo (session active = Automne 2025).
  const existing = allSemesters().map((s) =>
    s.user_id === userId ? { ...s, is_active: false } : s,
  );
  saveSemesters([...existing, ...semesters]);
  write(COURSE_KEY, [...allCourses(), ...courses]);
  write(GRADE_KEY, [...allGrades(), ...grades]);
  localStorage.setItem(DEMO_FLAG, '1');
  return { semesters: semesters.length, courses: courses.length };
}

export async function localClearDemoData(userId: string): Promise<void> {
  write(GRADE_KEY, allGrades().filter((g) => g.user_id !== userId));
  write(COURSE_KEY, allCourses().filter((c) => c.user_id !== userId));
  saveSemesters(allSemesters().filter((s) => s.user_id !== userId));
  localStorage.removeItem(DEMO_FLAG);
}

export function localIsDemoLoaded(): boolean {
  return localStorage.getItem(DEMO_FLAG) === '1';
}
