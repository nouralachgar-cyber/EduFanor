import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame } from '../icons';
import TifaPet from '../tifa/TifaPet';
import {
  buildMonthGrid,
  eventsByStudentDay,
  isValidDayKey,
  shiftMonth,
  streakFromDayKeys,
  studentDayKey,
  tifaMoodForLastVisit,
} from '../../lib/calendar';
import { emitTifaEvent, TIFA_EVENTS } from '../../lib/tifaState';

/** Tiny TIFA-inspired blossom used as the visited-day marker. */
function FlowerMarker() {
  return (
    <svg viewBox="0 0 20 20" className="daily-cal__flower" aria-hidden="true" focusable="false">
      <g fill="#E56FAE">
        <circle cx="10" cy="4.6" r="3.1" />
        <circle cx="15.1" cy="8.3" r="3.1" />
        <circle cx="13.2" cy="14.1" r="3.1" />
        <circle cx="6.8" cy="14.1" r="3.1" />
        <circle cx="4.9" cy="8.3" r="3.1" />
      </g>
      <circle cx="10" cy="9.6" r="2.5" fill="#F0D9FF" />
    </svg>
  );
}

const WEEKDAY_BASE = Date.UTC(2024, 0, 7); // a Sunday
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Daily Activity — the signature calendar section of the student
 * dashboard. TIFA (your original artwork) sits in a compact companion
 * column beside the calendar on desktop, and in a horizontal row above
 * it on mobile. Every marker comes from the authenticated student's
 * real server-recorded login days (`loginDates` from /progress/me);
 * inactive days are never decorated as completed.
 */
export default function DailyActivityCalendar({ isAr, t, loginDates = [], events = [], loading = false }) {
  // "Today" in Africa/Casablanca. Kept in state and refreshed so a tab
  // left open across midnight rolls over to the new student day.
  const [todayKey, setTodayKey] = useState(() => studentDayKey(new Date()));
  useEffect(() => {
    const tick = () => {
      const next = studentDayKey(new Date());
      setTodayKey((current) => (current === next ? current : next));
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);
  const [view, setView] = useState(() => {
    const [year, month] = todayKey.split('-').map(Number);
    return { year, monthIndex: month - 1 };
  });
  const [selectedKey, setSelectedKey] = useState(todayKey);
  // On narrow phones the full weekday names no longer fit their cells;
  // switch to single-letter labels (each day button still carries the
  // full localized date in its aria-label).
  const [narrowWeekdays, setNarrowWeekdays] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 560px)').matches
  );

  useEffect(() => {
    const media = window.matchMedia?.('(max-width: 560px)');
    if (!media) return undefined;
    const onChange = (event) => setNarrowWeekdays(event.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  const activeKeys = useMemo(
    () => new Set((loginDates || []).filter(isValidDayKey)),
    [loginDates]
  );
  const eventsByDay = useMemo(() => eventsByStudentDay(events), [events]);
  const grid = useMemo(() => buildMonthGrid(view.year, view.monthIndex), [view]);
  const streak = useMemo(() => streakFromDayKeys(activeKeys, todayKey), [activeKeys, todayKey]);
  const { daysInactive } = useMemo(
    () => tifaMoodForLastVisit(activeKeys, todayKey),
    [activeKeys, todayKey]
  );

  // A real dashboard visit with verified login history: TIFA (via the
  // central controller) greets the student happily. The controller
  // dedupes repeated emits on the same Casablanca day.
  useEffect(() => {
    if (loading) return;
    emitTifaEvent(TIFA_EVENTS.DASHBOARD_VISIT, {
      daysInactive: daysInactive ?? undefined,
    });
  }, [daysInactive, loading, todayKey]);

  const visitsThisMonth = useMemo(() => {
    const prefix = `${view.year}-${String(view.monthIndex + 1).padStart(2, '0')}-`;
    return Array.from(activeKeys).filter((key) => key.startsWith(prefix)).length;
  }, [activeKeys, view]);

  const locale = isAr ? 'ar-EG-u-nu-latn' : 'en-US';
  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(view.year, view.monthIndex, 1))),
    [locale, view]
  );
  const weekdayLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) =>
        new Intl.DateTimeFormat(locale, {
          weekday: narrowWeekdays ? 'narrow' : 'short',
          timeZone: 'UTC',
        }).format(new Date(WEEKDAY_BASE + index * DAY_MS))
      ),
    [locale, narrowWeekdays]
  );

  const [todayYear, todayMonth] = todayKey.split('-').map(Number);
  const isCurrentMonth = view.year === todayYear && view.monthIndex === todayMonth - 1;

  const selectedDate = isValidDayKey(selectedKey) ? new Date(`${selectedKey}T00:00:00.000Z`) : null;
  const selectedLabel = selectedDate
    ? new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(selectedDate)
    : '';

  const selectedIsFuture = selectedKey > todayKey;
  const selectedIsActive = !selectedIsFuture && activeKeys.has(selectedKey);
  const selectedEventCount = eventsByDay.get(selectedKey)?.length || 0;

  let detailMessage;
  if (selectedIsFuture) detailMessage = t('dailyActivity.futureDay');
  else if (selectedIsActive && selectedEventCount > 0) {
    detailMessage = t('dailyActivity.loggedInWithActivity', { count: selectedEventCount });
  } else if (selectedIsActive) detailMessage = t('dailyActivity.loggedIn');
  else detailMessage = t('dailyActivity.noVisit');

  const goToMonth = (delta) => setView((current) => shiftMonth(current.year, current.monthIndex, delta));

  return (
    <section className="daily-cal" aria-label={t('dailyActivity.title')}>
      <div className="daily-cal__head">
        <div className="daily-cal__summary">
          <h2 className="daily-cal__title">{t('dailyActivity.title')}</h2>
          <p className="daily-cal__subtitle">{t('dailyActivity.subtitle')}</p>
        </div>
        <p className="daily-cal__streak">
          <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{streak === 0 ? t('dailyActivity.noStreak') : t('dailyActivity.streak', { count: streak })}</span>
        </p>
      </div>

      <div className="daily-cal__layout">
        <div className="daily-cal__cal">
          <div className="daily-cal__nav">
            <button
              type="button"
              className="daily-cal__nav-button"
              onClick={() => goToMonth(-1)}
              aria-label={t('dailyActivity.previousMonth')}
            >
              <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
            </button>
            <h3 className="daily-cal__month" aria-live="polite">{monthTitle}</h3>
            <button
              type="button"
              className="daily-cal__nav-button"
              onClick={() => goToMonth(1)}
              aria-label={t('dailyActivity.nextMonth')}
              disabled={isCurrentMonth}
            >
              <ChevronRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <p className="daily-cal__loading" role="status">{t('dailyActivity.loading')}</p>
          ) : (
            <>
              <div className="daily-cal__weekdays" aria-hidden="true">
                {weekdayLabels.map((label, index) => (
                  <span key={`${label}-${index}`}>{label}</span>
                ))}
              </div>

              <div className="daily-cal__grid" role="group" aria-label={monthTitle}>
                {grid.cells.map((cell, index) => {
                  if (!cell) return <span key={`blank-${index}`} className="daily-cal__cell daily-cal__cell--blank" aria-hidden="true" />;
                  const isFuture = cell.dayKey > todayKey;
                  // Future dates are never shown as active, even if a
                  // stray future key ever reached the client.
                  const isActive = !isFuture && activeKeys.has(cell.dayKey);
                  const isToday = cell.dayKey === todayKey;
                  const isSelected = cell.dayKey === selectedKey;
                  const dayLabel = new Intl.DateTimeFormat(locale, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    timeZone: 'UTC',
                  }).format(new Date(`${cell.dayKey}T00:00:00.000Z`));
                  const stateLabel = isFuture
                    ? t('dailyActivity.futureDay')
                    : isActive
                      ? t('dailyActivity.loggedIn')
                      : t('dailyActivity.noVisit');
                  return (
                    <button
                      key={cell.dayKey}
                      type="button"
                      className="daily-cal__cell"
                      data-active={isActive ? 'true' : 'false'}
                      data-today={isToday ? 'true' : 'false'}
                      data-selected={isSelected ? 'true' : 'false'}
                      data-future={isFuture ? 'true' : 'false'}
                      aria-label={`${dayLabel} — ${stateLabel}`}
                      aria-pressed={isSelected}
                      aria-current={isToday ? 'date' : undefined}
                      onClick={() => setSelectedKey(cell.dayKey)}
                    >
                      <span className="daily-cal__day-number">{cell.day}</span>
                      {isActive && <FlowerMarker />}
                    </button>
                  );
                })}
              </div>

              <ul className="daily-cal__legend">
                <li>
                  <FlowerMarker />
                  <span>{t('dailyActivity.visited')}</span>
                </li>
                <li>
                  <span className="daily-cal__legend-swatch daily-cal__legend-swatch--today" aria-hidden="true" />
                  <span>{t('dailyActivity.todayLegend')}</span>
                </li>
                <li>
                  <span className="daily-cal__legend-swatch daily-cal__legend-swatch--selected" aria-hidden="true" />
                  <span>{t('dailyActivity.selectedLegend')}</span>
                </li>
              </ul>

              <p className="daily-cal__detail" role="status" aria-live="polite">
                <span className="daily-cal__detail-date">{selectedLabel}</span>
                <span>{detailMessage}</span>
              </p>
            </>
          )}
        </div>

        <div className="daily-cal__companion">
          <TifaPet />
          <p className="daily-cal__visits" role="status">
            {t('dailyActivity.visitsThisMonth', { count: visitsThisMonth })}
          </p>
        </div>
      </div>
    </section>
  );
}
