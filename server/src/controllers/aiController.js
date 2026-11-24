import { buildContext, computeInsights } from '../services/aiContextService.js';
import { OFF_TOPIC_REPLY, chatReply, generateProgram, understandRequest } from '../services/aiService.js';
import { intake } from '../services/coachRequest.js';
import { computePlan } from '../services/planService.js';

const countDays = (count) => count + (count === 1 ? ' logged day' : ' logged days');

function compareWater({ thisWeekToDate, lastWeekFull, thisWeekLoggedDays, lastWeekLoggedDays, loggedTotalDifferenceMl }) {
  const current = thisWeekToDate == null ? 'no water logs this week so far'
    : thisWeekToDate.toLocaleString('en-US') + ' mL this week so far (' + countDays(thisWeekLoggedDays) + ')';
  const previous = lastWeekFull == null ? 'no water logs last week'
    : lastWeekFull.toLocaleString('en-US') + ' mL last week (' + countDays(lastWeekLoggedDays) + ')';
  const difference = loggedTotalDifferenceMl == null ? 'There is not enough logged data to compare.'
    : loggedTotalDifferenceMl === 0 ? 'The logged totals are equal.'
    : 'You logged ' + Math.abs(loggedTotalDifferenceMl).toLocaleString('en-US') + ' mL ' + (loggedTotalDifferenceMl > 0 ? 'more' : 'less') + ' this week so far.';
  return 'Water: ' + current + ' versus ' + previous + '. ' + difference;
}

export async function chat(req, res) {
  const { message, history, analytics, pending } = req.body;
  const recent = history.slice(-10).filter((item) => item.content.trim())
    .map((item) => ({ ...item, content: item.content.slice(0, 1400) }));
  const signal = AbortSignal.timeout(25000);
  const request = await understandRequest(message, recent, pending, { signal, hasAnalytics: Boolean(analytics) });
  if (request.offTopic) return res.json({ reply: OFF_TOPIC_REPLY });
  const user = req.user;
  if (request.kind === 'plan' && user.age < 18) {
    return res.json({ reply: 'If you are under 18, a clinician or registered dietitian can help you choose energy and nutrition targets that support your growth and activity.' });
  }

  const next = intake(user, request, pending);
  if (next?.reply) return res.json({ reply: next.reply, chips: next.chips, pending: next.state });

  const topics = new Set(request.topics);
  if (request.compareWaterWeeks) topics.add('water');
  if (request.workoutLookup) topics.add('workouts');
  if (request.kind === 'plan') ['workouts', 'nutrition', 'water', 'sleep'].forEach((topic) => topics.add(topic));
  const window = request.kind === 'plan' ? 'month' : request.compareWaterWeeks ? 'calendar_week' : request.window;
  const [context, insights] = await Promise.all([
    buildContext(user, { topics: [...topics], analytics, window }),
    computeInsights(user),
  ]);
  if (request.kind === 'plan') {
    const { activityLevel, pace } = next.state;
    const plan = computePlan(user, {
      activityLevel, pace, sessionsLast30: context.last30Days.sessions,
      avgWaterMl: context.last30Days.avgWaterMl, avgSleepH: context.last30Days.avgSleepH,
    });
    return res.json({ reply: await chatReply(context, message, recent, signal, { plan }), plan, insights });
  }
  if (request.kind === 'program') {
    const result = await generateProgram(user, next.state, context, message, recent, signal);
    return res.json({ ...result, insights });
  }
  const lastWeek = context.lastWeek;
  if (request.workoutLookup && request.window === 'previous_week' && topics.size === 1 && topics.has('workouts') && lastWeek?.sessions === 0) {
    return res.json({ reply: 'No workouts were logged last week (' + lastWeek.from + ' through ' + lastWeek.through + ').', insights });
  }
  const water = request.compareWaterWeeks && context.waterComparison ? compareWater(context.waterComparison) : null;
  if (water && topics.size === 1 && !request.remainingQuestion) return res.json({ reply: water, insights });
  const remaining = water && request.remainingQuestion ? request.remainingQuestion : message;
  const reply = await chatReply(context, remaining, recent, signal, { answeredWater: Boolean(water) });
  res.json({ reply: water ? water + '\n\n' + reply : reply, insights });
}

export async function insights(req, res) {
  res.json({ history: [], insights: await computeInsights(req.user) });
}
