import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarRange, Check, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import type { Course, SeasonName, Semester } from '../lib/types';
import {
  createSemester,
  deleteSemester,
  fetchCourses,
  fetchSemesters,
  setActiveSemester,
  updateSemester,
} from '../lib/queries';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import Spinner from '../components/Spinner';

const SEASONS: SeasonName[] = ['Automne', 'Hiver', 'Été'];

/* ------------------------------------------------------------------ */
/* Formulaire session                                                  */
/* ------------------------------------------------------------------ */

interface SemesterFormProps {
  initial: Semester | null;
  busy: boolean;
  onSubmit: (input: { name: SeasonName; year: number; is_active: boolean }) => void;
  onCancel: () => void;
}

function SemesterForm({ initial, busy, onSubmit, onCancel }: SemesterFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState<SeasonName>(initial?.name ?? 'Automne');
  const [year, setYear] = useState(String(initial?.year ?? new Date().getFullYear()));
  const [isActive, setIsActive] = useState(initial?.is_active ?? false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const yearNum = Number(year);
    if (Number.isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      setFormError(t('semesters.invalidYear'));
      return;
    }
    onSubmit({ name, year: yearNum, is_active: isActive });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="semester-name">{t('semesters.name')}</label>
        <select
          id="semester-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value as SeasonName)}
        >
          {SEASONS.map((s) => (
            <option key={s} value={s}>
              {tSeasonLabel(s)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="semester-year">{t('semesters.year')}</label>
        <input
          id="semester-year"
          className="input"
          type="number"
          min={2000}
          max={2100}
          step={1}
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line/90 bg-glass/5 px-4 py-3">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[#E4A94A]"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        <span className="text-sm font-medium text-fg">{t('semesters.active')}</span>
      </label>
      <p className="text-xs text-mut">{t('semesters.activeHint')}</p>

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

  function tSeasonLabel(season: SeasonName): string {
    const labels: Record<SeasonName, string> = {
      Automne: t('seasons.autumn'),
      Hiver: t('seasons.winter'),
      'Été': t('seasons.summer'),
    };
    return labels[season];
  }
}

/* ------------------------------------------------------------------ */
/* Page Sessions                                                       */
/* ------------------------------------------------------------------ */

export default function SemestersPage() {
  const { user } = useAuth();
  const { t, tSeason } = useI18n();

  const [semesters, setSemesters] = useState<Semester[] | null>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Semester | null>(null);
  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Semester | null>(null);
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
      console.error('Semesters load error', err);
      setError(t('errors.load'));
    }
  }, [userId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  // Tri chronologique décroissant (année puis période).
  const sorted = useMemo(() => {
    const order: Record<string, number> = { Automne: 2, Hiver: 1, 'Été': 0 };
    return [...(semesters ?? [])].sort(
      (a, b) => b.year - a.year || order[b.name] - order[a.name],
    );
  }, [semesters]);

  const courseCount = useCallback(
    (semesterId: string) => (courses ?? []).filter((c) => c.semester_id === semesterId).length,
    [courses],
  );

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (semester: Semester) => {
    setEditing(semester);
    setFormOpen(true);
  };

  const handleSubmit = async (input: { name: SeasonName; year: number; is_active: boolean }) => {
    if (!userId) return;
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await updateSemester(editing.id, input);
        if (input.is_active && !editing.is_active) {
          await setActiveSemester(userId, editing.id);
        }
      } else {
        const newId = await createSemester(userId, input);
        if (input.is_active && newId) {
          await setActiveSemester(userId, newId);
        }
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      console.error('Semester save error', err);
      setError(t('errors.save'));
    } finally {
      setSaving(false);
    }
  };

  const handleSetActive = async (semester: Semester) => {
    if (!userId) return;
    setActivating(semester.id);
    setError(null);
    try {
      await setActiveSemester(userId, semester.id);
      await load();
    } catch (err) {
      console.error('Set active error', err);
      setError(t('errors.save'));
    } finally {
      setActivating(null);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteSemester(toDelete.id);
      setToDelete(null);
      await load();
    } catch (err) {
      console.error('Semester delete error', err);
      setError(t('errors.delete'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">{t('semesters.title')}</h1>
          <p className="mt-1 text-sm text-mut">{t('semesters.subtitle')}</p>
        </div>
        <button id="ob-add-session" type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} />
          {t('semesters.add')}
        </button>
      </header>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {semesters === null || courses === null ? (
        <Spinner label={t('common.loading')} />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<CalendarRange size={22} />}
          title={t('semesters.emptyTitle')}
          body={t('semesters.emptyBody')}
          action={
            <button type="button" className="btn btn-primary" onClick={openAdd}>
              <Plus size={16} />
              {t('semesters.add')}
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((semester) => {
            const count = courseCount(semester.id);
            return (
              <div key={semester.id} className="card flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-semibold text-fg">
                      {tSeason(semester.name)} {semester.year}
                    </p>
                    <p className="mt-1 text-xs text-mut">
                      {count === 0
                        ? t('semesters.courseCountZero')
                        : t('semesters.courseCount', { n: count })}
                    </p>
                  </div>
                  {semester.is_active ? (
                    <span className="chip border-accent/40 bg-accent/10 text-accent">
                      <Check size={12} />
                      {t('semesters.active')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost px-3 py-1.5 text-xs"
                      onClick={() => void handleSetActive(semester)}
                      disabled={activating === semester.id}
                    >
                      {activating === semester.id && (
                        <Loader2 size={13} className="animate-spin" />
                      )}
                      {t('semesters.setActive')}
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-line/90 pt-3">
                  <span className="text-xs text-mut">{semester.year}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => openEdit(semester)}
                      aria-label={t('common.edit')}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon hover:text-danger"
                      onClick={() => setToDelete(semester)}
                      aria-label={t('common.delete')}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal création / édition */}
      {formOpen && (
        <Modal
          title={editing ? t('semesters.editTitle') : t('semesters.addTitle')}
          onClose={() => setFormOpen(false)}
        >
          <SemesterForm
            initial={editing}
            busy={saving}
            onSubmit={(input) => void handleSubmit(input)}
            onCancel={() => setFormOpen(false)}
          />
        </Modal>
      )}

      {/* Confirmation de suppression */}
      <ConfirmDialog
        open={toDelete !== null}
        title={t('semesters.deleteTitle')}
        body={t('semesters.deleteBody')}
        confirmLabel={t('common.delete')}
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
