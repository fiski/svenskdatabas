import { useState } from 'react';
import { getSystemTheme, getThemeMode, setThemeMode, type ThemeMode } from '../lib/theme';

const LABELS: Record<ThemeMode, string> = {
  auto: 'automatiskt (följer systemet)',
  light: 'ljust',
  dark: 'mörkt',
};

// Cycles auto → the opposite of the OS theme → the OS theme → auto, so the
// first click from auto always changes what's on screen.
function nextMode(mode: ThemeMode): ThemeMode {
  const system = getSystemTheme();
  const opposite = system === 'dark' ? 'light' : 'dark';
  if (mode === 'auto') return opposite;
  if (mode === opposite) return system;
  return 'auto';
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(getThemeMode);
  const next = nextMode(mode);

  const handleClick = () => {
    setThemeMode(next);
    setMode(next);
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={handleClick}
      aria-label={`Tema: ${LABELS[mode]}. Byt till ${LABELS[next]}.`}
      title={`Tema: ${LABELS[mode]}`}
    >
      {mode === 'auto' && (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
        </svg>
      )}
      {mode === 'light' && (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
      {mode === 'dark' && (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
