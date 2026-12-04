import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import type { TextStyle } from 'react-native';

import { createGymRepository, type AppThemeMode } from './db/gymRepository';
import {
  elevation,
  motion,
  palettes,
  radius as radiusTokens,
  size,
  space,
  typeScale,
  type SemanticColors,
  type TextVariant
} from './ui/tokens';

export type ThemeTokens = {
  mode: AppThemeMode;
  /** Semantic colours (see src/ui/tokens.ts). */
  colors: SemanticColors;
  /** Type scale variants. */
  text: Record<TextVariant, TextStyle>;
  space: typeof space;
  radius: typeof radiusTokens;
  size: typeof size;
  motion: typeof motion;
  elevation: typeof elevation;
};

type ThemeContextValue = {
  theme: ThemeTokens;
  mode: AppThemeMode;
  isReady: boolean;
  setMode: (mode: AppThemeMode) => Promise<void>;
  toggleMode: () => Promise<void>;
};

/** Mode used when nothing is persisted (or the read fails). */
export const DEFAULT_THEME_MODE: AppThemeMode = 'dark';

const buildTheme = (mode: AppThemeMode): ThemeTokens => ({
  mode,
  colors: palettes[mode],
  text: typeScale,
  space,
  radius: radiusTokens,
  size,
  motion,
  elevation
});

const themes: Record<AppThemeMode, ThemeTokens> = { dark: buildTheme('dark'), light: buildTheme('light') };

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider = ({ children }: PropsWithChildren): React.JSX.Element => {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);

  const [persistedMode, setPersistedMode] = useState<AppThemeMode | null | undefined>(undefined);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadTheme = async () => {
      try {
        const mode = await repository.getAppThemeMode();
        if (!cancelled) {
          setPersistedMode(mode);
        }
      } catch {
        if (!cancelled) {
          setPersistedMode(null);
        }
      } finally {
        if (!cancelled) {
          setIsReady(true);
        }
      }
    };

    loadTheme();
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const mode = persistedMode ?? DEFAULT_THEME_MODE;

  const setMode = useCallback(
    async (nextMode: AppThemeMode): Promise<void> => {
      const previousMode = persistedMode;
      setPersistedMode(nextMode);
      try {
        await repository.setAppThemeMode(nextMode);
      } catch {
        // Persistence failed: revert so the UI matches what is stored, without an unhandled rejection.
        setPersistedMode(previousMode);
      }
    },
    [persistedMode, repository]
  );

  const toggleMode = useCallback(async (): Promise<void> => {
    const next = mode === 'light' ? 'dark' : 'light';
    await setMode(next);
  }, [mode, setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: themes[mode],
      mode,
      isReady,
      setMode,
      toggleMode
    }),
    [mode, isReady, setMode, toggleMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (context == null) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
