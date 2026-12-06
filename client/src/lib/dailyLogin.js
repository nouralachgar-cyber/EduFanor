import { apiRequest, getStoredToken } from './api';

let pendingPromise = null;
let pendingFor = null;

/**
 * Records today's student visit on the server (one record per
 * Africa/Casablanca day, guaranteed by a database unique index).
 * Concurrent calls for the same student share one in-flight request, so
 * React StrictMode double-effects and dashboard remounts cannot create
 * duplicate requests; the server additionally dedupes by day.
 * Resolves to null when signed out or the request fails — the calendar
 * then simply shows the dates already returned by /progress/me.
 */
export function recordDailyLogin(userId = '') {
  if (!getStoredToken()) return Promise.resolve(null);
  const key = String(userId || 'current-student');
  if (pendingPromise && pendingFor === key) return pendingPromise;

  pendingFor = key;
  pendingPromise = apiRequest('/progress/daily-login', {
    method: 'POST',
    body: {},
    auth: true,
  })
    .catch(() => null)
    .finally(() => {
      if (pendingFor === key) {
        pendingPromise = null;
        pendingFor = null;
      }
    });
  return pendingPromise;
}
