/* From Uiverse.io by SmookyDev - https://uiverse.io/SmookyDev/tricky-husky-54
MIT License, Copyright (c) SmookyDev (SMOOKY DEV)
*/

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
      <div
        className="w-24 h-12 rounded-full ring-0 peer duration-500 outline-none bg-gray-200 overflow-hidden before:flex before:items-center before:justify-center after:flex after:items-center after:justify-center before:content-['☀️'] before:absolute before:h-10 before:w-10 before:top-1/2 before:bg-white before:rounded-full before:left-1 before:-translate-y-1/2 before:transition-all before:duration-700 peer-checked:before:opacity-0 peer-checked:before:rotate-90 peer-checked:before:-translate-y-full shadow-lg shadow-gray-400 peer-checked:shadow-lg peer-checked:shadow-gray-700 peer-checked:bg-[#383838] after:content-['🌑'] after:absolute after:bg-[#1d1d1d] after:rounded-full after:top-[4px] after:right-1 after:translate-y-full after:w-10 after:h-10 after:opacity-0 after:transition-all after:duration-700 peer-checked:after:opacity-100 peer-checked:after:rotate-180 peer-checked:after:translate-y-0 peer-focus-visible:ring-2 peer-focus-visible:ring-[#8B7BB8]"
        aria-hidden="true"
      />
    </label>
  );
}
