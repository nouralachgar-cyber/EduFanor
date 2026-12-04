import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XCircle, CheckCircle2, Sparkles, Flame, HeartPulse, Target } from '../icons';

const TifaPetPanel = ({ isAr, t, onClose }) => {
  const [tab, setTab] = useState('mood');

  const moods = [
    { key: 'happy', labelAr: 'مسرور', labelEn: 'Happy' },
    { key: 'celebrating', labelAr: 'مبتهج', labelEn: 'Celebrating' },
    { key: 'excited', labelAr: 'مثار', labelEn: 'Excited' },
    { key: 'sleepy', labelAr: 'نائم', labelEn: 'Sleepy' },
    { key: 'missing_you', labelAr: 'يناديني', labelEn: 'Miss You' },
    { key: 'welcome_back', labelAr: 'عودتَ', labelEn: 'Welcome Back' },
    { key: 'resting', labelAr: 'هادئ', labelEn: 'Resting' },
  ];

  const panelMessages = {
    happy: isAr
      ? 'Let\'s learn something new!'
      : 'Let\'s learn something new!',
    celebrating: isAr
      ? 'Amazing! You completed a lesson!'
      : 'Amazing! You completed a lesson!',
    excited: isAr
      ? 'Great quiz result!'
      : 'Great quiz result!',
    sleepy: isAr
      ? 'It\'s been quiet here...'
      : 'It\'s been quiet here...',
    missing_you: isAr
      ? 'TIFA misses learning with you!'
      : 'TIFA misses learning with you!',
    welcome_back: isAr
      ? 'You\'re back! Let\'s continue!'
      : 'You\'re back! Let\'s continue!',
    resting: isAr
      ? 'Ready when you are!'
      : 'Ready when you are!',
  };

  return (
    <div className="space-y-6">
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-3 right-3 rounded-full bg-surface/80 p-2 text-ink-soft hover:bg-surface/90 transition-colors"
        aria-label={isAr ? 'إغلاق' : 'Close'}
      >
        <XCircle className="h-4 w-4" />
      </button>

      <div className="text-center space-y-4">
        {/* TIFA name and status header */}
        <h2 className="text-xl font-extrabold text-ink sm:text-2xl">
          {isAr ? 'تيفا' : 'TIFA'}
        </h2>

        <div className="flex items-center justify-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-ink-soft">
            Level {level}
          </span>
          {accessories.length > 0 && (
            <span className="text-[10px] font-bold text-positive-ink">
              +{accessories.length} {isAr ? 'اكسسوارات' : 'Accessories'}
            </span>
          )}
        </div>

        {/* Current state indicator */}
        <div className="mt-4 p-4 rounded-xl border border-line bg-surface-2/70">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
            {t(`tifa.state.${state}`)}
          </p>
          <p className="mt-1 text-base font-medium text-ink">{panelMessages[state]}</p>
        </div>

        {/* Mood selector tabs */}
        <div className="grid grid-cols-2 gap-2 mb-6">
          {moods.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setTab(m.key)}
              className={`rounded-xl p-2.5 text-[10px] font-bold transition-colors ${
                tab === m.key ? 'bg-primary text-on-primary' : 'text-ink-soft hover:bg-surface-2'
              }`}
            >
              {isAr ? m.labelAr : m.labelEn}
            </button>
          ))}
        </div>

        {/* Accessories showcase */}
        {accessories.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
              {isAr ? 'اكسسوارات مجنّبة' : 'Earned Accessories'}
            </p>
            <div className="flex gap-1.5">
              {accessories.map((acc) => (
                <span
                  key={acc}
                  className="flex items-center justify-center rounded-full bg-primary/10 p-1.5 text-[8px] font-bold text-primary"
                >
                  {acc}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 btn-primary px-4 text-xs"
          >
            {isAr ? 'تم' : 'Done'}
          </button>
          <button
            type="button"
            onClick={() => setTab('resting')}
            className="flex-1 btn-secondary px-4 text-xs"
          >
            {isAr ? 'استراحة' : 'Rest'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TifaPetPanel;
