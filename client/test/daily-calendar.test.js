import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthGrid,
  daysSinceDayKey,
  latestDayKey,
  shiftMonth,
  streakFromDayKeys,
  studentDayKey,
  tifaMoodForLastVisit,
  utcDayKey,
} from '../src/lib/calendar.js';

test('leap-year February has 29 aligned days', () => {
  const feb2024 = buildMonthGrid(2024, 1);
  assert.equal(feb2024.daysInMonth, 29);
  assert.equal(feb2024.cells.filter(Boolean).length, 29);
  assert.equal(feb2024.cells.find((cell) => cell?.day === 29).dayKey, '2024-02-29');
  assert.equal(buildMonthGrid(2026, 1).daysInMonth, 28); // non-leap February
});

test('weekday placement matches the real first day of the month', () => {
  const dec2026 = buildMonthGrid(2026, 11); // 1 Dec 2026 is a Tuesday (UTC day 2)
  assert.equal(dec2026.leadingBlanks, 2);
  assert.equal(dec2026.cells[2].day, 1);
  assert.equal(dec2026.cells[2].dayKey, '2026-12-01');
  const nov2026 = buildMonthGrid(2026, 10); // 1 Nov 2026 is a Sunday (UTC day 0)
  assert.equal(nov2026.leadingBlanks, 0);
  assert.equal(nov2026.cells[0].day, 1);
});

test('month navigation crosses year boundaries', () => {
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, monthIndex: 11 });
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, monthIndex: 0 });
});

test('TIFA mood follows days since the last recorded visit', () => {
  const today = '2026-12-06';
  assert.deepEqual(tifaMoodForLastVisit(['2026-12-06'], today), { mood: 'happy', daysInactive: 0, lastVisit: '2026-12-06' });
  assert.equal(tifaMoodForLastVisit(['2026-12-05'], today).mood, 'happy');
  assert.equal(tifaMoodForLastVisit(['2026-12-04', '2026-12-02'], today).mood, 'sleepy');
  // 2–6 day gaps rest quietly; the gentle crying artwork is reserved for 7+ days.
  assert.equal(tifaMoodForLastVisit(['2026-12-01'], today).mood, 'sleepy');
  assert.equal(tifaMoodForLastVisit(['2026-11-30'], today).mood, 'sleepy');
  assert.equal(tifaMoodForLastVisit(['2026-11-29'], today).mood, 'sleepy'); // long absence: resting, never crying
  // Today already recorded (dashboard records on mount): mood reflects the gap since the previous visit.
  assert.equal(tifaMoodForLastVisit(['2026-12-01', '2026-12-06'], today).mood, 'sleepy');
  assert.equal(tifaMoodForLastVisit(['2026-11-28', '2026-12-06'], today).mood, 'sleepy'); // long absence: resting, never crying
  assert.equal(tifaMoodForLastVisit(['2026-12-05', '2026-12-06'], today).mood, 'happy');
  assert.equal(tifaMoodForLastVisit(['2026-12-03', '2026-12-06'], today).mood, 'sleepy');
  assert.equal(tifaMoodForLastVisit([], today).mood, 'sleepy');
  assert.equal(latestDayKey(['2026-12-09', '2026-12-05'], today), '2026-12-05'); // future ignored
  assert.equal(daysSinceDayKey('2026-12-01', today), 5);
});

test('streak is computed only from recorded day keys', () => {
  assert.equal(streakFromDayKeys(['2026-12-05', '2026-12-06'], '2026-12-06'), 2);
  assert.equal(streakFromDayKeys(['2026-12-04', '2026-12-06'], '2026-12-06'), 1);
  assert.equal(streakFromDayKeys([], '2026-12-06'), 0);
  assert.equal(utcDayKey(new Date('2026-12-06T12:00:00.000Z')), '2026-12-06');
});

test('studentDayKey uses the Africa/Casablanca calendar day', () => {
  // July 2025: Casablanca is UTC+1 (stable offset, outside Ramadan).
  assert.equal(studentDayKey(new Date('2025-07-15T22:30:00.000Z')), '2025-07-15'); // 23:30 local
  assert.equal(studentDayKey(new Date('2025-07-15T23:30:00.000Z')), '2025-07-16'); // 00:30 next day local
  assert.equal(studentDayKey(new Date('2025-12-31T23:30:00.000Z')), '2026-01-01'); // year boundary
  assert.equal(studentDayKey('not-a-date'), null);
});
