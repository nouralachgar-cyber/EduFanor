const axios = require('axios');

const AI_API_BASE = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 90 * 1000;

const MODEL_CANDIDATES = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'allam-2-7b',
];

class AiServiceError extends Error {
  constructor(message, code = 'AI_ERROR', status = 502) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
    this.status = status;
  }
}

// Canonical name is GROQ_API_KEY (see server/.env.example); GROK_API_KEY
// is accepted as a legacy alias for deployments configured before the rename.
const apiKey = () => (process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '').trim();

const apiKeySource = () => {
  if ((process.env.GROQ_API_KEY || '').trim()) return 'GROQ_API_KEY';
  if ((process.env.GROK_API_KEY || '').trim()) return 'GROK_API_KEY';
  return null;
};

const providerHost = () => {
  try {
    return new URL(AI_API_BASE).host;
  } catch {
    return 'the AI provider';
  }
};

const isConfigured = () => Boolean(apiKey());

if (isConfigured()) {
  console.log(`[ai] AI API key loaded from ${apiKeySource()} (base: ${AI_API_BASE})`);
} else {
  console.warn(
    '[ai] No AI API key configured. Set GROQ_API_KEY (or legacy alias GROK_API_KEY) in server/.env.'
  );
}

function providerErrorText(data) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  try {
    return JSON.stringify(data);
  } catch {
    return '';
  }
}

function isInvalidKeyError(status, data) {
  if (status === 401 || status === 403) return true;
  if (status !== 400) return false;
  const text = providerErrorText(data).toLowerCase();
  return (
    text.includes('incorrect api key') ||
    text.includes('invalid api key') ||
    text.includes('invalid_api_key') ||
    text.includes('api key provided') ||
    text.includes('unauthorized')
  );
}

function sanitizeProviderError(data) {
  let text = providerErrorText(data);
  const key = apiKey();
  if (key) text = text.split(key).join('[redacted]');
  text = text.replace(/Bearer\s+[^\s"']+/gi, 'Bearer [redacted]');
  return text.replace(/\s+/g, ' ').trim().slice(0, 500);
}

function logProviderFailure(message, details = {}) {
  try {
    console.error(`[ai] ${message}`, details);
  } catch {
    /* Logging must never break AI requests. */
  }
}

let modelCache = { model: null, resolvedAt: 0, available: null };

function pickChatModel(ids) {
  const envModel = (process.env.GROQ_MODEL || '').trim();
  if (envModel) return envModel;
  const preferred = MODEL_CANDIDATES.find((candidate) => ids.includes(candidate));
  if (preferred) return preferred;
  const generic = ids.find(
    (id) =>
      /gpt-oss|llama|qwen|mixtral|gemma|allam/i.test(id) &&
      !/whisper|tts|guard|embed|vision|orpheus|canopylabs/i.test(id)
  );
  return generic || null;
}

async function listModels({ force = false } = {}) {
  const now = Date.now();
  if (!force && modelCache.available && now - modelCache.resolvedAt < 10 * 60 * 1000) {
    return modelCache.available;
  }
  if (!isConfigured()) {
    throw new AiServiceError(
      'AI service is not configured on the server. Set GROQ_API_KEY in server/.env.',
      'AI_NOT_CONFIGURED',
      503
    );
  }
  try {
    const response = await axios.get(`${AI_API_BASE}/models`, {
      headers: { Authorization: `Bearer ${apiKey()}` },
      timeout: 15000,
      validateStatus: () => true,
    });
    if (response.status >= 400) {
      const providerError = sanitizeProviderError(response.data);
      const invalidKey = isInvalidKeyError(response.status, response.data);
      logProviderFailure('model discovery failed', {
        endpoint: `${AI_API_BASE}/models`,
        status: response.status,
        provider: providerError,
      });
      const error = new AiServiceError(
        invalidKey
          ? `The configured AI key was rejected by ${providerHost()}.`
          : `The AI provider (${providerHost()}) rejected the model discovery request.`,
        invalidKey ? 'AI_KEY_INVALID' : 'AI_UPSTREAM_ERROR',
        502
      );
      error.providerStatus = response.status;
      error.providerError = providerError;
      error.resolvedModel = modelCache.model || null;
      throw error;
    }
    const ids = (response.data?.data || [])
      .map((item) => (typeof item === 'string' ? item : item?.id))
      .filter(Boolean);
    modelCache = {
      model: modelCache.model,
      resolvedAt: now,
      available: ids,
    };
    return ids;
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    if (error.code === 'ECONNABORTED') {
      logProviderFailure('model discovery timed out', {
        endpoint: `${AI_API_BASE}/models`,
        code: error.code,
      });
      const timeoutError = new AiServiceError(
        'The AI service did not respond in time.',
        'AI_UPSTREAM_ERROR',
        504
      );
      timeoutError.providerStatus = null;
      timeoutError.providerError = `timeout (${error.code})`;
      timeoutError.resolvedModel = modelCache.model || null;
      throw timeoutError;
    }
    logProviderFailure('model discovery network error', {
      endpoint: `${AI_API_BASE}/models`,
      code: error.code || 'n/a',
      message: sanitizeProviderError(error.message),
    });
    const networkError = new AiServiceError(
      'Unable to reach the AI service.',
      'AI_UPSTREAM_ERROR',
      502
    );
    networkError.providerStatus = null;
    networkError.providerError = sanitizeProviderError(error.message);
    networkError.resolvedModel = modelCache.model || null;
    throw networkError;
  }
}

async function resolveModel({ force = false } = {}) {
  const now = Date.now();
  if (!force && modelCache.model && now - modelCache.resolvedAt < 10 * 60 * 1000) {
    return modelCache.model;
  }
  const envModel = (process.env.GROQ_MODEL || '').trim();
  if (envModel) {
    modelCache = { model: envModel, resolvedAt: now, available: modelCache.available };
    return envModel;
  }
  const ids = await listModels({ force });
  const chosen = pickChatModel(ids);
  if (!chosen) {
    const noModelError = new AiServiceError(
      `No chat-capable model is available for this key at ${providerHost()}.`,
      'AI_NO_MODEL',
      502
    );
    noModelError.providerStatus = 200;
    noModelError.providerError = 'no chat-capable model in provider model list';
    noModelError.resolvedModel = null;
    throw noModelError;
  }
  modelCache = { model: chosen, resolvedAt: now, available: ids };
  return chosen;
}

async function chatCompletion({
  messages,
  model,
  maxTokens = 1400,
  temperature = 0.6,
  json = false,
} = {}) {
  if (!isConfigured()) {
    throw new AiServiceError(
      'AI service is not configured on the server. Set GROQ_API_KEY in server/.env.',
      'AI_NOT_CONFIGURED',
      503
    );
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new AiServiceError('AI request is missing messages.', 'AI_BAD_REQUEST', 400);
  }

  let chosenModel = model || (await resolveModel());
  let attemptJson = json;
  let effectiveMaxTokens = maxTokens;
  let lastProviderStatus = null;
  let lastProviderError = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1200 * attempt));
    }
    const payload = {
      model: chosenModel,
      messages,
      temperature,
      max_tokens: effectiveMaxTokens,
      stream: false,
    };
    if (/gpt-oss/i.test(chosenModel)) payload.reasoning_effort = 'low';
    if (attemptJson) payload.response_format = { type: 'json_object' };

    try {
      const response = await axios.post(`${AI_API_BASE}/chat/completions`, payload, {
        headers: {
          Authorization: `Bearer ${apiKey()}`,
          'Content-Type': 'application/json',
        },
        timeout: REQUEST_TIMEOUT_MS,
        validateStatus: () => true,
      });
      const status = response.status;
      const data = response.data;
      lastProviderStatus = status;
      lastProviderError = sanitizeProviderError(data);

      if (status < 200 || status >= 300) {
        logProviderFailure('chat completion failed', {
          endpoint: `${AI_API_BASE}/chat/completions`,
          model: chosenModel,
          status,
          attempt: attempt + 1,
          provider: lastProviderError,
        });
      }

      if (status >= 200 && status < 300) {
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content !== 'string' || !content.trim()) {
          if (attempt < 2) {
            effectiveMaxTokens = Math.min(8192, Math.max(effectiveMaxTokens + 512, Math.round(effectiveMaxTokens * 1.5)));
            continue;
          }
          const emptyError = new AiServiceError(
            'The AI returned an empty response.',
            'AI_EMPTY_RESPONSE',
            502
          );
          emptyError.providerStatus = status;
          emptyError.providerError = 'provider returned empty message content';
          emptyError.resolvedModel = chosenModel;
          throw emptyError;
        }
        const usage = data?.usage || null;
        return {
          content,
          model: chosenModel,
          usage:
            usage && Number.isFinite(Number(usage.total_tokens))
              ? { totalTokens: Number(usage.total_tokens) }
              : null,
        };
      }

      if (isInvalidKeyError(status, data)) {
        throw new AiServiceError(
          `The configured AI key was rejected by ${providerHost()}.`,
          'AI_KEY_INVALID',
          502
        );
      }
      if (status === 400 && attemptJson) {
        attemptJson = false;
        continue;
      }
      if (status === 400) {
        throw new AiServiceError(
          `The AI provider (${providerHost()}) rejected the request payload.`,
          'AI_BAD_REQUEST',
          502
        );
      }
      if (status === 404) {
        if (!model && attempt < 2) {
          chosenModel = await resolveModel({ force: true });
          continue;
        }
        throw new AiServiceError('The requested AI model is unavailable for this key.', 'AI_NO_MODEL', 502);
      }
      if (status === 429) {
        if (attempt < 2) continue;
        throw new AiServiceError('The AI service is rate limited. Please try again shortly.', 'AI_RATE_LIMITED', 429);
      }
      if (status >= 500) {
        if (attempt < 2) continue;
        throw new AiServiceError('The AI service is temporarily unavailable.', 'AI_UPSTREAM_ERROR', 502);
      }
      throw new AiServiceError('The AI request failed.', 'AI_UPSTREAM_ERROR', 502);
    } catch (error) {
      if (error instanceof AiServiceError) {
        if (error.providerStatus === undefined) error.providerStatus = lastProviderStatus;
        if (error.providerError === undefined) error.providerError = lastProviderError;
        if (error.resolvedModel === undefined) error.resolvedModel = chosenModel;
        if (error.code === 'AI_RATE_LIMITED' && attempt < 2) continue;
        throw error;
      }
      if (error.code === 'ECONNABORTED') {
        logProviderFailure('chat completion timed out', {
          endpoint: `${AI_API_BASE}/chat/completions`,
          model: chosenModel,
          attempt: attempt + 1,
          code: error.code,
        });
        const timeoutError = new AiServiceError(
          'The AI took too long to respond. Please try again.',
          'AI_TIMEOUT',
          504
        );
        timeoutError.providerStatus = null;
        timeoutError.providerError = `timeout (${error.code})`;
        timeoutError.resolvedModel = chosenModel;
        throw timeoutError;
      }
      logProviderFailure('chat completion network error', {
        endpoint: `${AI_API_BASE}/chat/completions`,
        model: chosenModel,
        attempt: attempt + 1,
        code: error.code || 'n/a',
        message: sanitizeProviderError(error.message),
      });
      const networkError = new AiServiceError(
        'Unable to reach the AI service.',
        'AI_UPSTREAM_ERROR',
        502
      );
      networkError.providerStatus = null;
      networkError.providerError = sanitizeProviderError(error.message);
      networkError.resolvedModel = chosenModel;
      throw networkError;
    }
  }

  const exhaustedError = new AiServiceError(
    'The AI service is temporarily unavailable.',
    'AI_UPSTREAM_ERROR',
    502
  );
  exhaustedError.providerStatus = lastProviderStatus;
  exhaustedError.providerError = lastProviderError;
  exhaustedError.resolvedModel = chosenModel;
  throw exhaustedError;
}

function parseJsonContent(content) {
  if (!content) return null;
  let text = content.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    text = text.slice(start, end + 1);
  }
  try {
    return JSON.parse(text);
  } catch {
    try {
      return JSON.parse(text.replace(/,\s*([}\]])/g, '$1'));
    } catch {
      return null;
    }
  }
}

module.exports = {
  AiServiceError,
  isConfigured,
  apiKeySource,
  aiApiBase: AI_API_BASE,
  listModels,
  resolveModel,
  chatCompletion,
  parseJsonContent,
};
