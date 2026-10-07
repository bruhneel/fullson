import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoDaysAgo, requestZone } from '../src/utils/dates.js';

const inZone = (zone, fn) => requestZone.run(zone, fn);
const dayAfter = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

test('"today" follows the request time zone, not the server clock', () => {
  // UTC+14 and UTC-11 are 25 hours apart, so they are always on different calendar days.
  const ahead = inZone('Pacific/Kiritimati', () => isoDaysAgo(0));
  const behind = inZone('Pacific/Pago_Pago', () => isoDaysAgo(0));
  assert.equal(ahead, dayAfter(behind));
});

test('days ago count back from the zoned today', () => {
  inZone('Asia/Kolkata', () => assert.equal(dayAfter(isoDaysAgo(1)), isoDaysAgo(0)));
});

test('missing or unknown zone falls back to the server clock', () => {
  const server = isoDaysAgo(0);
  assert.equal(inZone(null, () => isoDaysAgo(0)), server);
  assert.equal(inZone('Not/AZone', () => isoDaysAgo(0)), server);
});
