const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  utcDayKey,
  studentDayKey,
  isValidDayKey,
  recordDailyLogin,
  getLoginDates,
  streakFromDayKeys,
} = require('../services/dailyLoginService');

// Minimal in-memory stand-in with the same chainable query shape the
// service uses (find/findOne -> select/sort -> lean), plus an atomic
// findOneAndUpdate upsert mirroring MongoDB's behaviour under the
// partial unique index on { user, dayKey }: check-and-insert happens
// synchronously (no await in between), so concurrent callers cannot
// both insert.
function fakeActivityEvent() {
  const rows = [];
  let seq = 0;
  const matches = (row, filter) =>
    Object.entries(filter).every(([key, value]) => {
      if (key === 'occurredAt' && value && typeof value === 'object') {
        return row.occurredAt >= value.$gte && row.occurredAt < value.$lt;
      }
      if (value && typeof value === 'object' && '$exists' in value) {
        const exists = row[key] !== undefined && row[key] !== null;
        return value.$exists ? exists : !exists;
      }
      return String(row[key]) === String(value);
    });
  const query = (result) => ({
    select() { return this; },
    sort() { return this; },
    lean: async () => result,
  });
  return {
    rows,
    find: (filter) => query(rows.filter((row) => matches(row, filter))),
    findOne: (filter) => query(rows.find((row) => matches(row, filter)) || null),
    create: async (doc) => { rows.push({ ...doc }); return doc; },
    findOneAndUpdate: async (filter, update) => {
      const existing = rows.find((row) => matches(row, filter));
      if (existing) {
        return { value: existing, lastErrorObject: { updatedExisting: true, n: 1 }, ok: 1 };
      }
      seq += 1;
      const inserted = { _id: `row-${seq}`, ...update.$setOnInsert };
      rows.push(inserted);
      return { value: inserted, lastErrorObject: { upserted: inserted._id, n: 1 }, ok: 1 };
    },
  };
}

test('studentDayKey uses the Africa/Casablanca calendar day', () => {
  // July 2025: Casablanca is UTC+1 (stable offset, outside Ramadan).
  assert.equal(studentDayKey(new Date('2025-07-15T22:30:00.000Z')), '2025-07-15'); // 23:30 local
  assert.equal(studentDayKey(new Date('2025-07-15T23:30:00.000Z')), '2025-07-16'); // 00:30 next day local
  // Month/year boundary.
  assert.equal(studentDayKey(new Date('2025-12-31T22:30:00.000Z')), '2025-12-31');
  assert.equal(studentDayKey(new Date('2025-12-31T23:30:00.000Z')), '2026-01-01');
  assert.equal(studentDayKey('not-a-date'), null);
});

test('utcDayKey remains the UTC calendar day (legacy)', () => {
  assert.equal(utcDayKey(new Date('2026-12-06T23:30:00.000Z')), '2026-12-06');
  assert.equal(utcDayKey(new Date('2026-12-06T00:30:00.000Z')), '2026-12-06');
  assert.equal(isValidDayKey('2024-02-29'), true); // leap day
  assert.equal(isValidDayKey('2026-02-29'), false);
  assert.equal(isValidDayKey('2026-13-01'), false);
  assert.equal(isValidDayKey('06/12/2026'), false);
});

test('recording twice on the same day creates a single active day', async () => {
  const model = fakeActivityEvent();
  const first = await recordDailyLogin(model, 'student-a', '2026-12-06');
  const second = await recordDailyLogin(model, 'student-a', '2026-12-06');
  assert.equal(first.recorded, true);
  assert.equal(second.recorded, false);
  assert.deepEqual(second.loginDates, ['2026-12-06']);
  assert.equal(model.rows.length, 1);
  assert.equal(model.rows[0].dayKey, '2026-12-06');
});

test('concurrent recording for the same day creates exactly one record', async () => {
  const model = fakeActivityEvent();
  const results = await Promise.all(
    Array.from({ length: 5 }, () => recordDailyLogin(model, 'student-a', '2026-12-06'))
  );
  assert.equal(model.rows.length, 1);
  assert.equal(results.filter((result) => result.recorded).length, 1);
  results.forEach((result) => assert.deepEqual(result.loginDates, ['2026-12-06']));
});

test('a legacy row without dayKey covers its Casablanca day (no duplicate)', async () => {
  const model = fakeActivityEvent();
  // Legacy shape: noon UTC on the intended day, no dayKey field.
  model.rows.push({
    _id: 'legacy-1',
    user: 'student-a',
    type: 'daily_login',
    occurredAt: new Date('2025-07-15T12:00:00.000Z'),
  });
  const result = await recordDailyLogin(model, 'student-a', '2025-07-15');
  assert.equal(result.recorded, false);
  assert.equal(model.rows.length, 1);
  assert.deepEqual(await getLoginDates(model, 'student-a'), ['2025-07-15']);
  // The next Casablanca day still records separately.
  const nextDay = await recordDailyLogin(model, 'student-a', '2025-07-16');
  assert.equal(nextDay.recorded, true);
  assert.equal(model.rows.length, 2);
});

test('different students and different days stay separate', async () => {
  const model = fakeActivityEvent();
  await recordDailyLogin(model, 'student-a', '2026-12-05');
  await recordDailyLogin(model, 'student-a', '2026-12-06');
  const other = await recordDailyLogin(model, 'student-b', '2026-12-06');
  assert.equal(other.recorded, true);
  assert.deepEqual(other.loginDates, ['2026-12-06']);
  assert.equal(model.rows.length, 3);
});

test('streak counts consecutive verified days ending today or yesterday', () => {
  assert.equal(streakFromDayKeys(['2026-12-04', '2026-12-05', '2026-12-06'], '2026-12-06'), 3);
  assert.equal(streakFromDayKeys(['2026-12-04', '2026-12-05'], '2026-12-06'), 2);
  assert.equal(streakFromDayKeys(['2026-12-04', '2026-12-06'], '2026-12-06'), 1);
  assert.equal(streakFromDayKeys(['2026-12-01'], '2026-12-06'), 0);
  assert.equal(streakFromDayKeys([], '2026-12-06'), 0);
});
