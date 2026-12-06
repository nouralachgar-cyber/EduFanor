/**
 * Controlled end-to-end verification of real, persistent daily-login
 * tracking against a running server and the real database.
 *
 * Uses an isolated throwaway test student (created at setup, deleted at
 * verify-restart). No real student records are altered: the only
 * fixture inserted directly is a "yesterday" daily_login for the test
 * student, standing in for a Day-B login that cannot happen naturally
 * during the test.
 *
 *   # terminal 1: $env:PORT=5100; node server.js        (in server/)
 *   node scripts/verifyDailyLogin.js setup
 *   # restart the server process
 *   node scripts/verifyDailyLogin.js verify-restart
 *
 * Optional: VERIFY_API_BASE (default http://127.0.0.1:5100/api).
 */
const path = require('path');
const os = require('os');
const fs = require('fs');
const crypto = require('crypto');
const assert = require('node:assert/strict');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ActivityEvent = require('../models/ActivityEvent');
const { recordDailyLogin, studentDayKey } = require('../services/dailyLoginService');

const API_BASE = (process.env.VERIFY_API_BASE || 'http://127.0.0.1:5100/api').replace(/\/+$/, '');
const STATE_FILE = path.join(os.tmpdir(), 'edufanor-daily-login-verify.json');
const DAY_MS = 24 * 60 * 60 * 1000;

function previousDayKey(dayKey) {
  const cursor = new Date(`${dayKey}T00:00:00.000Z`);
  return new Date(cursor.getTime() - DAY_MS).toISOString().slice(0, 10);
}

async function api(pathname, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${API_BASE}${pathname}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { message: text }; }
  return { status: response.status, json };
}

async function countForDay(userId, dayKey) {
  return ActivityEvent.countDocuments({ user: userId, type: 'daily_login', dayKey });
}

async function cleanup(userId) {
  if (!userId) return;
  await ActivityEvent.deleteMany({ user: userId });
  await User.deleteOne({ _id: userId });
  try { fs.unlinkSync(STATE_FILE); } catch { /* already gone */ }
}

async function setup() {
  const email = `daily-login-verify+${Date.now()}@example.invalid`;
  const password = `Verify!${crypto.randomBytes(9).toString('hex')}`;
  const user = await User.create({
    name: 'Daily Login Verify',
    email,
    password: await bcrypt.hash(password, 12),
    role: 'student',
    status: 'active',
    isEmailVerified: true,
  });
  const userId = user._id;
  fs.writeFileSync(STATE_FILE, JSON.stringify({ email, password, userId: String(userId) }));

  try {
    const today = studentDayKey(new Date());
    const yesterday = previousDayKey(today);

    // Failed login must record nothing.
    const failed = await api('/auth/login', { method: 'POST', body: { email, password: 'wrong-password' } });
    assert.equal(failed.status, 401, 'wrong password should be rejected');
    assert.equal(await countForDay(userId, today), 0, 'failed login must not record a login day');
    console.log('PASS failed login recorded nothing');

    // Unauthenticated daily-login must be rejected.
    const unauth = await api('/progress/daily-login', { method: 'POST', body: {} });
    assert.equal(unauth.status, 401, 'unauthenticated daily-login should be rejected');
    console.log('PASS unauthenticated daily-login rejected (401)');

    // Real login records today exactly once, with the Casablanca dayKey.
    const login = await api('/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(login.status, 200, `login failed: ${login.json?.message}`);
    const token = login.json.token;
    assert.ok(token, 'login should return a token');
    assert.equal(await countForDay(userId, today), 1, 'login should record today exactly once');
    const stored = await ActivityEvent.findOne({ user: userId, type: 'daily_login' }).lean();
    assert.equal(stored.dayKey, today, 'stored dayKey should be the Africa/Casablanca day');
    console.log(`PASS login recorded day ${today} in database (collection: ${ActivityEvent.collection.name})`);

    // Refresh / multi-tab simulation: concurrent logins + daily-login POSTs.
    await Promise.all([
      api('/auth/login', { method: 'POST', body: { email, password } }),
      api('/auth/login', { method: 'POST', body: { email, password } }),
      api('/progress/daily-login', { method: 'POST', body: {}, token }),
      api('/progress/daily-login', { method: 'POST', body: {}, token }),
      api('/progress/daily-login', { method: 'POST', body: {}, token }),
      api('/progress/daily-login', { method: 'POST', body: {}, token }),
      api('/progress/daily-login', { method: 'POST', body: {}, token }),
    ]);
    assert.equal(await countForDay(userId, today), 1, 'concurrent visits must not duplicate today');
    console.log('PASS concurrent logins/visits created no duplicate for today');

    // Day B fixture (isolated to the test student): yesterday via the
    // same service the endpoints use.
    const dayB = await recordDailyLogin(ActivityEvent, userId, yesterday);
    assert.equal(dayB.recorded, true, 'day B should be recorded');
    const dayBAgain = await recordDailyLogin(ActivityEvent, userId, yesterday);
    assert.equal(dayBAgain.recorded, false, 'day B repeat should be idempotent');
    assert.equal(await countForDay(userId, yesterday), 1);
    console.log(`PASS day B fixture recorded separately (${yesterday})`);

    // Calendar data endpoint returns both real dates for this student.
    const progress = await api('/progress/me', { token });
    assert.equal(progress.status, 200);
    const loginDates = progress.json.loginDates || [];
    assert.ok(loginDates.includes(today), `loginDates should include today (${loginDates})`);
    assert.ok(loginDates.includes(yesterday), `loginDates should include day B (${loginDates})`);
    console.log(`PASS /progress/me loginDates contains both days: ${loginDates.join(', ')}`);

    console.log(JSON.stringify({ phase: 'setup', ok: true, today, yesterday, stateFile: STATE_FILE }));
  } catch (error) {
    await cleanup(userId);
    throw error;
  }
}

async function verifyRestart() {
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  const { email, password } = state;
  const userId = new mongoose.Types.ObjectId(state.userId);
  const today = studentDayKey(new Date());
  const yesterday = previousDayKey(today);

  try {
    // Fresh login after the backend restart: same-day re-login must not
    // duplicate, and both previously stored days must still be served.
    const login = await api('/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(login.status, 200, `login after restart failed: ${login.json?.message}`);
    const token = login.json.token;

    // Restored-session trigger (/auth/me is called on every app load).
    const me = await api('/auth/me', { token });
    assert.equal(me.status, 200);

    const progress = await api('/progress/me', { token });
    assert.equal(progress.status, 200);
    const loginDates = progress.json.loginDates || [];
    assert.ok(loginDates.includes(today), `after restart loginDates missing today (${loginDates})`);
    assert.ok(loginDates.includes(yesterday), `after restart loginDates missing day B (${loginDates})`);
    assert.equal(await countForDay(userId, today), 1, 're-login after restart duplicated today');
    assert.equal(await countForDay(userId, yesterday), 1, 'day B record lost or duplicated');
    assert.equal(
      await ActivityEvent.countDocuments({ user: userId, type: 'daily_login' }),
      2,
      'test student should have exactly two daily_login records'
    );
    console.log('PASS after backend restart both days persisted, no duplicates:', loginDates.join(', '));
    console.log(JSON.stringify({ phase: 'verify-restart', ok: true, today, yesterday }));
  } finally {
    await cleanup(userId);
    console.log('PASS test student and its activity records cleaned up');
  }
}

async function main() {
  const phase = process.argv[2];
  if (!['setup', 'verify-restart'].includes(phase)) {
    throw new Error('Usage: node scripts/verifyDailyLogin.js setup|verify-restart');
  }
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not configured (server/.env).');
  await mongoose.connect(process.env.MONGO_URI);
  try {
    if (phase === 'setup') await setup();
    else await verifyRestart();
  } finally {
    await mongoose.disconnect();
  }
}

main()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error(`FAIL ${error.message}`);
    try { await mongoose.disconnect(); } catch { /* already disconnected */ }
    process.exit(1);
  });
