// Two seeded demo accounts so the gender-based dashboard BodyFigure can be demonstrated.
// Passwords are plain-text here purely for the offline mock; never do this against a real backend.
// Matches the backend seed accounts.
export const DEMO_PASSWORD = 'Demo@1234';

export const demoUsers = [
  {
    id: 'u_male',
    name: 'Aarav Sharma',
    email: 'demo.male@vitalsync.app',
    password: DEMO_PASSWORD,
    gender: 'male',
    age: 28,
    heightCm: 178,
    weightKg: 74,
    goal: 'build_muscle',
    dailyTargets: { waterMl: 3000, calories: 2150, sleepHours: 8 },
    targetWeightKg: 78,
    unitPreference: 'kg',
    favoriteActivityTypes: ['Strength', 'Running'],
  },
  {
    id: 'u_female',
    name: 'Diya Nair',
    email: 'demo.female@vitalsync.app',
    password: DEMO_PASSWORD,
    gender: 'female',
    age: 26,
    heightCm: 165,
    weightKg: 58,
    goal: 'lose_weight',
    dailyTargets: { waterMl: 2500, calories: 1900, sleepHours: 8 },
    targetWeightKg: 55,
    unitPreference: 'lbs',
    favoriteActivityTypes: ['Yoga', 'Swimming'],
  },
];

// Strip the password before a user object leaves the mock layer.
export function publicUser(u) {
  const { password, auth, ...rest } = u;
  return rest;
}
