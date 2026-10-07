// Shared enums for forms/selects (register, profile, goals).
export const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export const GOALS = [
  { value: 'lose_weight', label: 'Lose weight' },
  { value: 'build_muscle', label: 'Build muscle' },
  { value: 'improve_endurance', label: 'Improve endurance' },
  { value: 'maintain', label: 'Maintain fitness' },
  { value: 'general_fitness', label: 'General fitness' },
];

export const GENDER_VALUES = GENDERS.map((g) => g.value);
export const GOAL_VALUES = GOALS.map((g) => g.value);

// Fallback daily targets for accounts created without an explicit profile (e.g. new mock
// registrations). Real accounts carry their own `dailyTargets`.
export const DEFAULT_TARGETS = { waterMl: 2500, calories: 2150, sleepHours: 8 };

// One-tap water amounts (ml) on the dashboard and the Water log.
export const QUICK_WATER = [250, 500, 750];
