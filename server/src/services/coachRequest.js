import { z } from 'zod';
import { jsonObject } from './groq.js';

export const topics = ['product', 'workouts', 'nutrition', 'water', 'sleep', 'body', 'goals', 'analytics'];
const activityLevel = z.enum(['sedentary', 'light', 'moderate', 'very', 'logs']);
const pace = z.enum(['gentle', 'moderate', 'faster']);
const equipment = z.enum(['Full gym', 'Dumbbells only', 'Bodyweight only']);
const experience = z.enum(['Beginner', 'Intermediate', 'Advanced']);
const kinds = z.enum(['chat', 'plan', 'program']);
export const windows = ['today', 'calendar_week', 'previous_week', 'rolling_week', 'month', 'general'];
const alternatives = (options) => ({ type: 'string', enum: options });
const nullable = (value) => ({ anyOf: [value, { type: 'null' }] });
const planDetails = z.object({
  activityLevel: activityLevel.nullish(),
  pace: pace.nullish(),
});
const programDetails = z.object({
  daysPerWeek: z.number().int().min(1).max(7).nullish(),
  equipment: equipment.nullish(),
  experience: experience.nullish(),
});

export const requestSchema = z.object({
  kind: kinds,
  offTopic: z.boolean().optional(),
  window: z.enum(windows).nullish(),
  workoutLookup: z.boolean().optional(),
  compareWaterWeeks: z.boolean().optional(),
  remainingQuestion: z.string().trim().min(1).max(2000).nullish(),
  topics: z.array(z.enum(topics)).max(topics.length),
  plan: planDetails.nullish(),
  program: programDetails.nullish(),
});

export const requestFormat = {
  name: 'coach_request',
  body: jsonObject({
    kind: alternatives(kinds.options),
    offTopic: { type: 'boolean' },
    window: alternatives(windows),
    workoutLookup: { type: 'boolean' },
    compareWaterWeeks: { type: 'boolean' },
    remainingQuestion: nullable({ type: 'string' }),
    topics: { type: 'array', items: alternatives(topics) },
    plan: nullable(jsonObject({
      activityLevel: nullable(alternatives(activityLevel.options)),
      pace: nullable(alternatives(pace.options)),
    })),
    program: nullable(jsonObject({
      daysPerWeek: nullable({ type: 'integer' }),
      equipment: nullable(alternatives(equipment.options)),
      experience: nullable(alternatives(experience.options)),
    })),
  }),
};

const activityChoices = {
  Sedentary: 'sedentary', 'Lightly active': 'light', 'Moderately active': 'moderate',
  'Very active': 'very', 'Use my logged workouts': 'logs',
};
const paceChoices = { 'Gentle · 0.25 kg/wk': 'gentle', 'Moderate · 0.5 kg/wk': 'moderate', 'Faster · 0.75 kg/wk': 'faster', Skip: 'moderate' };

export function readPlanChoice(message, pending) {
  if (pending?.kind !== 'plan') return null;
  const field = pending.activityLevel ? 'pace' : 'activityLevel';
  const choices = field === 'pace' ? paceChoices : activityChoices;
  const choice = Object.entries(choices).find(([label]) => label.toLowerCase() === message.trim().toLowerCase());
  return choice ? { kind: 'plan', topics: [], plan: { [field]: choice[1] } } : null;
}

export const pendingSchema = z.discriminatedUnion('kind', [
  planDetails.extend({ kind: z.literal('plan') }),
  programDetails.extend({ kind: z.literal('program') }),
]);

export function intake(user, request, pending) {
  const { kind } = request;
  if (kind === 'chat') return null;
  const prior = pending?.kind === kind ? pending : {};
  if (kind === 'plan') {
    const { activityLevel, pace } = request.plan || {};
    const state = { kind, activityLevel: activityLevel ?? prior.activityLevel, pace: pace ?? prior.pace };
    if (!state.activityLevel) return {
      state, reply: 'How active are you outside your logged workouts?',
      chips: Object.keys(activityChoices),
    };
    if (!state.pace && ['lose_weight', 'build_muscle'].includes(user.goal)) {
      const losing = user.goal === 'lose_weight';
      return {
        state, reply: `How fast do you want to ${losing ? 'lose' : 'gain'} weight?`,
        chips: Object.keys(paceChoices).filter((choice) => losing || paceChoices[choice] !== 'faster'),
      };
    }
    return { state };
  }

  const { daysPerWeek, equipment, experience } = request.program || {};
  const state = { kind, daysPerWeek: daysPerWeek ?? prior.daysPerWeek, equipment: equipment ?? prior.equipment, experience: experience ?? prior.experience };
  if (!state.daysPerWeek) return { state, reply: 'How many days a week can you train?', chips: ['3 days', '4 days', '5 days', '6 days'] };
  if (!state.equipment) return { state, reply: 'What equipment do you have?', chips: ['Full gym', 'Dumbbells only', 'Bodyweight only'] };
  if (!state.experience) return { state, reply: 'How experienced are you with strength training?', chips: ['Beginner', 'Intermediate', 'Advanced'] };
  return { state };
}
