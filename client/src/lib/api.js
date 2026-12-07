const configuredApiBase =
  import.meta.env.vite_api_url?.trim() ||
  import.meta.env.VITE_API_URL?.trim() ||
  import.meta.env.vite_backend_url?.trim() ||
  import.meta.env.VITE_BACKEND_URL?.trim();
const isDev = import.meta.env.DEV;

// The local backend listens on port 5000. Deriving the host from the page keeps
// both localhost and 127.0.0.1 (and LAN access) working during development.
const DEV_API_BASE = `${window.location.protocol}//${window.location.hostname}:5000/api`;
const PRODUCTION_API_BASE = 'https://edu-fanor.vercel.app/api';

const isLocalApiUrl = (value) => {
  try {
    const { hostname } = new URL(value);
    return ['localhost', '127.0.0.1', '::1', '0.0.0.0'].includes(hostname);
  } catch {
    return false;
  }
};

// Normalize API base URL: remove ALL trailing slashes, then append /api.
// Also strip trailing /api if present to prevent /api/api. Supports both
// vite_api_url and VITE_API_URL environment variables.
const normalizeApiBase = (value) =>
  `${value.trim().replace(/\/+$/, '').replace(/\/api$/, '')}/api`;

const API_BASE = (() => {
  if (isDev) {
    return configuredApiBase ? normalizeApiBase(configuredApiBase) : DEV_API_BASE;
  }

  // Production must never point at localhost, even if it is misconfigured.
  if (configuredApiBase && !isLocalApiUrl(configuredApiBase)) {
    return normalizeApiBase(configuredApiBase);
  }

  return PRODUCTION_API_BASE;
})();

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

const isLoopbackHost = (hostname) => LOOPBACK_HOSTS.has(String(hostname || '').toLowerCase());

const apiOrigin = (() => {
  try {
    return new URL(API_BASE).origin;
  } catch {
    return '';
  }
})();

export function resolveAssetUrl(url) {
  if (typeof url !== 'string') return '';
  const value = url.trim();
  if (!value) return '';

  // Uploaded media is stored relative to the backend that serves the API.
  if (value.startsWith('/uploads/')) {
    return apiOrigin ? `${apiOrigin}${value}` : value;
  }

  // Absolute URLs saved from a local environment must never be requested by
  // a deployed page (mixed content / blocked loopback requests). Point them
  // at the configured backend origin instead.
  try {
    const parsed = new URL(value, window.location.origin);
    const isAbsolute = /^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('//');
    if (isAbsolute && isLoopbackHost(parsed.hostname) && apiOrigin && !isLocalApiUrl(API_BASE)) {
      return `${apiOrigin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    /* Not a URL: return it unchanged. */
  }

  return value;
}

export class ApiError extends Error {
  constructor(message, status, code, payload) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

const TOKEN_KEY = 'edu_token';
const USER_KEY = 'edu_user';

const readStorage = (storage, key) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (storage, key, value) => {
  try {
    if (value) storage.setItem(key, value);
    else storage.removeItem(key);
  } catch {
    /* Storage can be unavailable. */
  }
};

const removeStorage = (storage, key) => {
  try {
    storage.removeItem(key);
  } catch {
    /* Storage can be unavailable. */
  }
};

export function getStoredToken() {
  return (
    readStorage(window.localStorage, TOKEN_KEY) ||
    readStorage(window.sessionStorage, TOKEN_KEY) ||
    ''
  );
}

export function getStoredSessionStorage() {
  if (readStorage(window.localStorage, TOKEN_KEY)) return window.localStorage;
  if (readStorage(window.sessionStorage, TOKEN_KEY)) return window.sessionStorage;
  if (readStorage(window.localStorage, USER_KEY)) return window.localStorage;
  if (readStorage(window.sessionStorage, USER_KEY)) return window.sessionStorage;
  return null;
}

export function hasRememberedSession() {
  return Boolean(
    readStorage(window.localStorage, TOKEN_KEY) || readStorage(window.localStorage, USER_KEY)
  );
}

export function setStoredToken(token, remember = true) {
  const target = remember ? window.localStorage : window.sessionStorage;
  const other = remember ? window.sessionStorage : window.localStorage;
  writeStorage(target, TOKEN_KEY, token);
  removeStorage(other, TOKEN_KEY);
}

export function setStoredUser(user, remember) {
  const target =
    typeof remember === 'boolean'
      ? remember
        ? window.localStorage
        : window.sessionStorage
      : getStoredSessionStorage() || window.localStorage;
  const other = target === window.localStorage ? window.sessionStorage : window.localStorage;
  writeStorage(target, USER_KEY, user ? JSON.stringify(user) : '');
  removeStorage(other, USER_KEY);
}

export function clearStoredSession() {
  [window.localStorage, window.sessionStorage].forEach((storage) => {
    removeStorage(storage, TOKEN_KEY);
    removeStorage(storage, USER_KEY);
  });
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = false, signal, headers = {}, timeoutMs } = options;
  if (!API_BASE) {
    throw new ApiError(
      'The authentication service is not configured.',
      0,
      'API_NOT_CONFIGURED',
      null
    );
  }

  const token = getStoredToken();
  const requestHeaders = { Accept: 'application/json', ...headers };
  if (body !== undefined) requestHeaders['Content-Type'] = 'application/json';
  if (auth && token) requestHeaders.Authorization = `Bearer ${token}`;

  // Optional timeout so a stalled server can never leave a UI stuck in a
  // loading state forever. The abort reason is reported as a TIMEOUT error.
  let timeoutId = null;
  let timeoutController = null;
  if (!signal && Number.isFinite(timeoutMs) && timeoutMs > 0) {
    timeoutController = new AbortController();
    timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
  }

  try {
    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        method,
        credentials: 'include',
        headers: requestHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: signal || timeoutController?.signal,
      });
    } catch (error) {
      if (error.name === 'AbortError') {
        if (timeoutController?.signal.aborted) {
          throw new ApiError('The request timed out.', 0, 'TIMEOUT', null);
        }
        throw error;
      }
      throw new ApiError('Unable to reach the EduFanor server.', 0, 'NETWORK_ERROR', null);
    }

    let text;
    try {
      text = await response.text();
    } catch (error) {
      if (error.name === 'AbortError' && timeoutController?.signal.aborted) {
        throw new ApiError('The request timed out.', 0, 'TIMEOUT', null);
      }
      throw error;
    }
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { message: text };
      }
    }

    if (!response.ok) {
      if (response.status === 401 && auth && token) {
        window.dispatchEvent(new CustomEvent('edu:unauthorized', { detail: { token } }));
      }
      throw new ApiError(
        payload?.message || `Request failed with status ${response.status}`,
        response.status,
        payload?.code,
        payload
      );
    }

    return payload;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export { API_BASE };
