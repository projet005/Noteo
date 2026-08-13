import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import type { Course, Semester } from '../lib/types';
import { calculateAveragePercent, calculateGpa, letterToPoints } from '../lib/gpa';
import {
  clearDemoData,
  fetchCourses,
  fetchSemesters,
  isDemoLoaded,
  seedDemoData,
} from '../lib/queries';
import StatCard from '../components/StatCard';
import Spinner from '../components/Spinner';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ChartTooltip from '../components/ChartTooltip';

const SEASON_ORDER: Record<string, number> = { Automne: 0, Hiver: 1, 'Été': 2 };

interface ChartPoint {
  label: string;
  year: number;
  season: string;
  gpa: number;
  avg: number;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, tSeasonShort } = useI18n();

  const [semesters, setSemesters] = useState<Semester[] | null>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [demoLoaded, setDemoLoaded] = useState<boolean>(isDemoLoaded);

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
      console.error('Dashboard load error', err);
      setError(t('errors.load'));
    }
  }, [userId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const graded = (courses ?? []).filter(
      (c): c is Course & { letter: NonNullable<Course['letter']> } => c.letter !== null,
    );

    const gpa = calculateGpa(
      graded.map((c) => ({ points: letterToPoints(c.letter), credits: c.credits })),
    );
    const avg = calculateAveragePercent(
      graded.flatMap((c) =>
        c.percent !== null ? [{ percent: c.percent, credits: c.credits }] : [],
      ),
    );
    const credits = graded.reduce((sum, c) => sum + c.credits, 0);

    const active = (semesters ?? []).find((s) => s.is_active);
    const activeCourses = active
      ? graded.filter((c) => c.semester_id === active.id)
      : [];
    const activeGpa =
      activeCourses.length > 0
        ? calculateGpa(
            activeCourses.map((c) => ({ points: letterToPoints(c.letter), credits: c.credits })),
          )
        : null;

    return { gpa, avg, credits, activeGpa };
  }, [courses, semesters]);

  const chartData = useMemo<ChartPoint[]>(() => {
    const gradedBySemester = new Map<string, Course[]>();
    for (const c of courses ?? []) {
      if (c.letter === null) continue;
      const list = gradedBySemester.get(c.semester_id) ?? [];
      list.push(c);
      gradedBySemester.set(c.semester_id, list);
    }

    return (semesters ?? [])
      .filter((s) => (gradedBySemester.get(s.id)?.length ?? 0) > 0)
      .map((s) => {
        const list = gradedBySemester.get(s.id) ?? [];
        return {
          label: `${tSeasonShort(s.name)} ${s.year}`,
          year: s.year,
          season: s.name,
          gpa: calculateGpa(
            list.map((c) => ({ points: letterToPoints(c.letter as NonNullable<Course['letter']>), credits: c.credits })),
          ),
          avg:
            calculateAveragePercent(
              list.flatMap((c) =>
                c.percent !== null ? [{ percent: c.percent, credits: c.credits }] : [],
              ),
            ) ?? 0,
        };
      })
      .sort((a, b) => a.year - b.year || SEASON_ORDER[a.season] - SEASON_ORDER[b.season]);
  }, [courses, semesters, tSeasonShort]);

  const hasCourses = (courses?.length ?? 0) > 0;
  const hasGraded = chartData.length > 0;

  const handleSeed = async () => {
    if (!userId) return;
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      await seedDemoData(userId);
      setDemoLoaded(true);
      await load();
    } catch (err) {
      console.error('Seed error', err);
      setError(t('errors.seed'));
    } finally {
      setSeeding(false);
    }
  };

  const handleClear = async () => {
    if (!userId) return;
    setClearing(true);
    setError(null);
    setNotice(null);
    try {
      await clearDemoData(userId);
      setDemoLoaded(false);
      setNotice(t('dashboard.demoRemoved'));
      await load();
    } catch (err) {
      console.error('Clear error', err);
      setError(t('errors.clear'));
    } finally {
      setClearing(false);
    }
  };

  const chartAxis = { stroke: 'rgb(var(--mut))', fontSize: 12, tickLine: false, axisLine: false };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold text-fg">{t('dashboard.title')}</h1>
        <p className="mt-1 text-sm text-mut">{t('dashboard.subtitle')}</p>
      </header>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {notice && (
        <p className="rounded-xl border border-ok/30 bg-ok/10 px-4 py-2.5 text-sm text-ok">
          {notice}
        </p>
      )}

      {semesters === null || courses === null ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <>
          {/* Cartes de statistiques */}
          <section id="ob-stats" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t('dashboard.statGpa')}
              value={stats.gpa.toFixed(2)}
              sub={t('dashboard.statGpaHint')}
              accent
            />
            <StatCard
              label={t('dashboard.statActive')}
              value={stats.activeGpa === null ? '—' : stats.activeGpa.toFixed(2)}
              sub={
                (semesters ?? []).some((s) => s.is_active)
                  ? t('dashboard.statActiveHint')
                  : t('dashboard.noActive')
              }
            />
            <StatCard
              label={t('dashboard.statCredits')}
              value={String(stats.credits)}
              sub={t('dashboard.statCreditsHint')}
            />
            <StatCard
              label={t('dashboard.statAvg')}
              value={stats.avg === null ? '—' : `${stats.avg.toFixed(1)}%`}
              sub={t('dashboard.statAvgHint')}
            />
          </section>

          {/* Bandeau données de démonstration */}
          {demoLoaded && hasCourses && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent/10 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium text-accent">
                <Sparkles size={15} />
                {t('dashboard.demoBadge')}
              </span>
              <button
                type="button"
                className="btn btn-ghost px-3 py-1.5 text-xs"
                onClick={() => void handleClear()}
                disabled={clearing}
              >
                {clearing ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                {clearing ? t('dashboard.demoClearing') : t('dashboard.demoRemove')}
              </button>
            </div>
          )}

          {/* État vide : invitation à charger des données de démonstration */}
          {!hasCourses && (
            <EmptyState
              icon={<Sparkles size={22} />}
              title={t('dashboard.demoTitle')}
              body={t('dashboard.demoBody')}
              action={
                <button type="button" className="btn btn-primary" onClick={() => void handleSeed()} disabled={seeding}>
                  {seeding && <Loader2 size={16} className="animate-spin" />}
                  {seeding ? t('dashboard.demoLoading') : t('dashboard.demoLoad')}
                </button>
              }
            />
          )}

          {/* Graphiques */}
          {hasGraded ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="card p-6">
                <h2 className="font-display text-lg font-semibold text-fg">
                  {t('dashboard.gpaEvolution')}
                </h2>
                <p className="mt-0.5 text-xs text-mut">{t('dashboard.gpaEvolutionHint')}</p>
                <div className="mt-4">
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="noteoGpaFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#E4A94A" stopOpacity={0.26} />
                          <stop offset="100%" stopColor="#E4A94A" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
                      <XAxis dataKey="label" {...chartAxis} />
                      <YAxis domain={[0, 4.33]} {...chartAxis} tickFormatter={(v: number) => v.toFixed(1)} />
                      <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--line))' }} />
                      <Area
                        type="monotone"
                        dataKey="gpa"
                        name={t('dashboard.statGpa')}
                        stroke="#E4A94A"
                        strokeWidth={2.5}
                        fill="url(#noteoGpaFill)"
                        dot={{ r: 4, fill: '#E4A94A', strokeWidth: 0 }}
                        activeDot={{ r: 6 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="font-display text-lg font-semibold text-fg">
                  {t('dashboard.avgBySession')}
                </h2>
                <p className="mt-0.5 text-xs text-mut">{t('dashboard.statAvgHint')}</p>
                <div className="mt-4">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
                      <XAxis dataKey="label" {...chartAxis} />
                      <YAxis domain={[0, 100]} {...chartAxis} tickFormatter={(v: number) => `${v}%`} />
                      <Tooltip content={<ChartTooltip suffix="%" />} cursor={{ fill: 'rgb(var(--glass) / 0.06)' }} />
                      <Bar
                        dataKey="avg"
                        name={t('dashboard.statAvg')}
                        fill="#E4A94A"
                        radius={[8, 8, 2, 2]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
