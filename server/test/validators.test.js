import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summaryQuery } from '../src/validators/analytics.js';
import { sessionSchema } from '../src/validators/sessions.js';
import { Session } from '../src/models/Session.js';
import { isoDaysAgo } from '../src/utils/dates.js';

const custom = (from, to) => summaryQuery.safeParse({ preset: 'custom', from, to }).success;

test('analytics custom range is capped so one request cannot build millions of day rows', () => {
  assert.equal(custom('2026-01-01', '2026-03-31'), true);
  assert.equal(custom('2026-01-01', '2027-01-01'), true); // 366 days inclusive
  assert.equal(custom('2026-01-01', '2027-01-02'), false);
  assert.equal(custom('0001-01-01', '9999-12-31'), false);
  assert.equal(custom('2026-03-31', '2026-01-01'), false); // reversed
  assert.equal(custom('2026-13-45', '2026-12-31'), false); // not a real date
  assert.equal(summaryQuery.safeParse({ preset: '30D', from: '', to: '' }).success, true);
});

const session = (extra) => ({ date: isoDaysAgo(0), type: 'Running', name: 'Run', durationMin: 30, intensity: 'Medium', calories: 300, ...extra });
const strength = (exercise) => sessionSchema.safeParse(session({ type: 'Strength', exercises: [{ name: 'Squat', ...exercise }] })).success;

test('session free text and lists are capped', () => {
  assert.equal(strength({ muscles: ['Quads'], sets: [{ weightKg: 100, reps: 5 }] }), true);
  assert.equal(strength({ name: 'x'.repeat(81) }), false);
  assert.equal(strength({ muscles: ['m'.repeat(41)] }), false);
  assert.equal(strength({ muscles: Array(13).fill('Quads') }), false);
  assert.equal(strength({ sets: Array(51).fill({ weightKg: 100, reps: 5 }) }), false);
  assert.equal(sessionSchema.safeParse(session({ exercises: Array(41).fill({ name: 'Squat' }) })).success, false);
});

test('editing a session with blank optional fields clears the saved values', () => {
  const body = sessionSchema.parse(session({ notes: '', distanceM: null, laps: null }));
  const doc = Session.hydrate({ _id: '507f1f77bcf86cd799439011', ...session({ notes: 'old', distanceM: 5000, laps: 10 }) });
  doc.set(body);
  assert.equal(doc.notes, '');
  assert.equal(doc.distanceM, undefined);
  assert.equal(doc.laps, undefined);
  assert.deepEqual(Object.keys(doc.$__delta()[1].$unset).sort(), ['distanceM', 'laps']);
});
