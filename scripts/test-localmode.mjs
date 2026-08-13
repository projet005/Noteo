/**
 * Tests du Mode démonstration locale (localMode.ts) — exécutables sans UI :
 *   node scripts/test-localmode.mjs
 * (compile via esbuild, mocke localStorage, vérifie CRUD, jointures, seed, cascade)
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = require.resolve('esbuild/bin/esbuild');
const tmp = mkdtempSync(join(tmpdir(), 'noteo-local-'));
const out = join(tmp, 'localmode.cjs');

// --- Mock localStorage (persistance en mémoire) ---
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

let pass = 0;
let fail = 0;
const ok = (cond, name) => {
  if (cond) pass += 1;
  else { fail += 1; console.error(`FAIL: ${name}`); }
};
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), `${name} (attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)})`);

try {
  execFileSync(process.execPath, [esbuild, resolve(root, 'src/lib/localmode.ts'), '--bundle', '--platform=node', '--format=cjs', `--outfile=${out}`], { stdio: 'pipe' });
  const mod = await import(require('url').pathToFileURL(out).href);

  const U = 'local-user';

  // 1. Mode
  eq(mod.isLocalMode(), false, 'mode inactif par défaut');
  mod.enterLocalMode();
  eq(mod.isLocalMode(), true, 'enterLocalMode active');
  mod.exitLocalMode();
  eq(mod.isLocalMode(), false, 'exitLocalMode désactive');

  // 2. CRUD semesters
  const semId = await mod.localCreateSemester(U, { name: 'Automne', year: 2025, is_active: true });
  ok(semId && semId.length > 0, 'création semester retourne un id');
  const sems1 = await mod.localFetchSemesters(U);
  eq(sems1.length, 1, '1 semester listé');
  eq(sems1[0].name, 'Automne', 'nom conservé');
  await mod.localSetActiveSemester(U, semId);
  const sems2 = await mod.localFetchSemesters(U);
  eq(sems2[0].is_active, true, 'semester actif');

  // 3. CRUD cours + note (jointure grades → letter/percent)
  await mod.localCreateCourse(U, { semester_id: semId, name: 'Probabilités', code: 'MATH-301', credits: 3, letter: 'A-', percent: 83 });
  const courses1 = await mod.localFetchCourses(U);
  eq(courses1.length, 1, '1 cours listé');
  eq(courses1[0].letter, 'A-', 'lettre jointe depuis grades');
  eq(courses1[0].percent, 83, 'pourcentage joint depuis grades');
  eq(courses1[0].semester?.name, 'Automne', 'semester embarqué');

  // 4. Mise à jour note
  await mod.localUpdateCourse(U, courses1[0].id, { semester_id: semId, name: 'Probabilités avancées', code: 'MATH-301', credits: 4, letter: 'A', percent: 87 });
  const courses2 = await mod.localFetchCourses(U);
  eq(courses2[0].letter, 'A', 'note mise à jour');
  eq(courses2[0].credits, 4, 'crédits mis à jour');

  // 5. Cours sans note → pas de grade
  const c2 = await mod.localCreateCourse(U, { semester_id: semId, name: 'Atelier', code: null, credits: 1, letter: null, percent: null });
  const courses3 = await mod.localFetchCourses(U);
  eq(courses3.length, 2, '2 cours');
  eq(courses3.find((c) => c.name === 'Atelier')?.letter ?? null, null, 'cours sans note = letter null');

  // 6. Seed démo (3 sessions, 6 cours)
  await mod.localSeedDemoData(U);
  const sems = await mod.localFetchSemesters(U);
  const courses = await mod.localFetchCourses(U);
  eq(sems.length, 4, '3 sessions démo + 1 existante = 4');
  eq(courses.length, 8, '6 cours démo + 2 existants = 8');
  eq(mod.localIsDemoLoaded(), true, 'flag démo posé');
  const demo = courses.filter((c) => c.code === 'INFO-101');
  eq(demo[0]?.letter, 'A+', 'seed INFO-101 → A+');
  const active = sems.filter((s) => s.is_active);
  eq(active.length, 1, 'une seule session active');
  eq(active[0]?.year, 2025, 'session active = Automne 2025');

  // 7. Cascade : suppression semester → cours + grades
  const sem = sems.find((s) => s.name === 'Hiver' && s.year === 2025);
  await mod.localDeleteSemester(sem.id);
  const after = await mod.localFetchCourses(U);
  ok(!after.some((c) => c.code === 'MATH-201' || c.code === 'INFO-201' || c.code === 'ENGL-101'), 'cours du semestre supprimé avec la session');

  // 8. Clear démo
  await mod.localClearDemoData(U);
  const semsAfter = await mod.localFetchSemesters(U);
  eq(semsAfter.length, 0, 'clear démo vide tout');

  console.log(`\n${pass} assertions PASS, ${fail} FAIL`);
  if (fail > 0) process.exit(1);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
