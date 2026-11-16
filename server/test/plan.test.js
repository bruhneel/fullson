import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bmr, computePlan } from '../src/services/planService.js';
import { enrichGoal } from '../src/services/goalProgressService.js';

test('plan targets stay inside what the profile accepts', () => {
  const p = computePlan({ gender: 'male', age: 20, weightKg: 300, heightCm: 250, goal: 'build_muscle', dailyTargets: {} }, { activityLevel: 'very', pace: 'faster' });
  assert.ok(p.waterMl <= 8000, `water ${p.waterMl}`);
  assert.ok(p.calories <= 8000, `calories ${p.calories}`);
});

test('weight goal progress is measured from the weight when the goal was set', () => {
  const goal = (extra) => ({ type: 'weight', targetValue: 70, createdAt: '2026-01-01', deadline: '2099-01-01', toJSON() { return { ...this }; }, ...extra });
  const user = { weightKg: 75 }; // profile weight edited after the goal was created at 80 kg
  assert.equal(enrichGoal(goal({ startValue: 80 }), { latestWeightKg: 75 }, user, '2026-06-01').progressReal, 50);
  assert.equal(enrichGoal(goal(), { latestWeightKg: 75 }, user, '2026-06-01').progressReal, 0); // older goals: profile weight
});

const man = { gender: 'male', age: 30, weightKg: 80, heightCm: 180, goal: 'maintain' };

test('Mifflin-St Jeor BMR', () => {
  assert.equal(bmr(man), 1780); // 800 + 1125 - 150 + 5
  assert.equal(bmr({ ...man, gender: 'female' }), 1614);
});

test('maintenance plan: TDEE calories and protein by body weight', () => {
  const plan = computePlan(man, { activityLevel: 'sedentary' });
  assert.equal(plan.calories, 2140); // 1780 × 1.2 = 2136 → nearest 10
  assert.equal(plan.macros.proteinG, 130); // 80 × 1.6 = 128 → nearest 5
});

test('weight-loss plan never drops below the safety floor', () => {
  const small = { gender: 'female', age: 60, weightKg: 45, heightCm: 150, goal: 'lose_weight' };
  const plan = computePlan(small, { activityLevel: 'sedentary', pace: 'faster' });
  assert.equal(plan.calories, 1200);
  assert.equal(plan.floored, true);
});

test('user JSON never exposes password or auth bookkeeping', async () => {
  const { User } = await import('../src/models/User.js');
  const u = new User({ name: 'A', email: 'a@b.c', password: 'x', tokenVersion: 3, resetTokenHash: 'h', demoSeededOn: '2026-10-08' });
  const json = u.toJSON();
  for (const k of ['password', 'tokenVersion', 'resetTokenHash', 'resetTokenExpires', 'demoSeededOn']) assert.equal(k in json, false, k);
});
