import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goalPct, nextRoutineDays } from '../src/services/dashboardService.js';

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
