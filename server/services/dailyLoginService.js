const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Daily-login activity days.
 *
 * A "login day" is a calendar day (YYYY-MM-DD) in the student's timezone,
 * Africa/Casablanca. The same IANA timezone is used on the server and the
 * client, so the recorded day, the calendar grid and the streak always
 * agree — including around midnight, month/year boundaries and Morocco's
 * Ramadan clock changes (handled by the platform tzdata via Intl).
 *
 * Each student has at most one `daily_login` ActivityEvent per day. This
 * is guaranteed at the database level by a partial unique index on
 * { user, dayKey } (see models/ActivityEvent.js) and the write below is a
 * single atomic upsert, so concurrent requests (refresh, multiple tabs,
 * StrictMode double-effects) can never create duplicate days.
 */
const STUDENT_TIME_ZONE = 'Africa/Casablanca';

const studentDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: STUDENT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Calendar-day key (YYYY-MM-DD) of an instant in Africa/Casablanca. */
function studentDayKey(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return null;
  const parts = {};
  studentDayFormatter.formatToParts(value).forEach((part) => {
    parts[part.type] = part.value;
  });
  if (!parts.year || !parts.month || !parts.day) return utcDayKey(value);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * @deprecated UTC calendar-day key. Kept for legacy callers/tests; new
 * daily-login code must use studentDayKey() (Africa/Casablanca).
 */
function utcDayKey(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString().slice(0, 10);
}

function isValidDayKey(value) {
  if (typeof value !== 'string' || !DAY_KEY_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && utcDayKey(parsed) === value;
}

/** UTC bounds of an abstract YYYY-MM-DD day (legacy helper). */
function dayRange(dayKey) {
  const start = new Date(`${dayKey}T00:00:00.000Z`);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

async function getLoginDates(ActivityEvent, userId) {
  const events = await ActivityEvent.find({ user: userId, type: 'daily_login' })
    .select('dayKey occurredAt')
    .sort({ occurredAt: 1 })
    .lean();
  const keys = new Set();
  (events || []).forEach((event) => {
    // Prefer the stored date-only dayKey; fall back to deriving the
    // Africa/Casablanca day from occurredAt for legacy rows that predate
    // the dayKey field (see scripts/backfillDailyLoginDayKey.js).
    const key = isValidDayKey(event?.dayKey) ? event.dayKey : studentDayKey(event?.occurredAt);
    if (key) keys.add(key);
  });
  return [...keys].sort();
}

async function recordDailyLogin(ActivityEvent, userId, dayKey = studentDayKey(new Date())) {
  if (!userId || !isValidDayKey(dayKey)) {
    throw new Error(`Invalid daily login day: ${dayKey}`);
  }

  const existing = await ActivityEvent.findOne({ user: userId, type: 'daily_login', dayKey })
    .select('_id')
    .lean();
  if (existing) {
    return { date: dayKey, recorded: false, loginDates: await getLoginDates(ActivityEvent, userId) };
  }

  // Legacy rows written before the dayKey field existed: if one already
  // covers this Casablanca day, do not create a second record. The
  // backfill script assigns dayKey to these rows and removes duplicates.
  const legacy = await ActivityEvent.find({
    user: userId,
    type: 'daily_login',
    dayKey: { $exists: false },
  })
    .select('occurredAt')
    .lean();
  if ((legacy || []).some((event) => studentDayKey(event?.occurredAt) === dayKey)) {
    return { date: dayKey, recorded: false, loginDates: await getLoginDates(ActivityEvent, userId) };
  }

  // Noon UTC is safely inside the intended Casablanca day (offset 0/+1).
  const occurredAt = new Date(`${dayKey}T12:00:00.000Z`);
  let result;
  try {
    result = await ActivityEvent.findOneAndUpdate(
      { user: userId, type: 'daily_login', dayKey },
      { $setOnInsert: { user: userId, type: 'daily_login', dayKey, occurredAt } },
      { upsert: true, new: true, setDefaultsOnInsert: true, includeResultMetadata: true }
    );
  } catch (error) {
    // Lost a concurrent race against the partial unique index.
    if (error && error.code === 11000) {
      return { date: dayKey, recorded: false, loginDates: await getLoginDates(ActivityEvent, userId) };
    }
    throw error;
  }

  const hasMetadata =
    result && typeof result === 'object' && 'lastErrorObject' in result && result.lastErrorObject;
  const recorded = hasMetadata ? Boolean(result.lastErrorObject.upserted) : true;
  return { date: dayKey, recorded, loginDates: await getLoginDates(ActivityEvent, userId) };
}

function streakFromDayKeys(dayKeys, todayKey = studentDayKey(new Date())) {
  const keys = new Set(Array.from(dayKeys || []).filter(isValidDayKey));
  if (!keys.size || !isValidDayKey(todayKey)) return 0;
  // Abstract calendar arithmetic on YYYY-MM-DD keys: timezone-independent.
  let cursor = new Date(`${todayKey}T00:00:00.000Z`);
  if (!keys.has(todayKey)) cursor = new Date(cursor.getTime() - DAY_MS);
  let streak = 0;
  while (keys.has(utcDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return streak;
}

module.exports = {
  STUDENT_TIME_ZONE,
  studentDayKey,
  casablancaDayKey: studentDayKey,
  utcDayKey,
  isValidDayKey,
  dayRange,
  getLoginDates,
  recordDailyLogin,
  streakFromDayKeys,
};
