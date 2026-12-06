import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HeartPulse, Sparkles } from '../icons';
import { TifaContext } from '../../context/TifaContext';
import { TIFA_EVENTS } from '../../lib/tifaState';

/**
 * TIFA — the axolotl learning companion, rendered with the student's
 * original artwork in `public/`:
 *
 *   happy    → /tifa1.png  (login, studying, completions, quiz success)
 *   sleeping → /tifa2.png  (inactivity, or the "Rest together" button —
 *              sticky manual rest until another action/milestone)
 *   crying   → /tifa3.png  (legacy fallback mapping only; the rest
 *              button must never show it)
 *
 * Live state comes from the central TIFA controller (TifaContext /
 * lib/tifaState.js), which reacts to real application events. The
 * `mood`/`message` props remain as a fallback for isolated usage
 * outside the provider (legacy names sleepy/sad are mapped).
 *
 * The images are transparent PNGs, always shown with
 * `object-fit: contain` at a consistent size. If an image fails to
 * load, a small badge fallback is shown instead of a broken icon.
 */
const MOOD_IMAGES = {
  happy: '/tifa1.png',
  sleeping: '/tifa2.png',
  crying: '/tifa3.png',
};

const LEGACY_MOOD_ALIASES = { sleepy: 'sleeping', sad: 'crying' };
const STATUS_KEYS = {
  happy: 'tifa.status.happy',
  sleeping: 'tifa.status.sleeping',
  crying: 'tifa.status.crying',
};
const FALLBACK_MESSAGE_KEYS = {
  happy: 'tifa.messages.welcomeBack',
  sleeping: 'tifa.messages.sleepy',
  crying: 'tifa.messages.comfort',
};
const HELLO_MESSAGE_KEYS = ['tifa.messages.hello', 'tifa.messages.keepGoing', 'tifa.messages.welcomeBack'];
const HELLO_HAPPY_MS = 4000;

function normalizeMood(mood) {
  return MOOD_IMAGES[mood] ? mood : LEGACY_MOOD_ALIASES[mood] || 'happy';
}

export default function TifaPet({ mood = 'happy', message = '' }) {
  const { t } = useTranslation();
  const tifa = useContext(TifaContext);

  // Fallback-only local interaction state (used when no provider is present).
  const [helloIndex, setHelloIndex] = useState(-1);
  const [localMood, setLocalMood] = useState(null);
  const [failedSrc, setFailedSrc] = useState('');
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    // Warm the cache for every state so switching artwork never flashes.
    Object.values(MOOD_IMAGES).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    return clearTimers;
  }, [clearTimers]);

  const sayHello = useCallback(() => {
    if (tifa) {
      tifa.emit(TIFA_EVENTS.HELLO);
      return;
    }
    clearTimers();
    setHelloIndex((index) => (index + 1) % HELLO_MESSAGE_KEYS.length);
    setLocalMood('happy');
    timersRef.current.push(window.setTimeout(() => setLocalMood(null), HELLO_HAPPY_MS));
  }, [tifa, clearTimers]);

  const restTogether = useCallback(() => {
    // "Rest together" → sleeping (/tifa2.png), sticky manual rest.
    // It must never display the crying artwork.
    if (tifa) {
      tifa.emit(TIFA_EVENTS.REST);
      return;
    }
    clearTimers();
    setHelloIndex(-1);
    setLocalMood('sleeping');
  }, [tifa, clearTimers]);

  const effectiveMood = tifa ? tifa.mood : normalizeMood(localMood || mood);
  const celebrating = tifa ? Boolean(tifa.celebrating) : false;
  const moodImage = MOOD_IMAGES[effectiveMood] || MOOD_IMAGES.happy;
  // Only the artwork that actually failed falls back to the badge;
  // a different state artwork gets a fresh chance to load.
  const imgFailed = failedSrc === moodImage;

  const statusKey = celebrating ? 'tifa.status.celebrating' : STATUS_KEYS[effectiveMood];

  let displayedMessage;
  if (tifa) {
    displayedMessage = t(tifa.messageKey || FALLBACK_MESSAGE_KEYS[effectiveMood]);
  } else if (localMood === 'happy' && helloIndex >= 0) {
    displayedMessage = t(HELLO_MESSAGE_KEYS[helloIndex % HELLO_MESSAGE_KEYS.length]);
  } else if (localMood === 'sleeping') {
    displayedMessage = t('tifa.messages.restMode');
  } else if (message) {
    displayedMessage = message;
  } else {
    displayedMessage = t(FALLBACK_MESSAGE_KEYS[effectiveMood]);
  }

  return (
    <div
      className="tifa-pet"
      data-mood={effectiveMood}
      data-state={effectiveMood}
      data-celebrating={celebrating ? 'true' : 'false'}
    >
      <div className="tifa-pet__stage">
        <span className="tifa-pet__glow" aria-hidden="true" />
        {imgFailed ? (
          <div className="tifa-pet__badge" role="img" aria-label={t(statusKey)}>
            <Sparkles className="tifa-pet__badge-icon" aria-hidden="true" />
            <span className="tifa-pet__badge-dot" data-mood={effectiveMood} aria-hidden="true" />
          </div>
        ) : (
          <img
            key={effectiveMood}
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
        <div className="tifa-pet__actions">
          <button type="button" className="tifa-pet__button" onClick={sayHello} aria-label={t('tifa.sayHello')}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t('tifa.sayHello')}</span>
          </button>
          <button
            type="button"
            className="tifa-pet__button tifa-pet__button--ghost"
            onClick={restTogether}
            aria-label={t('tifa.restTogether')}
          >
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
            <span>{t('tifa.restTogether')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
