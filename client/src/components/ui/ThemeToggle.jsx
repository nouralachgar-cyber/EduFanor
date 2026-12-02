/* From Uiverse.io by SmookyDev - https://uiverse.io/SmookyDev/tricky-husky-54 */
/* MIT License, Copyright (c) SmookyDev (SMOOKY DEV) */

import { Moon, Sun } from '../icons';

export default function ThemeToggle({ checked, onChange, className = '', ariaLabel = 'Toggle dark mode' }) {
  return (
    <label className={`relative inline-flex cursor-pointer items-center ${className}`.trim()}>
      <input
        className="sr-only peer"
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={ariaLabel}
      />
      <span className="relative flex h-8 w-[3.55rem] items-center justify-between rounded-full border border-line bg-surface-2 px-1 text-ink-soft shadow-sm transition-colors duration-300 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lavender dark:border-line dark:bg-surface">
        <Sun className="h-3.5 w-3.5 text-accent" />
        <Moon className="h-3.5 w-3.5 text-lavender" />
        <span className={`absolute start-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_3px_10px_rgba(46,26,46,0.28)] transition-transform duration-300 ${checked ? 'translate-x-[1.55rem] rtl:-translate-x-[1.55rem]' : ''}`}>
          {checked ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </span>
      </span>
    </label>
  );
}
