// Matches client/src/mocks/users.js so the login page's demo buttons work against the API.
export const DEMO_PASSWORD = 'Demo@1234';

export const demoUsers = [
  {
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

export const DEMO_EMAILS = demoUsers.map(({ email }) => email);
