const axios = require('axios');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const ATTEMPTS_PER_MODEL = 2;
// The last model has nothing after it, so it is given more chances.
const ATTEMPTS_ON_LAST_MODEL = 4;
const RETRY_DELAY_MS = 800;
const COOLDOWN_MS = 60 * 1000;

// Models that recently failed are tried last for a minute, so one overloaded
// model does not slow down every request.
const coolingUntil = new Map();

const byAvailability = (models) => {
  const isCooling = (model) => (coolingUntil.get(model) || 0) > Date.now();
  return [...models.filter((m) => !isCooling(m)), ...models.filter(isCooling)];
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const describe = (err) =>
  err.response
    ? `HTTP ${err.response.status} ${err.response.data?.error?.message || ''}`.trim().slice(0, 200)
    : err.message;

const cancelled = () => new AppError(499, 'CANCELLED', 'Generation was cancelled.');

const unavailable = () =>
  new AppError(503, 'AI_UNAVAILABLE', 'The AI service could not finish this, most likely because it is overloaded. Nothing was generated. Please try again in a minute.');

async function request(model, { prompt, schema, temperature, timeout, signal }) {
  const generationConfig = { responseMimeType: 'application/json', responseSchema: schema, temperature };
  // Gemini 3 models reason before answering. Low effort keeps lessons fast.
  if (model.startsWith('gemini-3')) generationConfig.thinkingConfig = { thinkingLevel: 'low' };

  const { data } = await axios.post(
    `${env.gemini.baseUrl}/models/${model}:generateContent`,
    { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig },
    // The key goes in a header so it can never appear in a logged URL.
    { headers: { 'x-goog-api-key': env.gemini.apiKey }, timeout, signal }
  );

  const candidate = data?.candidates?.[0];
  if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
    throw new Error(`response stopped early (${candidate.finishReason})`);
  }
  const raw = (candidate?.content?.parts || []).map((part) => part.text || '').join('');
  return JSON.parse(raw);
}

/**
 * Asks Gemini for JSON and returns { data, model }.
 * `validate` turns the raw JSON into clean content, or throws if it is unusable,
 * in which case the request is retried like any other temporary failure.
 */
async function generateJson({ label, prompt, schema, validate, temperature = 0.4, signal }) {
  if (!env.gemini.apiKey) {
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI generation is not configured on this server.');
  }

  const deadline = Date.now() + env.gemini.totalTimeoutMs;

  const models = byAvailability(env.gemini.models);

  for (const model of models) {
    const isLast = model === models[models.length - 1];
    const attempts = isLast ? ATTEMPTS_ON_LAST_MODEL : ATTEMPTS_PER_MODEL;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const remaining = deadline - Date.now();
      if (signal?.aborted) throw cancelled();
      if (remaining < 3000) throw unavailable();

      const startedAt = Date.now();
      try {
        const timeout = Math.min(env.gemini.attemptTimeoutMs, remaining);
        const raw = await request(model, { prompt, schema, temperature, timeout, signal });
        const data = validate(raw);
        coolingUntil.delete(model);
        console.log(`[gemini] ${label}: ${model} succeeded in ${Date.now() - startedAt}ms`);
        return { data, model };
      } catch (err) {
        if (signal?.aborted) throw cancelled();
        if (err instanceof AppError) throw err;

        const status = err.response?.status;
        console.error(`[gemini] ${label}: ${model} attempt ${attempt} failed after ${Date.now() - startedAt}ms: ${describe(err)}`);

        if (status === 401 || status === 403 || /api key/i.test(describe(err))) {
          throw new AppError(503, 'AI_REJECTED', 'The AI service rejected this server\'s credentials.');
        }
        const timedOut = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT';
        if (timedOut || RETRYABLE_STATUS.has(status)) coolingUntil.set(model, Date.now() + COOLDOWN_MS);
        // A second try will not help a model that hangs or is not offered (400, 404).
        // One that is out of quota (429) is left for the next model, if there is one.
        const outOfQuota = status === 429 && !isLast;
        if (timedOut || outOfQuota || (status && !RETRYABLE_STATUS.has(status))) break;
        if (attempt < attempts) await wait(RETRY_DELAY_MS * attempt);
      }
    }
  }
  throw unavailable();
}

module.exports = { generateJson };
