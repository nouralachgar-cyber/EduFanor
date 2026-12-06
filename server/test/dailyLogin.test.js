const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  utcDayKey,
  isValidDayKey,
  recordDailyLogin,
  streakFromDayKeys,
} = require('../services/dailyLoginService');

// Minimal in-memory stand-in with the same chainable query shape the
// service uses (find/findOne -> select/sort -> lean, plus create).
function fakeActivityEvent() {
  const rows = [];
  const matches = (row, filter) =>
    Object.entries(filter).every(([key, value]) => {
      if (key === 'occurredAt' && value && typeof value === 'object') {
        return row.occurredAt >= value.$gte && row.occurredAt < value.$lt;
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
  };
}

test('utcDayKey uses the UTC calendar day', () => {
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
