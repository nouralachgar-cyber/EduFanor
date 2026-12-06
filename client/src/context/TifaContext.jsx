import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthContext } from './AuthContext';
import {
  createTifaController,
  emitTifaEvent,
  TIFA_CONFIG,
  TIFA_EVENT_NAME,
  TIFA_MEANINGFUL_KINDS,
} from '../lib/tifaState';
import { daysSinceDayKey, studentDayKey } from '../lib/calendar';

export const TifaContext = createContext(null);

const lastMeaningfulKey = (studentId) => `tifa_last_meaningful_${studentId}`;
const manualRestKey = (studentId) => `tifa_manual_rest_${studentId}`;

/**
 * Owns the single TIFA controller for the app: one interval, one set of
 * activity listeners, full cleanup on unmount. Real application events
 * arrive via `edu:tifa` CustomEvents (see lib/tifaState.js); the legacy
 * `edu:tifa-celebrate` event is still honored as an achievement.
 *
 * Inactivity = no pointer/keyboard/touch/scroll/navigation activity.
 * Scrolling counts, so reading a lesson by scrolling stays "active"
 * (and the lesson context threshold is longer still). A hidden tab
 * never counts as inactive.
 */
export function TifaProvider({ children }) {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  // Single controller instance for the provider's lifetime.
  const [controller] = useState(() => createTifaController(TIFA_CONFIG));
  const [snapshot, setSnapshot] = useState(() => controller.getState());
  const snapshotJsonRef = useRef('');

  const studentId =
    user?.role === 'student' ? String(user._id || user.id || '') : '';

  const apply = useCallback((next) => {
    const json = JSON.stringify(next);
    if (json !== snapshotJsonRef.current) {
      snapshotJsonRef.current = json;
      setSnapshot(next);
    }
  }, []);

  // Identify/reset per authenticated student: no state leaks between accounts.
  useEffect(() => {
    if (!studentId) {
      apply(controller.reset());
      return undefined;
    }
    // Last meaningful event timestamp (per student) only chooses the
    // welcome wording; it is never treated as proof of login. A manually
    // selected rest mode is restored for this student only.
    let welcomeMessageKey;
    let manualRest = false;
    try {
      const stored = Number(localStorage.getItem(lastMeaningfulKey(studentId)) || 0);
      if (stored > 0) {
        const gap = daysSinceDayKey(studentDayKey(new Date(stored)), studentDayKey(new Date()));
        welcomeMessageKey = gap === 0 ? 'tifa.messages.presentToday' : 'tifa.messages.welcomeBack';
      }
      manualRest = localStorage.getItem(manualRestKey(studentId)) === '1';
    } catch {
      /* Storage unavailable: default welcome message applies. */
    }
    apply(controller.identify(studentId, Date.now(), { welcomeMessageKey, manualRest }));
    return undefined;
  }, [controller, studentId, apply]);

  // Persist manual rest per student so it survives refresh/reload;
  // cleared automatically when another action or milestone ends it.
  useEffect(() => {
    if (!studentId) return;
    try {
      if (snapshot.manualRest) {
        localStorage.setItem(manualRestKey(studentId), '1');
      } else {
        localStorage.removeItem(manualRestKey(studentId));
      }
    } catch {
      /* Storage unavailable: rest still applies for this session. */
    }
  }, [studentId, snapshot.manualRest]);

  // Single set of listeners + single interval for the app lifetime.
  useEffect(() => {
    const persistMeaningful = (next) => {
      if (!next.studentId || !TIFA_MEANINGFUL_KINDS.has(next.eventKind)) return;
      try {
        localStorage.setItem(lastMeaningfulKey(next.studentId), String(Date.now()));
      } catch {
        /* Storage unavailable. */
      }
    };
    const handleTifa = (event) => {
      const detail = event?.detail || {};
      if (!detail.kind) return;
      const next = controller.handle({ kind: detail.kind, at: Date.now(), detail });
      persistMeaningful(next);
      apply(next);
    };
    const handleLegacyCelebrate = () => {
      const next = controller.handle({ kind: 'achievement-earned', at: Date.now() });
      persistMeaningful(next);
      apply(next);
    };
    const markActive = () => apply(controller.handle({ kind: 'user-active', at: Date.now() }));

    let lastPointerAt = 0;
    const markPointerActive = () => {
      const now = Date.now();
      if (now - lastPointerAt < 1000) return; // throttle mousemove floods
      lastPointerAt = now;
      markActive();
    };
    const onVisibilityChange = () => {
      if (!document.hidden) markActive();
    };

    window.addEventListener(TIFA_EVENT_NAME, handleTifa);
    window.addEventListener('edu:tifa-celebrate', handleLegacyCelebrate);
    window.addEventListener('pointerdown', markActive);
    window.addEventListener('keydown', markActive);
    window.addEventListener('touchstart', markActive, { passive: true });
    window.addEventListener('wheel', markActive, { passive: true });
    window.addEventListener('scroll', markActive, { passive: true });
    window.addEventListener('pointermove', markPointerActive);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intervalId = window.setInterval(() => {
      apply(controller.tick(Date.now(), { hidden: document.hidden }));
    }, TIFA_CONFIG.tickMs);

    return () => {
      window.removeEventListener(TIFA_EVENT_NAME, handleTifa);
      window.removeEventListener('edu:tifa-celebrate', handleLegacyCelebrate);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('touchstart', markActive);
      window.removeEventListener('wheel', markActive);
      window.removeEventListener('scroll', markActive);
      window.removeEventListener('pointermove', markPointerActive);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [controller, apply]);

  // Real navigation counts as activity and updates the reading context.
  const firstPathRef = useRef(location.pathname);
  useEffect(() => {
    if (firstPathRef.current === location.pathname) {
      firstPathRef.current = location.pathname;
      return undefined;
    }
    firstPathRef.current = location.pathname;
    apply(
      controller.handle({
        kind: 'navigation',
        at: Date.now(),
        detail: { pathname: location.pathname },
      })
    );
    return undefined;
  }, [controller, location.pathname, apply]);

  const emit = useCallback((kind, detail) => emitTifaEvent(kind, detail), []);

  return (
    <TifaContext.Provider
      value={{
        mood: snapshot.mood,
        messageKey: snapshot.messageKey,
        celebrating: snapshot.celebrating,
        eventKind: snapshot.eventKind,
        manualRest: snapshot.manualRest,
        emit,
      }}
    >
      {children}
    </TifaContext.Provider>
  );
}
