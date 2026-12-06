import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import type { SemanticColors, TextVariant } from './tokens';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'onAccent' | 'danger' | 'success';

export type TextProps = RNTextProps & {
  variant?: TextVariant | undefined;
  tone?: TextTone | undefined;
  /** Explicit colour; wins over tone. */
  color?: string | undefined;
  /** Tabular figures for numbers. */
  tabular?: boolean | undefined;
  align?: TextStyle['textAlign'] | undefined;
};

const toneKey: Record<TextTone, keyof SemanticColors> = {
  primary: 'text',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  accent: 'accent',
  onAccent: 'onAccent',
  danger: 'danger',
  success: 'success'
};

/** Themed text on the system font with a type-scale variant (default body). */
export const Text = ({
  variant = 'body',
  tone = 'primary',
  color,
  tabular = false,
  align,
  style,
  maxFontSizeMultiplier = 1.6,
  ...rest
}: TextProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...rest}
      style={[
        theme.text[variant],
        { color: color ?? theme.colors[toneKey[tone]] },
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        align != null ? { textAlign: align } : null,
        style
      ]}
    />
  );
};
