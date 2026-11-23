import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const gptOss = new Set(['openai/gpt-oss-20b', 'openai/gpt-oss-120b']);

export const jsonObject = (properties) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
});

export async function completeGroq(messages, { schema, maxTokens = 1200, signal, feature = 'Coach' } = {}) {
  if (!env.groqApiKey || env.groqApiKey === 'replace_with_server_groq_key') {
    throw new HttpError(503, feature + ' is not configured. Ask your administrator to configure Groq, then retry.');
  }

  try {
    const strict = gptOss.has(env.groqModel);
    const format = strict
      ? { type: 'json_schema', json_schema: { name: schema?.name, strict: true, schema: schema?.body } }
      : { type: 'json_object' };
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.groqApiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.groqModel,
        messages,
        max_completion_tokens: maxTokens,
        ...(schema && { response_format: format }),
        ...(strict && { reasoning_effort: 'low' }),
      }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
    });

    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      const wait = Number.isInteger(seconds) && seconds > 0 && seconds <= 86400 ? seconds : null;
      const hint = wait ? ' Retry in ' + wait + ' seconds.' : ' Wait a moment, then retry.';
      const error = new HttpError(429, feature + ' is at its request limit.' + hint);
      if (wait) error.retryAfter = wait;
      throw error;
    }
    if ([401, 403, 404].includes(response.status)) {
      throw new HttpError(503, 'The ' + feature + ' provider rejected its configuration. Ask your administrator to check it, then retry.');
    }
    if (!response.ok) throw new HttpError(502, 'The ' + feature + ' provider is unavailable. Try again shortly.');
    const { choices } = await response.json();
    const content = choices?.[0]?.message?.content?.trim();
    if (!content) throw new HttpError(502, feature + ' returned an empty response. Please retry.');
    return content;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new HttpError(504, feature + ' took too long to respond. Please retry.');
    }
    // Provider bodies can contain prompts and credential information. Never log them.
    throw new HttpError(502, 'Could not reach the ' + feature + ' provider. Please retry.');
  }
}
