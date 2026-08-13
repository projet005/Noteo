/**
 * Tests unitaires du module GPA (échelle 4.33) — exécutables sans framework :
 *   node scripts/test-gpa.mjs
 * (compile src/lib/gpa.ts via esbuild puis exécute 66+ assertions.)
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = require.resolve('esbuild/bin/esbuild');
const tmp = mkdtempSync(join(tmpdir(), 'noteo-gpa-'));
const out = join(tmp, 'gpa.cjs');

try {
  execFileSync(process.execPath, [esbuild, resolve(root, 'src/lib/gpa.ts'), '--bundle', '--platform=node', '--format=cjs', `--outfile=${out}`], { stdio: 'pipe' });
  const { LETTER_GRADES, LETTER_GRADE_ORDER, percentToLetter, letterToPoints, letterToPercent, calculateGpa, calculateAveragePercent } = await import(require('url').pathToFileURL(out).href);

  let pass = 0;
  let fail = 0;
  const ok = (cond, name) => {
    if (cond) { pass += 1; } else { fail += 1; console.error(`FAIL: ${name}`); }
  };
  const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), `${name} (attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)})`);

  // 1. Échelle 4.33 — 13 lettres
  const expected = { 'A+': 4.33, 'A': 4.0, 'A-': 3.67, 'B+': 3.33, 'B': 3.0, 'B-': 2.67, 'C+': 2.33, 'C': 2.0, 'C-': 1.67, 'D+': 1.33, 'D': 1.0, 'D-': 0.67, 'F': 0.0 };
  eq(LETTER_GRADES, expected, 'échelle 4.33 complète');
  eq(LETTER_GRADE_ORDER.length, 13, '13 lettres dans l’ordre');

  // 2. Bornes percentToLetter (27 cas)
  const bounds = [
    [100, 'A+'], [90, 'A+'], [89.99, 'A'], [85, 'A'], [84.99, 'A-'], [80, 'A-'],
    [79.99, 'B+'], [77, 'B+'], [76.99, 'B'], [73, 'B'], [72.99, 'B-'], [70, 'B-'],
    [69.99, 'C+'], [67, 'C+'], [66.99, 'C'], [63, 'C'], [62.99, 'C-'], [60, 'C-'],
    [59.99, 'D+'], [57, 'D+'], [56.99, 'D'], [53, 'D'], [52.99, 'D-'], [50, 'D-'],
    [49.99, 'F'], [49, 'F'], [0, 'F'],
  ];
  for (const [p, letter] of bounds) eq(percentToLetter(p), letter, `percentToLetter(${p})`);

  // 3. Couverture exhaustive 0-100 (aucun trou)
  let gap = 0;
  for (let p = 0; p <= 100; p += 1) {
    const letter = percentToLetter(p);
    const range = { 'A+': [90, 100], 'A': [85, 89], 'A-': [80, 84], 'B+': [77, 79], 'B': [73, 76], 'B-': [70, 72], 'C+': [67, 69], 'C': [63, 66], 'C-': [60, 62], 'D+': [57, 59], 'D': [53, 56], 'D-': [50, 52], 'F': [0, 49] }[letter];
    if (p < range[0] || p > range[1]) gap += 1;
  }
  eq(gap, 0, 'aucun trou sur 0-100');

  // 4. Hors domaine
  eq(percentToLetter(-5), 'F', 'percentToLetter(-5)');
  eq(percentToLetter(Number.NaN), 'F', 'percentToLetter(NaN)');
  eq(letterToPoints('A+'), 4.33, 'letterToPoints A+');

  // 5. GPA pondéré — cas de référence
  eq(calculateGpa([{ points: 4.33, credits: 4 }, { points: 3.0, credits: 3 }, { points: 3.67, credits: 3 }]), 3.73, 'GPA cas A (3.733 → 3.73)');
  eq(calculateGpa([{ points: 0, credits: 3 }]), 0, 'GPA cas B (F seul)');
  eq(calculateGpa([]), 0, 'GPA cas C (vide, pas de NaN)');
  eq(calculateGpa([{ points: 4.0, credits: 1.5 }, { points: 3.33, credits: 2.5 }]), 3.58, 'GPA cas D (crédits décimaux)');
  ok(Number.isFinite(calculateGpa([])), 'GPA vide = nombre fini');

  // 6. Moyenne pondérée
  eq(calculateAveragePercent([{ percent: 90, credits: 4 }, { percent: 80, credits: 1 }]), 88, 'moyenne pondérée %');
  eq(calculateAveragePercent([]), null, 'moyenne vide = null');

  // 7. Cohérence lettre ↔ pourcentage (mid-range)
  eq(letterToPercent('A+'), 95, 'letterToPercent A+');
  eq(letterToPercent('F'), 25, 'letterToPercent F');

  console.log(`\n${pass} assertions PASS, ${fail} FAIL`);
  if (fail > 0) process.exit(1);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
