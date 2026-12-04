export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

// The inline script in index.html sets data-theme before first paint; this
// reads it back so React starts from whatever is already on screen.
export function getTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  // localStorage throws when the browser blocks site data; the toggle still
  // works for this page view, it just isn't remembered.
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* ignore */
  }
}
