import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useColorScheme, type TextStyle } from 'react-native';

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
  /** Blue-black ink band / inverse surface. */
  ink: string;
  onInk: string;
  /** Hairline rule between rows. */
  rule: string;
  /** 2px bar rule that opens and closes a section. */
  ruleStrong: string;
  /** Darker accent, legible on paper (underlines, focus, success). */
  accentDeep: string;
  focus: string;
};

type ThemeFonts = {
  display: string;
  body: string;
  bodyMedium: string;
  mono: string;
};

type ThemeType = {
  display: TextStyle;
  title: TextStyle;
  figure: TextStyle;
  body: TextStyle;
  bodyStrong: TextStyle;
  label: TextStyle;
  mono: TextStyle;
  button: TextStyle;
};

type ThemeTokens = {
  mode: AppThemeMode;
  colors: ThemeColors;
  fonts: ThemeFonts;
  type: ThemeType;
  rules: {
    hair: number;
    bar: number;
  };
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

/*
 * Hallmark · theme: Sport (dealt 3/3, seed heavy-gym-workout-logger-c646·71f03942·2026-12-04·r0)
 * shape: app screen · redesign: full · genre: modern-minimal · tone: utilitarian / technical
 * critique: a training sheet, not a fitness ad — condensed caps and figures, rules instead of boxes, volt only as a fill under ink.
 */
const VOLT = '#D2F03C';

const lightColors: ThemeColors = {
  background: '#EEF1F4',
  surface: '#F8FAFB',
  surfaceMuted: '#E2E6EA',
  text: '#0B1430',
  textMuted: '#5A6270',
  primary: VOLT,
  onPrimary: '#0B1430',
  border: '#B9BEC3',
  backdrop: 'rgba(11, 20, 48, 0.45)',
  success: '#4F7A12',
  danger: '#B42318',
  ink: '#0B1430',
  onInk: '#F8FAFB',
  rule: '#C9CED4',
  ruleStrong: '#2E3E5C',
  accentDeep: '#4F7A12',
  focus: '#4F7A12'
};

const darkColors: ThemeColors = {
  background: '#080E22',
  surface: '#0F1730',
  surfaceMuted: '#18223F',
  text: '#EEF1F5',
  textMuted: '#9AA3B5',
  primary: VOLT,
  onPrimary: '#0B1430',
  border: '#2C3858',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  success: '#B5D63A',
  danger: '#FF8A7A',
  ink: '#EEF1F5',
  onInk: '#0B1430',
  rule: '#243050',
  ruleStrong: '#8A97B5',
  accentDeep: '#B5D63A',
  focus: VOLT
};

const fonts: ThemeFonts = {
  display: 'SairaCondensed_800ExtraBold',
  body: 'AlbertSans_400Regular',
  bodyMedium: 'AlbertSans_500Medium',
  mono: 'JetBrainsMono_500Medium'
};

// App-screen scale (ratio ~1.18): 12 · 14 · 16 · 19 · 22 · 26 · 32 · 40
const type: ThemeType = {
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 33, textTransform: 'uppercase', letterSpacing: -0.4 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 23, textTransform: 'uppercase', letterSpacing: -0.2 },
  figure: { fontFamily: fonts.display, fontSize: 40, lineHeight: 38, fontVariant: ['tabular-nums'] },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19 },
  mono: { fontFamily: fonts.mono, fontSize: 16, lineHeight: 20, fontVariant: ['tabular-nums'] },
  button: { fontFamily: fonts.display, fontSize: 19, lineHeight: 22, textTransform: 'uppercase' }
};

const rules = { hair: 1, bar: 2 };
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const radius = { sm: 4, md: 4, lg: 4 };

const buildTheme = (mode: AppThemeMode): ThemeTokens => ({
  mode,
  colors: mode === 'dark' ? darkColors : lightColors,
  fonts,
  type,
  rules,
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
