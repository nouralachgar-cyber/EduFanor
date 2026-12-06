const DAY_MS = 24 * 60 * 60 * 1000;

/** Student timezone for daily-login days; mirrors the server exactly. */
export const STUDENT_TIME_ZONE = 'Africa/Casablanca';

const studentDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: STUDENT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Calendar-day key (YYYY-MM-DD) of an instant in Africa/Casablanca.
 * This is the "today" used by the Daily Activity calendar and matches
 * the dayKey stored by the server for verified logins.
 */
export function studentDayKey(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return null;
  try {
    const parts = {};
    studentDayFormatter.formatToParts(value).forEach((part) => {
      parts[part.type] = part.value;
    });
    if (parts.year && parts.month && parts.day) {
      return `${parts.year}-${parts.month}-${parts.day}`;
    }
  } catch {
    /* Fall through to the UTC key below. */
  }
  return utcDayKey(value);
}

/** UTC calendar-day key (YYYY-MM-DD). Used only to build abstract day keys. */
export function utcDayKey(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString().slice(0, 10);
}

export function isValidDayKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && utcDayKey(parsed) === value;
}

/**
 * Builds one calendar month grid (Sunday-first).
 * `cells` always starts on a Sunday and is padded to whole weeks, so
 * months starting on any weekday — and leap-year Februaries — align.
 */
export function buildMonthGrid(year, monthIndex) {
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const leadingBlanks = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const cells = [];
  for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      dayKey: utcDayKey(new Date(Date.UTC(year, monthIndex, day))),
    });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return { year, monthIndex, daysInMonth, leadingBlanks, cells };
}

export function shiftMonth(year, monthIndex, delta) {
  const shifted = new Date(Date.UTC(year, monthIndex + delta, 1));
  return { year: shifted.getUTCFullYear(), monthIndex: shifted.getUTCMonth() };
}

/** Consecutive active days ending today (or yesterday, before today's visit). */
export function streakFromDayKeys(dayKeys, todayKey = studentDayKey(new Date())) {
  const keys = new Set(Array.from(dayKeys || []).filter(isValidDayKey));
  if (!keys.size || !todayKey) return 0;
  let cursor = new Date(`${todayKey}T00:00:00.000Z`);
  if (!keys.has(todayKey)) cursor = new Date(cursor.getTime() - DAY_MS);
  let streak = 0;
  while (keys.has(utcDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return streak;
}

/** Most recent valid day key on or before `todayKey`, or null. */
export function latestDayKey(dayKeys, todayKey = studentDayKey(new Date())) {
  const valid = Array.from(dayKeys || []).filter((key) => isValidDayKey(key) && key <= todayKey);
  return valid.length ? valid.sort()[valid.length - 1] : null;
}

/** Whole days between two day keys (todayKey − dayKey), or null if invalid. */
export function daysSinceDayKey(dayKey, todayKey = studentDayKey(new Date())) {
  if (!isValidDayKey(dayKey) || !isValidDayKey(todayKey)) return null;
  const diff = Date.parse(`${todayKey}T00:00:00.000Z`) - Date.parse(`${dayKey}T00:00:00.000Z`);
  return Math.round(diff / DAY_MS);
}

/**
 * Visit-gap info from real login history. The dashboard records today's
 * visit before reading dates back, so when today is already recorded the
 * gap is measured since the previous visit; otherwise it falls back to
 * days since the latest recorded visit.
 *
 * TIFA never shows the crying artwork because of an absence — long gaps
 * simply mean she was resting (sleepy), with warm, non-judgmental copy.
 * Crying is reserved for the student's own optional comfort interaction
 * (see lib/tifaState.js). Live mood is owned by the TIFA controller;
 * this helper only supplies the gap used for the welcome message.
 */
export function tifaMoodForLastVisit(dayKeys, todayKey = studentDayKey(new Date())) {
  const valid = Array.from(dayKeys || []).filter((key) => isValidDayKey(key) && key <= todayKey);
  if (!valid.length) return { mood: 'sleepy', daysInactive: null, lastVisit: null };

  if (valid.includes(todayKey)) {
    const prior = latestDayKey(valid.filter((key) => key < todayKey), todayKey);
    if (!prior) return { mood: 'happy', daysInactive: 0, lastVisit: todayKey };
    const gap = daysSinceDayKey(prior, todayKey);
    const mood = gap <= 1 ? 'happy' : 'sleepy';
    return { mood, daysInactive: gap, lastVisit: prior };
  }

  const lastVisit = latestDayKey(valid, todayKey);
  const daysInactive = daysSinceDayKey(lastVisit, todayKey);
  const mood = daysInactive <= 1 ? 'happy' : 'sleepy';
  return { mood, daysInactive, lastVisit };
}

/** Groups real server activity events by their Africa/Casablanca day for the detail line. */
export function eventsByStudentDay(events = []) {
  const byDay = new Map();
  (events || []).forEach((event) => {
    if (event?.type === 'daily_login') return;
    const key = studentDayKey(event?.occurredAt);
    if (!key) return;
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(event);
  });
  return byDay;
}

/** @deprecated Renamed to eventsByStudentDay (Africa/Casablanca grouping). */
export const eventsByUtcDay = eventsByStudentDay;
