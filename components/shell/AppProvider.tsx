'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { MotionConfig } from 'motion/react';
import type { TimeframeOption } from '@/types';

type ThemeMode = 'dark' | 'light';
type PerspectiveMode = '2d' | '3d';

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

  const applyTheme = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    if (next === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('hakinexus-theme', next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    themeListeners.forEach((listener) => listener());
  }, []);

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
