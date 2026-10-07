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
