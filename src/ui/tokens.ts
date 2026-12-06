/**
 * Heavy design tokens — the single source of truth for colour, type, space, radius, size, motion and haptics.
 * Values follow the "Design system brief" in odd/tasks/premium-redesign.md. Screens read them through useTheme().
 */
import type { TextStyle, ViewStyle } from 'react-native';

export type ColorScheme = 'dark' | 'light';

/** Semantic colours. Accent marks the primary action, selection, progress and completed sets only. */
export type SemanticColors = {
  background: string;
  surface: string;
  surfaceRaised: string;
  /** Inputs and controls. */
  fill: string;
  separator: string;
  text: string;
  textSecondary: string;
  /** Placeholders, disabled labels, meta. Not for body copy. */
  textTertiary: string;
  accent: string;
  onAccent: string;
  accentSubtle: string;
  success: string;
  danger: string;
  warning: string;
  scrim: string;
  /** Thumb of on/off switches (white on both palettes, like the platform). */
  switchThumb: string;
};

export const palettes: Record<ColorScheme, SemanticColors> = {
  dark: {
    background: '#0B0B0C',
    surface: '#161618',
    surfaceRaised: '#1F1F22',
    fill: '#26262A',
    separator: 'rgba(255,255,255,0.08)',
    text: '#F5F5F7',
    textSecondary: '#A1A1A6',
    textTertiary: '#6E6E73',
    accent: '#FF6A1F',
    onAccent: '#0B0B0C',
    accentSubtle: 'rgba(255,106,31,0.14)',
    success: '#30D158',
    danger: '#FF453A',
    warning: '#FFD60A',
    scrim: 'rgba(0,0,0,0.5)',
    switchThumb: '#FFFFFF'
  },
  light: {
    background: '#F2F2F7',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    fill: '#E9E9EE',
    separator: 'rgba(0,0,0,0.08)',
    text: '#111113',
    textSecondary: '#6B6B70',
    textTertiary: '#9A9AA0',
    accent: '#C2410C',
    onAccent: '#FFFFFF',
    accentSubtle: 'rgba(194, 65, 12, 0.12)',
    success: '#248A3D',
    danger: '#D70015',
    // Not in the brief: iOS-style dark amber, legible on white.
    warning: '#B25000',
    // Not in the brief: lighter scrim over the light palette.
    scrim: 'rgba(0,0,0,0.4)',
    switchThumb: '#FFFFFF'
  }
};

export type TextVariant =
  'largeTitle' | 'title1' | 'title2' | 'headline' | 'body' | 'callout' | 'subhead' | 'footnote' | 'caption';

/** Type scale on the platform system font (SF Pro / Roboto): no fontFamily, no uppercase, no letter-spacing. */
export const typeScale: Record<TextVariant, TextStyle> = {
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title1: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  title2: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' }
};

/** Numbers always use tabular figures. */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

/** Returns `style` with tabular figures applied. */
export const tabular = (style: TextStyle): TextStyle => ({ ...style, fontVariant: ['tabular-nums'] });

/** 4pt spacing scale. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  /** Horizontal screen gutter. */
  gutter: 16
} as const;

export const radius = {
  /** Buttons, chips, segmented controls. */
  control: 8,
  /** Grouped inset lists. */
  group: 12,
  input: 12,
  /** Large surfaces. */
  surface: 16,
  /** Bottom sheet top corners. */
  sheet: 24,
  pill: 999
} as const;

export const size = {
  /** Minimum touch target. */
  hit: 44,
  /** List row minimum height. */
  rowMin: 52,
  icon: { sm: 20, md: 24, lg: 28 },
  button: { sm: 44, md: 50, lg: 56 },
  /** Visual height of chips and segments; hitSlop brings them to `hit`. */
  control: 36,
  hairline: 1
} as const;

export const bezier = {
  standard: [0.2, 0, 0, 1],
  exit: [0.4, 0, 1, 1]
} as const;

/**
 * Motion tokens. Bezier control points live here as plain tuples so tokens stay importable without the
 * reanimated runtime (jest); the reanimated Easing.bezier curves are built from them in src/ui/motion.ts.
 */
export const motion = {
  duration: { press: 120, state: 200, enter: 280 },
  bezier,
  /** Sheets and drag release. */
  spring: { damping: 20, stiffness: 260, mass: 1 },
  press: { scale: 0.97, opacity: 0.9 }
} as const;

/** Only the bottom sheet casts a shadow. */
export const elevation: { sheet: ViewStyle } = {
  sheet: { boxShadow: '0px -4px 24px rgba(0, 0, 0, 0.28)' }
};

/** Semantic haptic → expo-haptics call. Fired through triggerHaptic (src/ui/haptics.ts) only. */
export const hapticMap = {
  /** Picker / chip / segment change. */
  selection: 'selection',
  /** Primary confirm. */
  confirm: 'impactLight',
  /** Set completed, workout finished. */
  success: 'notificationSuccess',
  /** Destructive confirm. */
  warning: 'notificationWarning'
} as const;

export type HapticKind = keyof typeof hapticMap;

export type Tokens = {
  colors: SemanticColors;
  text: Record<TextVariant, TextStyle>;
  space: typeof space;
  radius: typeof radius;
  size: typeof size;
  motion: typeof motion;
  elevation: typeof elevation;
};

export const tokensFor = (scheme: ColorScheme): Tokens => ({
  colors: palettes[scheme],
  text: typeScale,
  space,
  radius,
  size,
  motion,
  elevation
});
