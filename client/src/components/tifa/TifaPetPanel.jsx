import React, { useState, useEffect } from 'react';
import { XCircle } from '../icons';

const TifaPetPanel = ({
  isAr = false,
  t = (key) => key,
  onClose,
  studentId = 'guest_student',
  userRole = 'student',
  level = 1,
  accessories = [],
}) => {
  // Tban ghir l-students
  if (userRole && userRole !== 'student') return null;

  const [mood, setMood] = useState('happy');
  const [activeDays, setActiveDays] = useState([]);

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const todayDateStr = today.toISOString().split('T')[0];
  const monthKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const monthLabel = today.toLocaleString(isAr ? 'ar-MA' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });

  const moods = [
    { key: 'happy', labelAr: 'مسرور', labelEn: 'Happy' },
    { key: 'celebrating', labelAr: 'مبتهج', labelEn: 'Celebrating' },
    { key: 'excited', labelAr: 'مثار', labelEn: 'Excited' },
    { key: 'sleepy', labelAr: 'نائم', labelEn: 'Sleepy' },
    { key: 'missing_you', labelAr: 'حزين لغيابك', labelEn: 'Miss You' },
    { key: 'welcome_back', labelAr: 'عودتَ', labelEn: 'Welcome Back' },
    { key: 'resting', labelAr: 'هادئ', labelEn: 'Resting' },
  ];

  const moodMedia = {
    happy: {
      img: '/tifa/happy.png',
      msgAr: 'هيا نتعلم شيئاً جديداً اليوم!',
      msgEn: "Let's learn something new!",
    },
    celebrating: {
      img: '/tifa/happy.png',
      msgAr: 'رائع! لقد أتممت الدرس بنجاح!',
      msgEn: 'Amazing! You completed a lesson!',
    },
    excited: {
      img: '/tifa/happy.png',
      msgAr: 'نتيجة ممتازة في الاختبار!',
      msgEn: 'Great quiz result!',
    },
    sleepy: {
      img: '/tifa/sleepy.png',
      msgAr: 'المكان هادئ منذ فترة... هيا نبدأ!',
      msgEn: "It's been quiet here...",
    },
    missing_you: {
      img: '/tifa/sad.png',
      msgAr: 'تيفا حزين لغيابك، اشتقنا للدراسة معاً!',
      msgEn: 'TIFA misses learning with you!',
    },
    welcome_back: {
      img: '/tifa/happy.png',
      msgAr: 'عدت! هيا نواصل رحلتنا!',
      msgEn: "You're back! Let's continue!",
    },
    resting: {
      img: '/tifa/sleepy.png',
      msgAr: 'جاهز عندما تكون مستعداً!',
      msgEn: 'Ready when you are!',
    },
  };

  // 7sab l-ghiyab + sauvegarde dyal l-ayyam l-kol student f chhar l-7ali
  useEffect(() => {
    const monthStorageKey = `tifa_days_${studentId}_${monthKey}`;
    const lastVisitKey = `tifa_last_visit_${studentId}`;

    const savedDays = JSON.parse(localStorage.getItem(monthStorageKey) || '[]');
    const lastVisit = localStorage.getItem(lastVisitKey);

    if (lastVisit) {
      const diffDays = Math.floor(
        Math.abs(today - new Date(lastVisit)) / (1000 * 60 * 60 * 24)
      );

      if (diffDays === 0) {
        setMood('happy');
      } else if (diffDays <= 2) {
        setMood('welcome_back');
      } else if (diffDays <= 5) {
        setMood('sleepy');
      } else {
        setMood('missing_you');
      }
    }

    if (!savedDays.includes(todayDateStr)) {
      const updated = [...savedDays, todayDateStr];
      localStorage.setItem(monthStorageKey, JSON.stringify(updated));
      setActiveDays(updated);
    } else {
      setActiveDays(savedDays);
    }

    localStorage.setItem(lastVisitKey, todayDateStr);
  }, [studentId, monthKey, todayDateStr]);

  const currentMedia = moodMedia[mood] || moodMedia.happy;
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="relative space-y-6 rounded-2xl bg-white p-5 shadow-sm border border-purple-100">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 rounded-full bg-surface/80 p-2 text-ink-soft hover:bg-surface/90 transition-colors"
          aria-label={isAr ? 'إغلاق' : 'Close'}
        >
          <XCircle className="h-4 w-4" />
        </button>
      )}

      {/* Header + TIFA 3D / Character */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-start space-y-2">
          <div className="text-xs font-semibold text-gray-400">{monthLabel}</div>
          <h2 className="text-xl font-extrabold text-ink sm:text-2xl">
            {isAr ? 'تيفا' : 'TIFA'}
          </h2>

          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-ink-soft">
              Level {level}
            </span>
            {accessories.length > 0 && (
              <span className="text-[10px] font-bold text-positive-ink">
                +{accessories.length} {isAr ? 'اكسسوارات' : 'Accessories'}
              </span>
            )}
          </div>

          <div className="mt-2 p-3 rounded-xl border border-line bg-surface-2/70">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
              {t(`tifa.state.${mood}`)}
            </p>
            <p className="mt-1 text-sm font-medium text-ink">
              {isAr ? currentMedia.msgAr : currentMedia.msgEn}
            </p>
          </div>
        </div>

        {/* Taswira / 3D dyal TIFA */}
        <div className="h-28 w-28 flex-shrink-0 rounded-2xl bg-purple-50 p-2 flex items-center justify-center">
          <img
            src={currentMedia.img}
            alt="TIFA"
            className="h-full w-full object-contain transition-transform duration-300 hover:scale-105"
          />
        </div>
      </div>

      {/* Mood selector tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {moods.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMood(m.key)}
            className={`rounded-xl p-2 text-[10px] font-bold transition-colors ${
              mood === m.key
                ? 'bg-primary text-on-primary'
                : 'text-ink-soft hover:bg-surface-2'
            }`}
          >
            {isAr ? m.labelAr : m.labelEn}
          </button>
        ))}
      </div>

      {/* Calendrier dyal chhar l-7ali */}
      <div className="space-y-2 pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{isAr ? 'أيام الحضور هذا الشهر' : 'Monthly Attendance'}</span>
          <span>
            {activeDays.length} / {daysInMonth} {isAr ? 'يوم' : 'days'}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center">
          {daysArray.map((day) => {
            const dateStr = `${monthKey}-${String(day).padStart(2, '0')}`;
            const attended = activeDays.includes(dateStr);
            const isToday = dateStr === todayDateStr;

            return (
              <div
                key={day}
                className={`flex flex-col items-center justify-center rounded-xl py-2 text-xs ${
                  attended
                    ? 'bg-purple-100 text-purple-900 font-bold'
                    : 'bg-gray-50 text-gray-400'
                } ${isToday ? 'ring-2 ring-purple-500' : ''}`}
              >
                <span>{day}</span>
                <span className="mt-0.5 text-[11px]">{attended ? '🐾' : '·'}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Accessories showcase */}
      {accessories.length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
            {isAr ? 'اكسسوارات مكتسبة' : 'Earned Accessories'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {accessories.map((acc) => (
              <span
                key={acc}
                className="flex items-center justify-center rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary"
              >
                {acc}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex-1 btn-primary px-4 py-2 text-xs"
          >
            {isAr ? 'تم' : 'Done'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setMood('resting')}
          className="flex-1 btn-secondary px-4 py-2 text-xs"
        >
          {isAr ? 'استراحة' : 'Rest'}
        </button>
      </div>
    </div>
  );
};

export default TifaPetPanel;