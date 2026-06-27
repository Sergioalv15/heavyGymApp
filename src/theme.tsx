import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useColorScheme } from 'react-native';

import { createGymRepository, type AppThemeMode } from './db/gymRepository';

type ThemeColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  border: string;
  backdrop: string;
  success: string;
  danger: string;
};

type ThemeTokens = {
  mode: AppThemeMode;
  colors: ThemeColors;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
  };
};

type ThemeContextValue = {
  theme: ThemeTokens;
  mode: AppThemeMode;
  isReady: boolean;
  setMode: (mode: AppThemeMode) => Promise<void>;
  toggleMode: () => Promise<void>;
};

const lightColors: ThemeColors = {
  background: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF1F8',
  text: '#141A2B',
  textMuted: '#53607A',
  primary: '#3659F3',
  onPrimary: '#FFFFFF',
  border: '#DDE2EF',
  backdrop: 'rgba(8, 12, 20, 0.35)',
  success: '#127A43',
  danger: '#B42318'
};

const darkColors: ThemeColors = {
  background: '#0D111A',
  surface: '#161D2B',
  surfaceMuted: '#1E2738',
  text: '#F2F5FF',
  textMuted: '#AAB6D2',
  primary: '#7D96FF',
  onPrimary: '#0D111A',
  border: '#2A3650',
  backdrop: 'rgba(0, 0, 0, 0.55)',
  success: '#3ECF8E',
  danger: '#F97066'
};

const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const radius = { sm: 8, md: 12, lg: 16 };

const buildTheme = (mode: AppThemeMode): ThemeTokens => ({
  mode,
  colors: mode === 'dark' ? darkColors : lightColors,
  spacing,
  radius
});

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider = ({ children }: PropsWithChildren): React.JSX.Element => {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const systemColorScheme = useColorScheme();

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

  const mode = persistedMode ?? (systemColorScheme === 'dark' ? 'dark' : 'light');

  const setMode = useCallback(
    async (nextMode: AppThemeMode): Promise<void> => {
      setPersistedMode(nextMode);
      await repository.setAppThemeMode(nextMode);
    },
    [repository]
  );

  const toggleMode = useCallback(async (): Promise<void> => {
    const next = mode === 'light' ? 'dark' : 'light';
    await setMode(next);
  }, [mode, setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: buildTheme(mode),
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

export const colors = lightColors;
