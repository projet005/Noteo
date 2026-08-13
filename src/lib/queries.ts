import { supabase } from './supabase';
import type { Course, CourseRow, LetterGrade, SeasonName, Semester } from './types';
import {
  isLocalMode,
  localClearDemoData,
  localCreateCourse,
  localCreateSemester,
  localDeleteCourse,
  localDeleteSemester,
  localFetchCourses,
  localFetchSemesters,
  localIsDemoLoaded,
  localSeedDemoData,
  localSetActiveSemester,
  localUpdateCourse,
  localUpdateSemester,
} from './localmode';

/**
 * Facade données de Noteo.
 *
 * Mode normal : Supabase (schéma 4 tables — profiles/semesters/courses/grades).
 * Mode démonstration locale : stockage localStorage (aucun compte requis) —
 * les formes de données sont identiques, les pages n'ont pas à changer.
 */

/* ------------------------------------------------------------------ */
/* Lectures                                                             */
/* ------------------------------------------------------------------ */

/**
 * Sélecteur aligné sur `schema.sql` : la note finale vit dans la table
 * `grades` (letter_grade / percentage), jointe ici via course_id (1:1).
 */
const COURSE_SELECT = `
  id, user_id, semester_id, name, code, credits, created_at,
  semester:semesters(name, year),
  grade:grades(letter_grade, percentage)
`;

function mapCourseRow(row: CourseRow): Course {
  const grade = row.grade?.[0];
  return {
    id: row.id,
    user_id: row.user_id,
    semester_id: row.semester_id,
    name: row.name,
    code: row.code,
    credits: row.credits,
    letter: (grade?.letter_grade ?? null) as LetterGrade | null,
    percent: grade?.percentage ?? null,
    created_at: row.created_at,
    semester: row.semester?.[0] ?? null,
  };
}

export async function fetchSemesters(userId: string): Promise<Semester[]> {
  if (isLocalMode()) return localFetchSemesters(userId);
  const { data, error } = await supabase
    .from('semesters')
    .select('*')
    .eq('user_id', userId)
    .order('year', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Semester[];
}

export async function fetchCourses(userId: string): Promise<Course[]> {
  if (isLocalMode()) return localFetchCourses(userId);
  const { data, error } = await supabase
    .from('courses')
    .select(COURSE_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapCourseRow);
}

/* ------------------------------------------------------------------ */
/* Semesters (sessions)                                                 */
/* ------------------------------------------------------------------ */

export interface SemesterInput {
  name: SeasonName;
  year: number;
  is_active: boolean;
}

export async function createSemester(userId: string, input: SemesterInput): Promise<string | null> {
  if (isLocalMode()) return localCreateSemester(userId, input);
  const { data, error } = await supabase
    .from('semesters')
    .insert({ user_id: userId, ...input })
    .select('id')
    .single();
  if (error) throw error;
  return data?.id ?? null;
}

export async function updateSemester(id: string, input: SemesterInput): Promise<void> {
  if (isLocalMode()) return localUpdateSemester(id, input);
  const { error } = await supabase.from('semesters').update(input).eq('id', id);
  if (error) throw error;
}

export async function deleteSemester(id: string): Promise<void> {
  if (isLocalMode()) return localDeleteSemester(id);
  const { error } = await supabase.from('semesters').delete().eq('id', id);
  if (error) throw error;
}

/** Une seule session active à la fois (tout désactiver, puis activer). */
export async function setActiveSemester(userId: string, id: string): Promise<void> {
  if (isLocalMode()) return localSetActiveSemester(userId, id);
  const { error: clearError } = await supabase
    .from('semesters')
    .update({ is_active: false })
    .eq('user_id', userId);
  if (clearError) throw clearError;
  const { error: setError } = await supabase
    .from('semesters')
    .update({ is_active: true })
    .eq('id', id)
    .eq('user_id', userId);
  if (setError) throw setError;
}

/* ------------------------------------------------------------------ */
/* Cours + note finale (table `grades`, schéma 4 tables)                */
/* ------------------------------------------------------------------ */

export interface CourseInput {
  semester_id: string;
  name: string;
  code: string | null;
  credits: number;
  letter: LetterGrade | null;
  percent: number | null;
}

/**
 * Écrit (ou supprime) la note finale d'un cours dans `grades`.
 * Un cours sans lettre ni pourcentage = pas de ligne `grades`.
 */
async function upsertGrade(
  userId: string,
  courseId: string,
  letter: LetterGrade | null,
  percent: number | null,
): Promise<void> {
  if (letter && percent !== null) {
    const { error } = await supabase.from('grades').upsert(
      {
        user_id: userId,
        course_id: courseId,
        letter_grade: letter,
        percentage: percent,
      },
      { onConflict: 'course_id' },
    );
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('grades')
      .delete()
      .eq('course_id', courseId)
      .eq('user_id', userId);
    if (error) throw error;
  }
}

export async function createCourse(userId: string, input: CourseInput): Promise<void> {
  if (isLocalMode()) return localCreateCourse(userId, input);
  const { data, error } = await supabase
    .from('courses')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      name: input.name,
      code: input.code,
      credits: input.credits,
    })
    .select('id')
    .single();
  if (error) throw error;
  if (!data?.id) return;
  await upsertGrade(userId, data.id, input.letter, input.percent);
}

export async function updateCourse(
  userId: string,
  id: string,
  input: CourseInput,
): Promise<void> {
  if (isLocalMode()) return localUpdateCourse(userId, id, input);
  const { error } = await supabase
    .from('courses')
    .update({
      semester_id: input.semester_id,
      name: input.name,
      code: input.code,
      credits: input.credits,
    })
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
  await upsertGrade(userId, id, input.letter, input.percent);
}

export async function deleteCourse(id: string): Promise<void> {
  if (isLocalMode()) return localDeleteCourse(id);
  // La note associée est supprimée par la cascade FK (grades.course_id).
  const { error } = await supabase.from('courses').delete().eq('id', id);
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Données de démonstration (client-side seed)                          */
/* -- Alignées sur demo-seed.sql : 3 sessions, 6 cours (échelle 4.33) - */
/* ------------------------------------------------------------------ */

export async function seedDemoData(userId: string): Promise<{ semesters: number; courses: number }> {
  if (isLocalMode()) return localSeedDemoData(userId);
  return supabaseSeedDemoData(userId);
}

async function supabaseSeedDemoData(userId: string): Promise<{ semesters: number; courses: number }> {
  // Groupe les cours par session pour créer les lignes semesters.
  const bySemester = new Map<string, DemoCourse[]>();
  for (const course of DEMO_COURSES) {
    const key = `${course.semester.name}|${course.semester.year}`;
    const list = bySemester.get(key) ?? [];
    list.push(course);
    bySemester.set(key, list);
  }

  const semesterIds = new Map<string, string>();
  const semesterRows: Record<string, unknown>[] = [];
  for (const [key, list] of bySemester) {
    const id = crypto.randomUUID();
    semesterIds.set(key, id);
    semesterRows.push({
      id,
      user_id: userId,
      name: list[0].semester.name,
      year: list[0].semester.year,
      is_active: list[0].semester.is_active,
    });
  }

  const courseRows: Record<string, unknown>[] = [];
  const gradeRows: Record<string, unknown>[] = [];
  for (const c of DEMO_COURSES) {
    const key = `${c.semester.name}|${c.semester.year}`;
    const courseId = crypto.randomUUID();
    courseRows.push({
      id: courseId,
      user_id: userId,
      semester_id: semesterIds.get(key),
      name: c.name,
      code: c.code,
      credits: c.credits,
    });
    gradeRows.push({
      user_id: userId,
      course_id: courseId,
      letter_grade: c.letter,
      percentage: c.percent,
    });
  }

  const sRes = await supabase.from('semesters').insert(semesterRows);
  if (sRes.error) throw sRes.error;
  const cRes = await supabase.from('courses').insert(courseRows);
  if (cRes.error) throw cRes.error;
  const gRes = await supabase.from('grades').insert(gradeRows);
  if (gRes.error) throw gRes.error;

  localStorage.setItem('noteo.demoLoaded', '1');
  return { semesters: semesterRows.length, courses: courseRows.length };
}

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

export async function clearDemoData(userId: string): Promise<void> {
  if (isLocalMode()) return localClearDemoData(userId);
  // Ordre explicite (les cascades FK couvrent aussi, mais soyons sûrs).
  const gRes = await supabase.from('grades').delete().eq('user_id', userId);
  if (gRes.error) throw gRes.error;
  const cRes = await supabase.from('courses').delete().eq('user_id', userId);
  if (cRes.error) throw cRes.error;
  const sRes = await supabase.from('semesters').delete().eq('user_id', userId);
  if (sRes.error) throw sRes.error;
  localStorage.removeItem('noteo.demoLoaded');
}

export function isDemoLoaded(): boolean {
  if (isLocalMode()) return localIsDemoLoaded();
  return localStorage.getItem('noteo.demoLoaded') === '1';
}
