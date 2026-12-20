'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { MotionConfig } from 'motion/react';
import type { TimeframeOption } from '@/types';

type ThemeMode = 'dark' | 'light';
type PerspectiveMode = '2d' | '3d';

const THEME_STORAGE_KEY = 'hakinexus-theme';

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  perspective: PerspectiveMode;
  setPerspective: (mode: PerspectiveMode) => void;
  togglePerspective: () => void;
  timeframe: TimeframeOption;
  setTimeframe: (tf: TimeframeOption) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const themeListeners = new Set<() => void>();
function notifyThemeListeners() {
  themeListeners.forEach((listener) => listener());
}
function getSavedTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
}
function getDeviceTheme(): ThemeMode {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function subscribeTheme(cb: () => void) {
  themeListeners.add(cb);
  return () => {
    themeListeners.delete(cb);
  };
}
function getThemeSnapshot(): ThemeMode {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}
function getThemeServerSnapshot(): ThemeMode {
  return 'dark';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const [perspective, setPerspective] = useState<PerspectiveMode>('2d');
  const [timeframe, setTimeframe] = useState<TimeframeOption>('365d');

  const applyDomTheme = useCallback((next: ThemeMode) => {
    document.documentElement.classList.toggle('dark', next === 'dark');
    notifyThemeListeners();
  }, []);

  const applyTheme = useCallback(
    (next: ThemeMode) => {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors in restricted contexts
      }
      applyDomTheme(next);
    },
    [applyDomTheme]
  );

  // Follow live OS/device appearance changes when the user hasn't picked a manual override,
  // and keep multiple open tabs synchronized if the saved preference changes.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    const handleSystemChange = (event: MediaQueryListEvent) => {
      if (getSavedTheme() === null) {
        applyDomTheme(event.matches ? 'dark' : 'light');
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const next =
        event.newValue === 'dark' || event.newValue === 'light'
          ? event.newValue
          : getDeviceTheme();
      applyDomTheme(next);
    };

    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleSystemChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(handleSystemChange);
      }
    }
    window.addEventListener('storage', handleStorage);

    return () => {
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleSystemChange);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(handleSystemChange);
        }
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, [applyDomTheme]);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  }, [applyTheme, theme]);

  const togglePerspective = useCallback(() => {
    setPerspective((prev) => (prev === '2d' ? '3d' : '2d'));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme: applyTheme,
      perspective,
      setPerspective,
      togglePerspective,
      timeframe,
      setTimeframe,
    }),
    [applyTheme, perspective, theme, timeframe, togglePerspective, toggleTheme]
  );

  return (
    <AppContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
