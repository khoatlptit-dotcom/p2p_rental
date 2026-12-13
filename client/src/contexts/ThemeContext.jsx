import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import {
  CONSOLE_THEMES,
  SHOWCASE_ITEMS,
  START_INDEX,
  THEME_KEYS,
} from '../data/arcadeShowcaseData';

const CONSOLE_INDEX_STORAGE_KEY = 'p2p_console_theme_idx';

const DEFAULT_THEME = CONSOLE_THEMES[SHOWCASE_ITEMS[START_INDEX].themeKey];

export const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  consoleIndex: START_INDEX,
  activePalette: SHOWCASE_ITEMS[START_INDEX],
  activeTheme: DEFAULT_THEME,
  setConsoleThemeIndex: () => {},
});

const clampThemeIdx = (val) => {
  const num = Number(val);
  if (!Number.isInteger(num) || num < 0 || num >= SHOWCASE_ITEMS.length) {
    return START_INDEX;
  }
  return num;
};

const applyCssThemeTokens = (themePalette, instant = false) => {
  if (!themePalette) return;
  const root = document.documentElement;
  if (instant) root.classList.add('notr');
  for (const key of THEME_KEYS) {
    if (themePalette[key]) {
      root.style.setProperty(`--${key}`, themePalette[key]);
    }
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme && themePalette.bgA) {
    metaTheme.setAttribute('content', themePalette.bgA);
  }
  if (instant) {
    void root.offsetHeight;
    requestAnimationFrame(() => root.classList.remove('notr'));
  }
};

export const ThemeProvider = ({ children }) => {
  const [consoleIndex, setConsoleIndexState] = useState(() => {
    try {
      const saved = localStorage.getItem(CONSOLE_INDEX_STORAGE_KEY);
      if (saved !== null) return clampThemeIdx(saved);
    } catch {
      // ignore storage errors
    }
    return START_INDEX;
  });

  const isFirstMountRef = useRef(true);
  const activePalette = SHOWCASE_ITEMS[consoleIndex] || SHOWCASE_ITEMS[START_INDEX];
  const themeKey = activePalette.themeKey || 'Ember';
  const activeTheme = CONSOLE_THEMES[themeKey] || DEFAULT_THEME;
  const isDarkPalette = themeKey === 'Volt' || themeKey === 'Navy';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('arcade-theme-root');

    const instant =
      isFirstMountRef.current ||
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    isFirstMountRef.current = false;

    applyCssThemeTokens(activeTheme, instant);

    if (isDarkPalette) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    try {
      localStorage.setItem(CONSOLE_INDEX_STORAGE_KEY, String(consoleIndex));
    } catch {
      // ignore storage errors
    }
  }, [activeTheme, consoleIndex, isDarkPalette]);

  const setConsoleThemeIndex = useCallback((nextIdx) => {
    setConsoleIndexState(clampThemeIdx(nextIdx));
  }, []);

  const toggleTheme = useCallback(() => {
    setConsoleIndexState((prev) => {
      const current = SHOWCASE_ITEMS[prev];
      const currentKey = current?.themeKey || 'Ember';
      const currentlyDark = currentKey === 'Volt' || currentKey === 'Navy';
      return currentlyDark ? START_INDEX : 3; // Ember <-> Volt
    });
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: isDarkPalette ? 'dark' : 'light',
        toggleTheme,
        consoleIndex,
        activePalette,
        activeTheme,
        setConsoleThemeIndex,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
