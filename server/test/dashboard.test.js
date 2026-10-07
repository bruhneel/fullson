import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goalPct, nextRoutineDays, weekSummary } from '../src/services/dashboardService.js';

const DAYS = ['Push', 'Pull', 'Legs'];

test('goalPct marks the goal met at 100%', () => {
  assert.equal(goalPct(250, 2500), '10%');
  assert.equal(goalPct(2600, 2500), '104% · Goal met');
});

test('next routine days start after the most recent session', () => {
  const sessions = [
    { name: 'Push', date: '2026-10-01', startTime: '07:00' },
    { name: 'Pull', date: '2026-10-03', startTime: '07:00' },
    { name: 'Quick Workout', date: '2026-10-04', startTime: '07:00' }, // not a routine day: ignored
  ];
  assert.deepEqual(nextRoutineDays(DAYS, sessions), ['Legs', 'Push', 'Pull']);
});

test('no matching sessions starts from day one; short routines do not repeat', () => {
  assert.deepEqual(nextRoutineDays(DAYS, []), ['Push', 'Pull', 'Legs']);
  assert.deepEqual(nextRoutineDays(['Full body'], []), ['Full body']);
  assert.deepEqual(nextRoutineDays([], []), []);
});

test('week summary: counts, averages over logged days, ignores older rows', () => {
  const from = '2026-10-02';
  const week = weekSummary({
    from,
    waterTargetMl: 2000,
    sessions: [{ date: '2026-10-03' }, { date: '2026-10-05' }, { date: '2026-09-30' }],
    water: [{ date: '2026-10-03', amountMl: 1500 }, { date: '2026-10-03', amountMl: 600 }, { date: '2026-10-04', amountMl: 900 }],
    sleep: [{ date: '2026-10-03', durationH: 7 }, { date: '2026-10-04', durationH: 8.5 }],
    meals: [{ date: '2026-10-03', calories: 1800 }, { date: '2026-10-04', calories: 2000 }, { date: '2026-09-20', calories: 5000 }],
  });
  assert.deepEqual(week, { workouts: 2, avgSleepH: 7.8, waterDaysHit: 1, avgCalories: 1900 });
});

test('week summary with nothing logged reports nulls, not zeros', () => {
  const week = weekSummary({ from: '2026-10-02', waterTargetMl: 2000, sessions: [], water: [], sleep: [], meals: [] });
  assert.deepEqual(week, { workouts: 0, avgSleepH: null, waterDaysHit: 0, avgCalories: null });
});
