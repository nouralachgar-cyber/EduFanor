import { studentDayKey } from './calendar.js';

/**
 * TIFA — centralized emotional state machine.
 *
 * One controller owns TIFA's state for the whole app. Real application
 * events are dispatched as window CustomEvents (`edu:tifa`) via
 * emitTifaEvent() from the places where those events actually happen
 * (auth, lesson open/complete, quiz start/result, achievement), and the
 * TifaProvider translates them through this controller. The controller
 * itself is framework-free and DOM-free so it can be unit-tested.
 *
 * States (exact original artwork in TifaPet):
 *   happy    → /tifa1.png — login, studying, completions, quiz success
 *   sleeping → /tifa2.png — inactivity, or the student's own "rest
 *              together" action (manualRest below). Never shame.
 *   crying   → /tifa3.png — legacy/fallback only; no application event
 *              produces it (never failed quizzes, missed days, short
 *              streaks, or incomplete lessons).
 *
 * manualRest: when the student clicks "Rest together", TIFA sleeps and
 * stays asleep — plain activity and inactivity ticks must not override
 * her. Only another explicit TIFA action (hello, a real app milestone)
 * or a student switch ends manual rest.
 */
export const TIFA_STATES = {
  HAPPY: 'happy',
  SLEEPING: 'sleeping',
  CRYING: 'crying',
};

/** Single place to tune all timing. Lesson/quiz contexts get longer
 *  thresholds so reading/thinking without input is not "inactive";
 *  scrolling counts as activity in the provider on top of this. */
export const TIFA_CONFIG = {
  inactivityMs: 120000, // 2 min without interaction
  lessonInactivityMs: 300000, // 5 min while reading a lesson
  quizInactivityMs: 300000, // 5 min while answering a quiz
  celebrationHoldMs: 6000,
  helloHoldMs: 4000,
  tickMs: 1000, // provider check interval
};

export const TIFA_EVENT_NAME = 'edu:tifa';

export const TIFA_EVENTS = {
  AUTH_SUCCESS: 'auth-success',
  SESSION_RESTORED: 'session-restored',
  DASHBOARD_VISIT: 'dashboard-visit',
  LESSON_OPENED: 'lesson-opened',
  LESSON_COMPLETED: 'lesson-completed',
  QUIZ_STARTED: 'quiz-started',
  QUIZ_PASSED: 'quiz-passed',
  QUIZ_SUBMITTED: 'quiz-submitted',
  ACHIEVEMENT_EARNED: 'achievement-earned',
  HELLO: 'hello',
  REST: 'rest',
  ACTIVITY: 'user-active',
  NAVIGATION: 'navigation',
};

const HELLO_MESSAGE_KEYS = [
  'tifa.messages.hello',
  'tifa.messages.keepGoing',
  'tifa.messages.welcomeBack',
];

const CELEBRATION_KINDS = new Set([
  TIFA_EVENTS.LESSON_COMPLETED,
  TIFA_EVENTS.QUIZ_PASSED,
  TIFA_EVENTS.ACHIEVEMENT_EARNED,
]);

// Events that count as "last meaningful event" for the per-student
// persisted timestamp. This timestamp is ONLY used to pick a welcome
// message on the next session; it is never proof of a login.
export const TIFA_MEANINGFUL_KINDS = new Set([
  TIFA_EVENTS.AUTH_SUCCESS,
  TIFA_EVENTS.SESSION_RESTORED,
  TIFA_EVENTS.LESSON_COMPLETED,
  TIFA_EVENTS.QUIZ_PASSED,
  TIFA_EVENTS.QUIZ_SUBMITTED,
  TIFA_EVENTS.ACHIEVEMENT_EARNED,
]);

/** Dispatch a real application event to TIFA (no-op outside a browser). */
export function emitTifaEvent(kind, detail = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(TIFA_EVENT_NAME, { detail: { kind, ...detail } })
  );
}

function freshState(studentId = '') {
  return {
    studentId,
    mood: TIFA_STATES.HAPPY,
    eventKind: null,
    messageKey: 'tifa.messages.welcomeBack',
    celebrating: false,
    context: 'default',
    helloIndex: -1,
    lastActivityAt: 0,
    holdUntil: 0,
    dashboardDayKey: null,
    manualRest: false,
  };
}

export function createTifaController(config = TIFA_CONFIG) {
  let state = freshState('');

  const thresholdFor = (context) =>
    context === 'lesson'
      ? config.lessonInactivityMs
      : context === 'quiz'
        ? config.quizInactivityMs
        : config.inactivityMs;

  const snapshot = () => ({ ...state });

  function markActivity(at) {
    state.lastActivityAt = at;
    // Manually selected rest is sticky: ordinary interaction must not
    // wake her or flip her back to happy/crying.
    if (state.manualRest) return;
    if (state.mood === TIFA_STATES.SLEEPING) {
      // Returning after inactivity: warm welcome back, never a scolding.
      state.mood = TIFA_STATES.HAPPY;
      state.eventKind = TIFA_EVENTS.ACTIVITY;
      state.messageKey = 'tifa.messages.welcomeBack';
      state.celebrating = false;
    }
    // While manually resting, plain activity does not wake her.
  }

  function setHappy(at, kind, messageKey, { context, holdMs = 0, celebrating = false } = {}) {
    state.manualRest = false;
    state.mood = TIFA_STATES.HAPPY;
    state.eventKind = kind;
    state.messageKey = messageKey;
    state.celebrating = celebrating;
    if (context) state.context = context;
    state.holdUntil = holdMs > 0 ? at + holdMs : 0;
    state.lastActivityAt = at;
  }

  /** Reset all state for a newly identified student (no leakage between accounts). */
  function identify(studentId, at = Date.now(), { welcomeMessageKey, manualRest = false } = {}) {
    state = freshState(String(studentId || ''));
    state.lastActivityAt = at;
    if (manualRest) {
      // Rest mode chosen by this student in a previous session (persisted
      // per student by the provider) survives refresh/reload.
      state.mood = TIFA_STATES.SLEEPING;
      state.eventKind = TIFA_EVENTS.REST;
      state.messageKey = 'tifa.messages.restMode';
      state.manualRest = true;
    } else if (welcomeMessageKey) {
      state.messageKey = welcomeMessageKey;
    }
    return snapshot();
  }

  function reset() {
    state = freshState('');
    return snapshot();
  }

  /**
   * Handle one real application event: { kind, at?, detail? }.
   * Returns the updated snapshot.
   */
  function handle(event = {}) {
    const kind = event.kind;
    const at = Number.isFinite(event.at) ? event.at : Date.now();
    const detail = event.detail || {};

    switch (kind) {
      case TIFA_EVENTS.AUTH_SUCCESS:
        setHappy(at, kind, 'tifa.messages.presentToday');
        break;
      case TIFA_EVENTS.SESSION_RESTORED:
        // Silent Remember-Me restore must not undo a manually selected
        // rest mode (it survives refresh). An explicit fresh login
        // (auth-success above) still greets happily and clears it.
        if (state.manualRest) {
          markActivity(at);
        } else {
          setHappy(at, kind, detail.returning ? 'tifa.messages.welcomeBack' : 'tifa.messages.presentToday');
        }
        break;
      case TIFA_EVENTS.DASHBOARD_VISIT: {
        const today = studentDayKey(new Date(at));
        markActivity(at);
        if (
          !state.manualRest &&
          (state.dashboardDayKey !== today || state.mood === TIFA_STATES.SLEEPING)
        ) {
          state.dashboardDayKey = today;
          const gap = detail.daysInactive;
          setHappy(
            at,
            kind,
            Number.isFinite(gap) && gap > 0 ? 'tifa.messages.welcomeBack' : 'tifa.messages.presentToday'
          );
        }
        break;
      }
      case TIFA_EVENTS.LESSON_OPENED:
        setHappy(at, kind, 'tifa.messages.studying', { context: 'lesson' });
        break;
      case TIFA_EVENTS.LESSON_COMPLETED:
        setHappy(at, kind, 'tifa.messages.lessonCompleted', {
          celebrating: true,
          holdMs: config.celebrationHoldMs,
        });
        break;
      case TIFA_EVENTS.QUIZ_STARTED:
        setHappy(at, kind, 'tifa.messages.quizStarted', { context: 'quiz' });
        break;
      case TIFA_EVENTS.QUIZ_PASSED:
        setHappy(at, kind, 'tifa.messages.quizPassed', {
          celebrating: true,
          holdMs: config.celebrationHoldMs,
        });
        break;
      case TIFA_EVENTS.QUIZ_SUBMITTED:
        // Result received but not passed: gentle encouragement only.
        setHappy(at, kind, 'tifa.messages.quizTryAgain');
        break;
      case TIFA_EVENTS.ACHIEVEMENT_EARNED:
        setHappy(at, kind, 'tifa.messages.achievement', {
          celebrating: true,
          holdMs: config.celebrationHoldMs,
        });
        break;
      case TIFA_EVENTS.HELLO: {
        state.helloIndex = (state.helloIndex + 1) % HELLO_MESSAGE_KEYS.length;
        setHappy(at, kind, HELLO_MESSAGE_KEYS[state.helloIndex], {
          holdMs: config.helloHoldMs,
        });
        break;
      }
      case TIFA_EVENTS.REST:
      case 'comfort': // legacy alias: rest never meant crying
        // "Rest together" → SLEEPING (/tifa2.png), sticky until the
        // student picks another TIFA action or a real milestone occurs.
        state.mood = TIFA_STATES.SLEEPING;
        state.eventKind = TIFA_EVENTS.REST;
        state.messageKey = 'tifa.messages.restMode';
        state.celebrating = false;
        state.manualRest = true;
        state.holdUntil = 0;
        state.lastActivityAt = at;
        break;
      case TIFA_EVENTS.ACTIVITY:
        markActivity(at);
        break;
      case TIFA_EVENTS.NAVIGATION: {
        markActivity(at);
        const pathname = String(detail.pathname || '');
        state.context = pathname.startsWith('/lesson')
          ? 'lesson'
          : pathname.startsWith('/quizzes')
            ? 'quiz'
            : 'default';
        break;
      }
      default:
        markActivity(at);
        break;
    }
    return snapshot();
  }

  /**
   * Periodic check: end celebration/comfort holds and transition to
   * sleeping after the context threshold without interaction.
   * Hidden tabs never fall asleep (time there is not inactivity).
   */
  function tick(at = Date.now(), { hidden = false } = {}) {
    if (hidden) return snapshot();

    // Manual rest is never overridden by the inactivity tick.
    if (state.manualRest) return snapshot();

    if (state.celebrating && at >= state.holdUntil) {
      state.celebrating = false;
    }

    if (
      state.mood === TIFA_STATES.HAPPY &&
      state.lastActivityAt > 0 &&
      at - state.lastActivityAt >= thresholdFor(state.context)
    ) {
      state.mood = TIFA_STATES.SLEEPING;
      state.eventKind = 'user-inactive';
      state.messageKey = 'tifa.messages.sleepy';
      state.celebrating = false;
      state.holdUntil = 0;
    }
    return snapshot();
  }

  return { identify, reset, handle, tick, getState: snapshot };
}
