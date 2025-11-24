import { useState, useRef, useEffect } from 'react';

export default function Select({ value, onChange, options, placeholder = 'Select...', disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`flex w-48 items-center justify-between rounded-lg border px-3 py-2 text-left font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
          disabled
            ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-600'
            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-500 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white dark:hover:border-blue-500'
        }`}
      >
        <span className="truncate">{value || placeholder}</span>
        <svg className={`ml-2 h-4 w-4 transition-transform ${disabled ? 'text-slate-300 dark:text-zinc-700' : 'text-slate-400 dark:text-zinc-500'} ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-1 w-full min-w-[12rem] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl dark:bg-zinc-800 dark:border-zinc-700">
          <ul className="max-h-60 overflow-y-auto py-1">
            {options.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setIsOpen(false);
                  }}
                  className={`block w-full px-4 py-2 text-left text-sm transition ${
                    value === option
                      ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-zinc-700/50'
                  }`}
                >
                  {option}
                </button>
              </li>
            ))}
            {options.length === 0 && (
              <li className="px-4 py-2 text-sm text-slate-400 dark:text-zinc-500">No options</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
