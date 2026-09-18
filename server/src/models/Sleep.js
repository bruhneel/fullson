import { makeLogModel, TIME_RE } from '../utils/logResource.js';

// Mirrors client computeSleepDuration: hours from bedtime→wake, wrapping past midnight.
export function sleepDurationH(bedtime, wakeTime) {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let mins = wh * 60 + wm - (bh * 60 + bm);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 10) / 10;
}

// /api/sleep — { date, bedtime, wakeTime, durationH, quality, notes? }. durationH is server-derived.
export const Sleep = makeLogModel('Sleep', {
  bedtime: { type: String, required: true, match: TIME_RE },
  wakeTime: { type: String, required: true, match: TIME_RE },
  durationH: { type: Number, required: true, min: 0, max: 24 },
  quality: { type: Number, required: true, min: 1, max: 5 },
  notes: { type: String, maxlength: 280 },
}, (schema) => {
  schema.pre('validate', function computeDuration() {
    if (this.bedtime && this.wakeTime) this.durationH = sleepDurationH(this.bedtime, this.wakeTime);
  });
});
