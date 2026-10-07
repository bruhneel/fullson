import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPct } from '../src/utils/metrics.js';
import { fromKg, toKg, volumeKg } from '../src/utils/workout.js';
import { resetSchema } from '../src/schemas/authSchemas.js';

test('badge strings become body-fill percentages', () => {
  assert.equal(toPct('72%', 8), 72);
  assert.equal(toPct('104% · Goal met', 8), 104);
  assert.equal(toPct('6h', 8), 75);
  assert.equal(toPct('—', 8), null);
  assert.equal(toPct(undefined, 8), null);
});

test('weights round-trip between kg and lbs', () => {
  assert.equal(fromKg(100, 'lbs'), 220.5);
  assert.equal(fromKg(100, 'kg'), 100);
  assert.ok(Math.abs(toKg(220.462, 'lbs') - 100) < 0.01);
  assert.equal(toKg('', 'kg'), null);
});

test('volume counts only completed sets', () => {
  const exercises = [{ sets: [{ done: true, weightKg: 50, reps: 10 }, { done: false, weightKg: 60, reps: 8 }] }];
  assert.equal(volumeKg(exercises), 500);
});

test('reset form needs a strong, matching password', () => {
  assert.equal(resetSchema.safeParse({ password: 'Strong#123', confirmPassword: 'Strong#123' }).success, true);
  assert.equal(resetSchema.safeParse({ password: 'Strong#123', confirmPassword: 'Strong#124' }).success, false);
  assert.equal(resetSchema.safeParse({ password: 'weak', confirmPassword: 'weak' }).success, false);
});

test('chart summaries give screen readers the gist', async () => {
  const { describeSeries, describeParts } = await import('../src/utils/chart.js');
  const rows = [{ label: 'Mon', value: 30 }, { label: 'Tue', value: 60 }, { label: 'Wed', value: 0 }];
  assert.equal(describeSeries('Active minutes', rows, { unit: 'min' }), 'Active minutes, 3 points: average 30 min, highest 60 min (Tue), lowest 0 min (Wed).');
  assert.equal(describeSeries('Weight', []), 'Weight: no data.');
  assert.equal(describeParts('Macros', [{ name: 'Protein', value: 120 }, { name: 'Fat', value: 50 }], 'g'), 'Macros: Protein 120 g, Fat 50 g.');
});

test('landing figure glides at a natural pace instead of jumping per scroll tick', async () => {
  const { glideStep, MAX_SPEED } = await import('../src/utils/glide.js');
  const run = (from, to, ms) => { let x = from; for (let t = 0; t < ms; t += 16) x = glideStep(x, to, 16); return x; };
  // Keeps up with ordinary scrolling: a small step is ~90% done within a quarter second…
  assert.ok(run(0, 0.1, 250) > 0.085);
  // …but a hard flick asking for a whole stage at once is still moving after 0.2 s
  // (speed cap ~0.31; uncapped smoothing alone would be at ~0.83)…
  assert.ok(run(0, 1, 200) < 0.35);
  assert.ok(MAX_SPEED <= 1.5);
  // …and it settles exactly on the target, without overshooting.
  assert.equal(run(0, 0.5, 1500), 0.5);
  let x = 0, peak = 0;
  for (let t = 0; t < 3000; t += 16) { x = glideStep(x, 1, 16); peak = Math.max(peak, x); }
  assert.ok(peak <= 1);
  // Scrolling back works the same way.
  assert.equal(run(2, 1, 4000), 1);
});

