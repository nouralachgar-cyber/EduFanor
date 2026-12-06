import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createTifaController,
  TIFA_CONFIG,
  TIFA_EVENTS,
} from '../src/lib/tifaState.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const T0 = Date.parse('2026-12-06T10:00:00.000Z');

function freshController(studentId = 'student-a', at = T0) {
  const controller = createTifaController();
  controller.identify(studentId, at);
  return controller;
}

test('successful authentication and dashboard visit make TIFA happy', () => {
  const controller = freshController();
  let state = controller.handle({ kind: TIFA_EVENTS.AUTH_SUCCESS, at: T0 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.presentToday');

  state = controller.handle({ kind: TIFA_EVENTS.DASHBOARD_VISIT, at: T0 + 1000, detail: { daysInactive: 4 } });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.welcomeBack');
});

test('opening a lesson shows the studying message and a longer inactivity threshold', () => {
  const controller = freshController();
  let state = controller.handle({ kind: TIFA_EVENTS.LESSON_OPENED, at: T0 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.studying');
  assert.equal(state.context, 'lesson');

  // At the default threshold she is still awake while reading a lesson...
  state = controller.tick(T0 + TIFA_CONFIG.inactivityMs + 1000);
  assert.equal(state.mood, 'happy');
  // ...and only sleeps after the longer lesson threshold.
  state = controller.tick(T0 + TIFA_CONFIG.lessonInactivityMs + 1000);
  assert.equal(state.mood, 'sleeping');
  assert.equal(state.messageKey, 'tifa.messages.sleepy');
});

test('lesson completion and quiz pass celebrate; plain submission is gentle', () => {
  const controller = freshController();
  let state = controller.handle({ kind: TIFA_EVENTS.LESSON_COMPLETED, at: T0 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.lessonCompleted');
  assert.equal(state.celebrating, true);

  state = controller.tick(T0 + TIFA_CONFIG.celebrationHoldMs + 1);
  assert.equal(state.celebrating, false);
  assert.equal(state.mood, 'happy');

  state = controller.handle({ kind: TIFA_EVENTS.QUIZ_STARTED, at: T0 + 10000 });
  assert.equal(state.messageKey, 'tifa.messages.quizStarted');
  assert.equal(state.context, 'quiz');

  state = controller.handle({ kind: TIFA_EVENTS.QUIZ_PASSED, at: T0 + 20000 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.quizPassed');
  assert.equal(state.celebrating, true);

  state = controller.handle({ kind: TIFA_EVENTS.QUIZ_SUBMITTED, at: T0 + 30000 });
  assert.equal(state.mood, 'happy'); // never crying for a quiz result
  assert.equal(state.messageKey, 'tifa.messages.quizTryAgain');
  assert.equal(state.celebrating, false);
});

test('achievement earned celebrates with its own message', () => {
  const controller = freshController();
  const state = controller.handle({ kind: TIFA_EVENTS.ACHIEVEMENT_EARNED, at: T0 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.achievement');
  assert.equal(state.celebrating, true);
});

test('inactivity sleeps, activity wakes with a welcome, hidden tabs never sleep', () => {
  const controller = freshController();
  controller.handle({ kind: TIFA_EVENTS.AUTH_SUCCESS, at: T0 });

  let state = controller.tick(T0 + TIFA_CONFIG.inactivityMs - 1);
  assert.equal(state.mood, 'happy');

  // A hidden tab does not count as student inactivity.
  state = controller.tick(T0 + TIFA_CONFIG.inactivityMs + 60000, { hidden: true });
  assert.equal(state.mood, 'happy');

  state = controller.tick(T0 + TIFA_CONFIG.inactivityMs + 1000);
  assert.equal(state.mood, 'sleeping');

  state = controller.handle({ kind: TIFA_EVENTS.ACTIVITY, at: T0 + TIFA_CONFIG.inactivityMs + 2000 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.welcomeBack');
});

test('"rest together" sleeps stickily and never cries; no event produces crying', () => {
  const controller = freshController();
  // No real application event may produce crying.
  const kinds = [
    TIFA_EVENTS.AUTH_SUCCESS,
    TIFA_EVENTS.SESSION_RESTORED,
    TIFA_EVENTS.LESSON_OPENED,
    TIFA_EVENTS.LESSON_COMPLETED,
    TIFA_EVENTS.QUIZ_STARTED,
    TIFA_EVENTS.QUIZ_PASSED,
    TIFA_EVENTS.QUIZ_SUBMITTED,
    TIFA_EVENTS.ACHIEVEMENT_EARNED,
    TIFA_EVENTS.HELLO,
    TIFA_EVENTS.ACTIVITY,
    // REST is covered separately below (asserted sleeping, never crying).
  ];
  kinds.forEach((kind, index) => {
    const state = controller.handle({ kind, at: T0 + index * 1000, detail: { daysInactive: 30 } });
    assert.notEqual(state.mood, 'crying', `${kind} must never make TIFA cry`);
  });
  // Even a 30-day absence is a happy welcome, never shame.
  const welcome = controller.handle({
    kind: TIFA_EVENTS.DASHBOARD_VISIT,
    at: T0 + DAY_MS,
    detail: { daysInactive: 30 },
  });
  assert.equal(welcome.mood, 'happy');

  // "Rest together" → sleeping (/tifa2.png) with sticky manual rest.
  let state = controller.handle({ kind: TIFA_EVENTS.REST, at: T0 + DAY_MS + 1000 });
  assert.equal(state.mood, 'sleeping');
  assert.equal(state.messageKey, 'tifa.messages.restMode');
  assert.equal(state.manualRest, true);
  // Ordinary interaction and inactivity ticks must not override it.
  state = controller.handle({ kind: TIFA_EVENTS.ACTIVITY, at: T0 + DAY_MS + 2000 });
  assert.equal(state.mood, 'sleeping');
  state = controller.tick(T0 + DAY_MS + 1000 + TIFA_CONFIG.inactivityMs * 10);
  assert.equal(state.mood, 'sleeping');
  assert.equal(state.manualRest, true);
  // A dashboard visit while resting does not wake her either.
  state = controller.handle({
    kind: TIFA_EVENTS.DASHBOARD_VISIT,
    at: T0 + DAY_MS + 3000,
    detail: { daysInactive: 0 },
  });
  assert.equal(state.mood, 'sleeping');
  // Nor does a silent session restore (refresh) — rest persists.
  state = controller.handle({ kind: TIFA_EVENTS.SESSION_RESTORED, at: T0 + DAY_MS + 3500 });
  assert.equal(state.mood, 'sleeping');
  assert.equal(state.manualRest, true);
  // Another explicit TIFA action ends rest correctly.
  state = controller.handle({ kind: TIFA_EVENTS.HELLO, at: T0 + DAY_MS + 4000 });
  assert.equal(state.mood, 'happy');
  assert.equal(state.manualRest, false);
});

test('manual rest is restored on identify (refresh persistence)', () => {
  const controller = freshController('student-a');
  const state = controller.identify('student-a', T0 + 5000, { manualRest: true });
  assert.equal(state.mood, 'sleeping');
  assert.equal(state.messageKey, 'tifa.messages.restMode');
  assert.equal(state.manualRest, true);
  // A different student does not inherit the rest mode.
  const other = controller.identify('student-b', T0 + 6000);
  assert.equal(other.mood, 'happy');
  assert.equal(other.manualRest, false);
});

test('switching students leaks no state', () => {
  const controller = freshController('student-a');
  controller.handle({ kind: TIFA_EVENTS.LESSON_COMPLETED, at: T0 });
  controller.handle({ kind: TIFA_EVENTS.REST, at: T0 + 1000 });

  const state = controller.identify('student-b', T0 + 2000);
  assert.equal(state.studentId, 'student-b');
  assert.equal(state.mood, 'happy');
  assert.equal(state.messageKey, 'tifa.messages.welcomeBack');
  assert.equal(state.celebrating, false);
  assert.equal(state.eventKind, null);
  assert.equal(state.lastActivityAt, T0 + 2000);

  // Reset (logout) also clears everything.
  const cleared = controller.reset();
  assert.equal(cleared.studentId, '');
  assert.equal(cleared.mood, 'happy');
});

test('dashboard visit is deduped within the same student day', () => {
  const controller = freshController();
  const first = controller.handle({
    kind: TIFA_EVENTS.DASHBOARD_VISIT,
    at: T0,
    detail: { daysInactive: 3 },
  });
  assert.equal(first.messageKey, 'tifa.messages.welcomeBack');

  const again = controller.handle({
    kind: TIFA_EVENTS.DASHBOARD_VISIT,
    at: T0 + 3600000,
    detail: { daysInactive: 0 },
  });
  assert.equal(again.messageKey, 'tifa.messages.welcomeBack'); // unchanged, no flicker

  const nextDay = controller.handle({
    kind: TIFA_EVENTS.DASHBOARD_VISIT,
    at: T0 + DAY_MS,
    detail: { daysInactive: 0 },
  });
  assert.equal(nextDay.messageKey, 'tifa.messages.presentToday');
});

test('hello cycles friendly messages', () => {
  const controller = freshController();
  const seen = [];
  for (let index = 0; index < 4; index += 1) {
    const state = controller.handle({ kind: TIFA_EVENTS.HELLO, at: T0 + index * 1000 });
    assert.equal(state.mood, 'happy');
    seen.push(state.messageKey);
  }
  assert.deepEqual(seen, [
    'tifa.messages.hello',
    'tifa.messages.keepGoing',
    'tifa.messages.welcomeBack',
    'tifa.messages.hello',
  ]);
});
