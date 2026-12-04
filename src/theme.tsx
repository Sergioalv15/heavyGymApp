import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { Platform, StyleSheet, type TextStyle } from 'react-native';

import { createGymRepository, type AppThemeMode } from './db/gymRepository';
import {
  elevation,
  motion,
  palettes,
  radius as radiusTokens,
  size,
  space,
  tabular,
  typeScale,
  type SemanticColors,
  type TextVariant
} from './ui/tokens';

/** @deprecated legacy — removed after T6 */
type LegacyColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  border: string;
  backdrop: string;
  ink: string;
  onInk: string;
  rule: string;
  ruleStrong: string;
  accentDeep: string;
  focus: string;
};

/** @deprecated legacy — removed after T6 */
type ThemeFonts = {
  display: string;
  body: string;
  bodyMedium: string;
  mono: string;
};

/** @deprecated legacy — removed after T6 */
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

export type ThemeTokens = {
  mode: AppThemeMode;
  /** Semantic colours (see src/ui/tokens.ts) plus deprecated legacy keys. */
  colors: SemanticColors & LegacyColors;
  /** Type scale variants. */
  text: Record<TextVariant, TextStyle>;
  space: typeof space;
  /** New radius tokens plus deprecated legacy keys sm/md/lg. */
  radius: typeof radiusTokens & {
    /** @deprecated legacy — removed after T6 */
    sm: number;
    /** @deprecated legacy — removed after T6 */
    md: number;
    /** @deprecated legacy — removed after T6 */
    lg: number;
  };
  size: typeof size;
  motion: typeof motion;
  elevation: typeof elevation;
  /** @deprecated legacy — removed after T6 */
  fonts: ThemeFonts;
  /** @deprecated legacy — removed after T6 */
  type: ThemeType;
  /** @deprecated legacy — removed after T6 */
  rules: { hair: number; bar: number };
  /** @deprecated legacy — removed after T6 */
  spacing: { xs: number; sm: number; md: number; lg: number; xl: number };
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

/** @deprecated legacy — removed after T6. Old Sport keys mapped onto the semantic palette. */
const legacyColors = (c: SemanticColors): LegacyColors => ({
  background: c.background,
  surface: c.surface,
  surfaceMuted: c.fill,
  textMuted: c.textSecondary,
  primary: c.accent,
  onPrimary: c.onAccent,
  border: c.separator,
  backdrop: c.scrim,
  ink: c.text,
  onInk: c.background,
  rule: c.separator,
  ruleStrong: c.separator,
  accentDeep: c.accent,
  focus: c.accent
});

/** @deprecated legacy — removed after T6. System family names only (no bundled fonts). */
const systemFamily = Platform.select({ android: 'sans-serif', default: 'System' });
const fonts: ThemeFonts = {
  display: systemFamily,
  body: systemFamily,
  bodyMedium: Platform.select({ android: 'sans-serif-medium', default: 'System' }),
  mono: systemFamily
};

/** @deprecated legacy — removed after T6 */
const type: ThemeType = {
  display: typeScale.largeTitle,
  title: typeScale.title2,
  figure: tabular(typeScale.largeTitle),
  body: typeScale.body,
  bodyStrong: typeScale.headline,
  label: typeScale.subhead,
  mono: tabular(typeScale.body),
  button: typeScale.headline
};

const buildTheme = (mode: AppThemeMode): ThemeTokens => {
  const palette = palettes[mode];
  return {
    mode,
    colors: { ...legacyColors(palette), ...palette },
    text: typeScale,
    space,
    radius: { ...radiusTokens, sm: radiusTokens.control, md: radiusTokens.group, lg: radiusTokens.surface },
    size,
    motion,
    elevation,
    fonts,
    type,
    rules: { hair: StyleSheet.hairlineWidth, bar: 1 },
    spacing: { xs: space.xxs, sm: space.xs, md: space.md, lg: space.xl, xl: space.xxl }
  };
};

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

/** @deprecated legacy — removed after T6 */
export const colors = themes[DEFAULT_THEME_MODE].colors;
