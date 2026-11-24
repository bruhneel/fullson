import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chat } from '../src/controllers/aiController.js';
import { OFF_TOPIC_REPLY } from '../src/services/aiService.js';
import { env } from '../src/config/env.js';

test('Coach refuses questions unrelated to health, fitness or VitalSync', async (t) => {
  const previous = env.groqApiKey;
  t.after(() => { env.groqApiKey = previous; });
  env.groqApiKey = 'fixture-key';
  const classified = { kind: 'chat', offTopic: true, window: 'general', workoutLookup: false, compareWaterWeeks: false, remainingQuestion: null, topics: [], plan: null, program: null };
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return Response.json({ choices: [{ message: { content: JSON.stringify(classified) } }] });
  });
  let body;
  await chat({ body: { message: 'Who won the 2018 World Cup?', history: [] }, user: { age: 30 } }, { json: (value) => { body = value; } });
  assert.deepEqual(body, { reply: OFF_TOPIC_REPLY });
  assert.equal(calls, 1, 'only the classifier runs; no reply generation or data lookup');
});
