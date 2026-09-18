// Global exercise library. Names match every exercise used by the client's seed routines and
// AI program templates (client/src/mocks/seed.js, mocks/ai.js) so "Previous"/history line up.
const E = (name, primaryMuscle, muscles, equipment, category) => ({ name, primaryMuscle, muscles, equipment, category });

export const exercises = [
  // Push
  E('Barbell Bench Press', 'Chest', ['Chest', 'Triceps', 'Anterior Deltoid'], 'Barbell', 'Push'),
  E('Barbell Incline Bench Press', 'Upper Chest', ['Chest', 'Anterior Deltoid', 'Triceps'], 'Barbell', 'Push'),
  E('Incline Dumbbell Press', 'Upper Chest', ['Upper Chest', 'Triceps'], 'Dumbbell', 'Push'),
  E('Dumbbell Bench Press', 'Chest', ['Chest', 'Triceps'], 'Dumbbell', 'Push'),
  E('Machine Chest Press', 'Chest', ['Chest', 'Triceps'], 'Machine', 'Push'),
  E('Push-ups', 'Chest', ['Chest', 'Triceps', 'Core'], 'Bodyweight', 'Push'),
  E('Standing Overhead Press', 'Shoulders', ['Shoulders', 'Triceps'], 'Barbell', 'Push'),
  E('Dumbbell Seated Overhead Press', 'Shoulders', ['Anterior Delts', 'Lateral Delts'], 'Dumbbell', 'Push'),
  E('Dumbbell Shoulder Press', 'Shoulders', ['Shoulders', 'Triceps'], 'Dumbbell', 'Push'),
  E('Cable Lateral Raises', 'Lateral Deltoids', ['Lateral Deltoids'], 'Cable', 'Push'),
  E('Weighted Dips', 'Triceps', ['Triceps', 'Lower Chest'], 'Bodyweight', 'Push'),
  E('Triceps Rope Pushdown', 'Triceps', ['Triceps'], 'Cable', 'Push'),
  E('Dumbbell Curl & Overhead Extension', 'Arms', ['Biceps', 'Triceps'], 'Dumbbell', 'Push'),
  // Pull
  E('Barbell Row', 'Upper Back', ['Lats', 'Upper Back'], 'Barbell', 'Pull'),
  E('Pendlay Barbell Row', 'Upper Back', ['Upper Back', 'Lats'], 'Barbell', 'Pull'),
  E('One-arm Dumbbell Row', 'Lats', ['Lats', 'Upper Back'], 'Dumbbell', 'Pull'),
  E('Chest-supported Row', 'Upper Back', ['Upper Back', 'Rear Delts'], 'Dumbbell', 'Pull'),
  E('Renegade Row', 'Back', ['Back', 'Core'], 'Dumbbell', 'Pull'),
  E('Seated Cable Row', 'Upper Back', ['Upper Back', 'Lats'], 'Cable', 'Pull'),
  E('Lat Pulldown', 'Lats', ['Lats', 'Biceps'], 'Cable', 'Pull'),
  E('Weighted Chin-ups', 'Lats', ['Lats', 'Biceps'], 'Bodyweight', 'Pull'),
  E('Assisted Pull-ups', 'Lats', ['Lats', 'Biceps'], 'Machine', 'Pull'),
  E('Face Pulls', 'Rear Delts', ['Rear Delts', 'Upper Back'], 'Cable', 'Pull'),
  E('Dumbbell Curls', 'Biceps', ['Biceps'], 'Dumbbell', 'Pull'),
  // Legs
  E('Back Squat', 'Quads', ['Quads', 'Glutes'], 'Barbell', 'Legs'),
  E('Goblet Squat', 'Quads', ['Quads', 'Glutes'], 'Dumbbell', 'Legs'),
  E('Dumbbell Front Squat', 'Quads', ['Quads'], 'Dumbbell', 'Legs'),
  E('Leg Press', 'Quads', ['Quads'], 'Machine', 'Legs'),
  E('Bulgarian Split Squat', 'Quads', ['Quads', 'Glutes'], 'Dumbbell', 'Legs'),
  E('Dumbbell Reverse Lunge', 'Quads', ['Quads', 'Glutes'], 'Dumbbell', 'Legs'),
  E('Walking Lunges', 'Glutes', ['Glutes', 'Quads'], 'Dumbbell', 'Legs'),
  E('Romanian Deadlift', 'Hamstrings', ['Hamstrings', 'Glutes'], 'Barbell', 'Legs'),
  E('Dumbbell Romanian Deadlift', 'Hamstrings', ['Hamstrings', 'Glutes'], 'Dumbbell', 'Legs'),
  E('Conventional Deadlift', 'Posterior Chain', ['Posterior Chain', 'Hamstrings', 'Glutes'], 'Barbell', 'Legs'),
  E('Hamstring Curls', 'Hamstrings', ['Hamstrings'], 'Machine', 'Legs'),
  E('Leg Curl', 'Hamstrings', ['Hamstrings'], 'Machine', 'Legs'),
  E('Dumbbell Hip Thrust', 'Glutes', ['Glutes'], 'Dumbbell', 'Legs'),
  E('Glute Bridge', 'Glutes', ['Glutes'], 'Bodyweight', 'Legs'),
  E('Standing Calf Raise', 'Calves', ['Calves'], 'Machine', 'Legs'),
  E('Seated Calf Raise', 'Calves', ['Calves'], 'Machine', 'Legs'),
  // Core
  E('Hanging Leg Raise', 'Core', ['Core'], 'Bodyweight', 'Core'),
  E('Plank', 'Core', ['Core'], 'Bodyweight', 'Core'),
  E('Dead Bug', 'Core', ['Core'], 'Bodyweight', 'Core'),
];
