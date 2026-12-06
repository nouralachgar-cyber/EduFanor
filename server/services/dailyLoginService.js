const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Daily-login activity days.
 *
 * A "login day" is a UTC calendar day (YYYY-MM-DD). UTC is used on both
 * the server and the client so the recorded day, the calendar grid and
 * the streak calculation always agree, regardless of device timezone.
 * Each student has at most one `daily_login` ActivityEvent per UTC day;
 * recording is idempotent, so refreshing or revisiting the dashboard
 * never creates duplicate active days.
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

function dayRange(dayKey) {
  const start = new Date(`${dayKey}T00:00:00.000Z`);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

async function getLoginDates(ActivityEvent, userId) {
  const events = await ActivityEvent.find({ user: userId, type: 'daily_login' })
    .select('occurredAt')
    .sort({ occurredAt: 1 })
    .lean();
  const keys = new Set();
  (events || []).forEach((event) => {
    const key = utcDayKey(event?.occurredAt);
    if (key) keys.add(key);
  });
  return [...keys].sort();
}

async function recordDailyLogin(ActivityEvent, userId, dayKey = utcDayKey(new Date())) {
  if (!userId || !isValidDayKey(dayKey)) {
    throw new Error(`Invalid daily login day: ${dayKey}`);
  }
  const { start, end } = dayRange(dayKey);
  const existing = await ActivityEvent.findOne({
    user: userId,
    type: 'daily_login',
    occurredAt: { $gte: start, $lt: end },
  })
    .select('_id occurredAt')
    .lean();

  if (existing) {
    return { date: dayKey, recorded: false, loginDates: await getLoginDates(ActivityEvent, userId) };
  }

  // Noon UTC keeps the stored timestamp safely inside the intended day.
  await ActivityEvent.create({
    user: userId,
    type: 'daily_login',
    occurredAt: new Date(`${dayKey}T12:00:00.000Z`),
  });
  return { date: dayKey, recorded: true, loginDates: await getLoginDates(ActivityEvent, userId) };
}

function streakFromDayKeys(dayKeys, todayKey = utcDayKey(new Date())) {
  const keys = new Set(Array.from(dayKeys || []).filter(isValidDayKey));
  if (!keys.size || !isValidDayKey(todayKey)) return 0;
  let cursor = new Date(`${todayKey}T00:00:00.000Z`);
  if (!keys.has(todayKey)) cursor = new Date(cursor.getTime() - DAY_MS);
  let streak = 0;
  while (keys.has(utcDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return streak;
}

module.exports = { utcDayKey, isValidDayKey, dayRange, getLoginDates, recordDailyLogin, streakFromDayKeys };
