'use client';

import { useEffect, useState } from 'react';

// Site-wide light/dark theme. The choice is saved in localStorage ('x7_hub_theme');
// with no saved choice the device setting decides. The `dark` class goes on <html>
// (which carries `hub`), so `.hub.dark` re-themes every page at once.
const KEY = 'x7_hub_theme';
const EVENT = 'x7-theme-change';

export function readTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const sync = () => {
      const t = readTheme();
      setTheme(t);
      document.documentElement.classList.toggle('dark', t === 'dark');
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = () => {
    localStorage.setItem(KEY, theme === 'dark' ? 'light' : 'dark');
    window.dispatchEvent(new Event(EVENT));
  };

  return { theme, dark: theme === 'dark', toggle };
}
