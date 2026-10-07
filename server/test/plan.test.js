import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bmr, computePlan } from '../src/services/planService.js';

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
