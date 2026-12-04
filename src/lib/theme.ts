export type Theme = 'light' | 'dark';
// 'auto' = nothing stored; the inline script in index.html then follows the OS.
export type ThemeMode = Theme | 'auto';

// Must match the key the inline script in index.html reads.
const STORAGE_KEY = 'theme';

const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

export function getSystemTheme(): Theme {
  return systemQuery().matches ? 'dark' : 'light';
}

// localStorage throws when the browser blocks site data. Then the toggle still
// works for this page view, it just isn't remembered.
export function getThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* ignore */
  }
  return 'auto';
}

export function setThemeMode(mode: ThemeMode): void {
  try {
    if (mode === 'auto') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* ignore */
  }
  document.documentElement.setAttribute('data-theme', mode === 'auto' ? getSystemTheme() : mode);
}
