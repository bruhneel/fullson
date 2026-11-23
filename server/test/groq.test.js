import assert from 'node:assert/strict';
import { test } from 'node:test';
import { completeCoach } from '../src/services/groq.js';
import { env } from '../src/config/env.js';

test('Groq failures are retryable and sanitized', async (t) => {
  const previous = env.groqApiKey;
  t.after(() => { env.groqApiKey = previous; });
  const messages = [{ role: 'user', content: 'Test' }];
  let outcome;
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    attempts++;
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer fixture-key');
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(JSON.parse(options.body).model, env.groqModel);
    if (outcome instanceof Error) throw outcome;
    return outcome;
  });

  env.groqApiKey = 'replace_with_server_groq_key';
  await assert.rejects(completeCoach(messages), { status: 503 });
  assert.equal(attempts, 0);

  env.groqApiKey = 'fixture-key';
  for (const [provider, api] of [[429, 429], [401, 503], [503, 502]]) {
    outcome = new Response('private provider response', { status: provider });
    await assert.rejects(completeCoach(messages), (error) => {
      assert.equal(error.status, api);
      assert.doesNotMatch(error.message, /private provider response|fixture-key/);
      return true;
    });
  }
  outcome = new DOMException('request expired', 'TimeoutError');
  await assert.rejects(completeCoach(messages), { status: 504 });
  outcome = Response.json({ choices: [{ message: { content: 'Coach is available.' } }] });
  assert.equal(await completeCoach(messages), 'Coach is available.');
});
