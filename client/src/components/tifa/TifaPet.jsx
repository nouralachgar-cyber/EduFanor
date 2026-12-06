import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles } from '../icons';

/**
 * TIFA — the axolotl learning companion, rendered with the student's
 * original artwork in `public/`:
 *
 *   happy   → /tifa1.png  (celebrating / waving)
 *   sleepy  → /tifa2.png  (resting on a cloud)
 *   sad     → /tifa3.png  (crying — used sparingly, see lib/calendar.js)
 *
 * The images are transparent PNGs and are always shown with
 * `object-fit: contain` at a consistent size, undistorted, in both
 * themes. If an image fails to load, a small badge fallback is shown
 * instead of a broken-image icon.
 *
 * Props:
 *   mood    — 'happy' | 'sleepy' | 'sad', derived by the parent from
 *             real activity (see DailyActivityCalendar / lib/calendar.js).
 *   message — optional contextual line; sensible defaults are used when
 *             it is not provided.
 *
 * Interactions:
 *   - A genuine milestone elsewhere on the dashboard dispatches the
 *     `edu:tifa-celebrate` window event; TIFA switches to the happy
 *     artwork with the celebration message for a few seconds.
 *   - The "Say hello" button cycles a friendly greeting and briefly
 *     shows the happy artwork. TIFA never shames the student: the
 *     resting/crying artwork always comes with gentle copy.
 */
const MOOD_IMAGES = {
  happy: '/tifa1.png',
  sleepy: '/tifa2.png',
  sad: '/tifa3.png',
};

const HELLO_MESSAGE_KEYS = ['tifa.messages.hello', 'tifa.messages.keepGoing', 'tifa.messages.welcomeBack'];
const CELEBRATE_MS = 6000;
const HELLO_HAPPY_MS = 4000;

const FALLBACK_MESSAGES = {
  happy: 'tifa.messages.welcomeBack',
  sleepy: 'tifa.messages.sleepy',
  sad: 'tifa.messages.sad',
};

export default function TifaPet({ mood = 'happy', message = '' }) {
  const { t } = useTranslation();
  const [celebrating, setCelebrating] = useState(false);
  const [helloIndex, setHelloIndex] = useState(-1);
  const [helloHappy, setHelloHappy] = useState(false);
  const [failedSrc, setFailedSrc] = useState('');
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    // Warm the cache for every mood so switching artwork never flashes.
    Object.values(MOOD_IMAGES).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  useEffect(() => {
    const handleCelebrate = () => {
      clearTimers();
      setCelebrating(true);
      setHelloHappy(false);
      setHelloIndex(-1);
      timersRef.current.push(window.setTimeout(() => setCelebrating(false), CELEBRATE_MS));
    };
    window.addEventListener('edu:tifa-celebrate', handleCelebrate);
    return () => {
      window.removeEventListener('edu:tifa-celebrate', handleCelebrate);
      clearTimers();
    };
  }, [clearTimers]);

  const sayHello = useCallback(() => {
    clearTimers();
    setCelebrating(false);
    setHelloIndex((index) => (index + 1) % HELLO_MESSAGE_KEYS.length);
    setHelloHappy(true);
    timersRef.current.push(window.setTimeout(() => setHelloHappy(false), HELLO_HAPPY_MS));
  }, [clearTimers]);

  const effectiveMood = celebrating || helloHappy ? 'happy' : mood;
  const moodImage = MOOD_IMAGES[effectiveMood] || MOOD_IMAGES.happy;
  // Only the artwork that actually failed falls back to the badge;
  // a different mood artwork gets a fresh chance to load.
  const imgFailed = failedSrc === moodImage;

  const statusKey = celebrating ? 'tifa.status.celebrating' : `tifa.status.${effectiveMood}`;

  let displayedMessage;
  if (celebrating) displayedMessage = t('tifa.messages.celebrate');
  else if (helloIndex >= 0 && helloHappy)
    displayedMessage = t(HELLO_MESSAGE_KEYS[helloIndex % HELLO_MESSAGE_KEYS.length]);
  else if (message) displayedMessage = message;
  else displayedMessage = t(FALLBACK_MESSAGES[effectiveMood] || FALLBACK_MESSAGES.happy);

  return (
    <div className="tifa-pet" data-mood={effectiveMood} data-celebrating={celebrating ? 'true' : 'false'}>
      <div className="tifa-pet__stage">
        <span className="tifa-pet__glow" aria-hidden="true" />
        {imgFailed ? (
          <div className="tifa-pet__badge" role="img" aria-label={t(statusKey)}>
            <Sparkles className="tifa-pet__badge-icon" aria-hidden="true" />
            <span className="tifa-pet__badge-dot" data-mood={effectiveMood} aria-hidden="true" />
          </div>
        ) : (
          <img
            className="tifa-pet__img"
            src={moodImage}
            alt={t(statusKey)}
            width="800"
            height="731"
            onError={() => setFailedSrc(moodImage)}
          />
        )}
        <span className="tifa-pet__shadow" aria-hidden="true" />
      </div>

      <div className="tifa-pet__text">
        <div className="tifa-pet__heading">
          <span className="tifa-pet__name">{t('tifa.name')}</span>
          <span className="tifa-pet__status" data-state={effectiveMood}>{t(statusKey)}</span>
        </div>
        <p className="tifa-pet__message" aria-live="polite">{displayedMessage}</p>
        <button type="button" className="tifa-pet__button" onClick={sayHello} aria-label={t('tifa.sayHello')}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{t('tifa.sayHello')}</span>
        </button>
      </div>
    </div>
  );
}
