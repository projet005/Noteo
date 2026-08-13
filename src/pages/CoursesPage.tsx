import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookOpen, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import type { Course, LetterGrade, Semester } from '../lib/types';
import {
  LETTER_GRADE_ORDER,
  LETTER_GRADES,
  letterToPercent,
  percentToLetter,
} from '../lib/gpa';
import {
  createCourse,
  deleteCourse,
  fetchCourses,
  fetchSemesters,
  updateCourse,
} from '../lib/queries';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import Spinner from '../components/Spinner';

/* ------------------------------------------------------------------ */
/* Formulaire cours (création / édition)                               */
/* ------------------------------------------------------------------ */

interface CourseFormProps {
  semesters: Semester[];
  initial: Course | null;
  defaultSemesterId: string;
  busy: boolean;
  onSubmit: (input: {
    semester_id: string;
    name: string;
    code: string | null;
    credits: number;
    letter: LetterGrade | null;
    percent: number | null;
  }) => void;
  onCancel: () => void;
}

function CourseForm({ semesters, initial, defaultSemesterId, busy, onSubmit, onCancel }: CourseFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState(initial?.name ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [credits, setCredits] = useState(initial ? String(initial.credits) : '3');
  const [semesterId, setSemesterId] = useState(initial?.semester_id ?? defaultSemesterId);
  const [letter, setLetter] = useState<LetterGrade | ''>(initial?.letter ?? '');
  const [percent, setPercent] = useState(initial?.percent === null || initial?.percent === undefined ? '' : String(initial.percent));
  const [formError, setFormError] = useState<string | null>(null);

  const handlePercentChange = (value: string) => {
    setPercent(value);
    const parsed = Number(value);
    if (value !== '' && !Number.isNaN(parsed)) {
      setLetter(percentToLetter(Math.min(100, Math.max(0, parsed))));
    }
  };

  const handleLetterChange = (value: LetterGrade | '') => {
    setLetter(value);
    if (value !== '') setPercent(String(letterToPercent(value)));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError(t('courses.invalidName'));
      return;
    }
    if (!semesterId) {
      setFormError(t('courses.invalidSemester'));
      return;
    }
    const creditsNum = Number(credits);
    if (Number.isNaN(creditsNum) || creditsNum < 0.5 || creditsNum > 30) {
      setFormError(t('courses.invalidCredits'));
      return;
    }
    let percentNum: number | null = null;
    if (percent !== '') {
      const parsed = Number(percent);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
        setFormError(t('courses.invalidPercent'));
        return;
      }
      percentNum = parsed;
    }
    const letterGrade: LetterGrade | null =
      letter !== '' && letter in LETTER_GRADES ? letter : null;

    onSubmit({
      semester_id: semesterId,
      name: trimmedName,
      code: code.trim() === '' ? null : code.trim(),
      credits: creditsNum,
      letter: letterGrade,
      percent: percentNum,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="course-name">{t('courses.name')}</label>
        <input
          id="course-name"
          className="input"
          placeholder={t('courses.namePlaceholder')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="course-code">{t('courses.code')}</label>
          <input
            id="course-code"
            className="input"
            placeholder={t('courses.codePlaceholder')}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="course-credits">{t('courses.credits')}</label>
          <input
            id="course-credits"
            className="input"
            type="number"
            min={0.5}
            max={30}
            step={0.5}
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="course-semester">{t('courses.semester')}</label>
        <select
          id="course-semester"
          className="input"
          value={semesterId}
          onChange={(e) => setSemesterId(e.target.value)}
        >
          <option value="" disabled>
            {t('courses.selectSemester')}
          </option>
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              {tSeasonShortLabel(s.name)} {s.year}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="course-letter">{t('courses.gradeLetter')}</label>
          <select
            id="course-letter"
            className="input"
            value={letter}
            onChange={(e) => handleLetterChange(e.target.value as LetterGrade | '')}
          >
            <option value="">{t('courses.noGrade')}</option>
            {LETTER_GRADE_ORDER.map((g) => (
              <option key={g} value={g}>
                {g} · {LETTER_GRADES[g].toFixed(2)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="course-percent">{t('courses.percent')}</label>
          <input
            id="course-percent"
            className="input"
            type="number"
            min={0}
            max={100}
            step={0.5}
            value={percent}
            onChange={(e) => handlePercentChange(e.target.value)}
          />
        </div>
      </div>
      <p className="text-xs text-mut">{t('courses.percentHint')}</p>

      {formError && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          {t('common.cancel')}
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy && <Loader2 size={16} className="animate-spin" />}
          {t('common.save')}
        </button>
      </div>
    </form>
  );

  function tSeasonShortLabel(season: string): string {
    // Petit helper local pour rester simple dans le select.
    const short: Record<string, string> = {
      Automne: t('seasons.autumn').slice(0, 3),
      Hiver: t('seasons.winter').slice(0, 3),
      'Été': t('seasons.summer').slice(0, 3),
    };
    return short[season] ?? season;
  }
}

/* ------------------------------------------------------------------ */
/* Page Cours                                                           */
/* ------------------------------------------------------------------ */

export default function CoursesPage() {
  const { user } = useAuth();
  const { t, tSeason } = useI18n();

  const [semesters, setSemesters] = useState<Semester[] | null>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    setSemesters(null);
    setCourses(null);
    try {
      const [s, c] = await Promise.all([fetchSemesters(userId), fetchCourses(userId)]);
      setSemesters(s);
      setCourses(c);
    } catch (err) {
      console.error('Courses load error', err);
      setError(t('errors.load'));
    }
  }, [userId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const defaultSemesterId = useMemo(() => {
    const active = semesters?.find((s) => s.is_active);
    return active?.id ?? semesters?.[0]?.id ?? '';
  }, [semesters]);

  const visibleCourses = useMemo(() => {
    const list = courses ?? [];
    if (filter === 'all') return list;
    return list.filter((c) => c.semester_id === filter);
  }, [courses, filter]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setFormOpen(true);
  };

  const handleSubmit = async (input: {
    semester_id: string;
    name: string;
    code: string | null;
    credits: number;
    letter: LetterGrade | null;
    percent: number | null;
  }) => {
    if (!userId) return;
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await updateCourse(userId, editing.id, input);
      } else {
        await createCourse(userId, input);
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      console.error('Course save error', err);
      setError(t('errors.save'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteCourse(toDelete.id);
      setToDelete(null);
      await load();
    } catch (err) {
      console.error('Course delete error', err);
      setError(t('errors.delete'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">{t('courses.title')}</h1>
          <p className="mt-1 text-sm text-mut">{t('courses.subtitle')}</p>
        </div>
        <button id="ob-add-course" type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} />
          {t('courses.add')}
        </button>
      </header>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {semesters === null || courses === null ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <>
          {/* Filtre par session */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`chip transition-colors ${filter === 'all' ? 'border-accent/40 bg-accent/10 text-accent' : 'hover:text-fg'}`}
            >
              {t('courses.filterAll')}
            </button>
            {semesters.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFilter(s.id)}
                className={`chip transition-colors ${filter === s.id ? 'border-accent/40 bg-accent/10 text-accent' : 'hover:text-fg'}`}
              >
                {tSeason(s.name)} {s.year}
              </button>
            ))}
          </div>

          {/* Liste */}
          {visibleCourses.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={22} />}
              title={t('courses.emptyTitle')}
              body={t('courses.emptyBody')}
              action={
                <button type="button" className="btn btn-primary" onClick={openAdd}>
                  <Plus size={16} />
                  {t('courses.add')}
                </button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {visibleCourses.map((course) => (
                <li key={course.id} className="card flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-fg">{course.name}</p>
                    <p className="mt-0.5 text-xs text-mut">
                      {course.code ? `${course.code} · ` : ''}
                      {course.semester ? `${tSeason(course.semester.name)} ${course.semester.year}` : ''}
                      {` · ${String(course.credits).replace('.', ',')} cr`}
                    </p>
                  </div>
                  {course.letter ? (
                    <span className="chip">
                      <span className="font-semibold tabular-nums text-fg">{course.letter}</span>
                      <span className="tabular-nums text-mut">
                        {course.percent === null ? '—' : `${course.percent}%`}
                      </span>
                    </span>
                  ) : (
                    <span className="chip text-mut">{t('courses.noGrade')}</span>
                  )}
                  <div className="flex gap-1">
                    <button type="button" className="btn-icon" onClick={() => openEdit(course)} aria-label={t('common.edit')}>
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon hover:text-danger"
                      onClick={() => setToDelete(course)}
                      aria-label={t('common.delete')}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Modal création / édition */}
      {formOpen && (
        <Modal
          title={editing ? t('courses.editTitle') : t('courses.addTitle')}
          onClose={() => setFormOpen(false)}
        >
          <CourseForm
            semesters={semesters ?? []}
            initial={editing}
            defaultSemesterId={defaultSemesterId}
            busy={saving}
            onSubmit={(input) => void handleSubmit(input)}
            onCancel={() => setFormOpen(false)}
          />
        </Modal>
      )}

      {/* Confirmation de suppression */}
      <ConfirmDialog
        open={toDelete !== null}
        title={t('courses.deleteTitle')}
        body={t('courses.deleteBody', { name: toDelete?.name ?? '' })}
        confirmLabel={t('common.delete')}
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
