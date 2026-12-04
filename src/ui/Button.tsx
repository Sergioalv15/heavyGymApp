import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle
} from 'react-native';

import { useTheme } from '@/src/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import type { HapticKind } from './tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  disabled?: boolean | undefined;
  loading?: boolean | undefined;
  fullWidth?: boolean | undefined;
  /** Leading Ionicons glyph. */
  icon?: keyof typeof Ionicons.glyphMap | undefined;
  /** Defaults to 'confirm' for primary, none otherwise. */
  haptic?: HapticKind | null | undefined;
  accessibilityLabel?: string | undefined;
  accessibilityHint?: string | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

/** Button in four variants (primary/secondary/tertiary/destructive), three sizes, loading and disabled states. */
export const Button = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  haptic,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style
}: ButtonProps): React.JSX.Element => {
  const { theme } = useTheme();
  const c = theme.colors;
  const inactive = disabled || loading;

  const palette: Record<ButtonVariant, { bg: string; fg: string }> = {
    primary: { bg: c.accent, fg: c.onAccent },
    secondary: { bg: c.fill, fg: c.text },
    tertiary: { bg: 'transparent', fg: c.accent },
    destructive: { bg: c.surfaceRaised, fg: c.danger }
  };
  const { bg, fg } = disabled
    ? { bg: variant === 'tertiary' ? 'transparent' : c.fill, fg: c.textTertiary }
    : palette[variant];
  const resolvedHaptic = haptic === undefined ? (variant === 'primary' ? 'confirm' : undefined) : (haptic ?? undefined);
  const height = theme.size.button[size];

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      disabled={inactive}
      haptic={resolvedHaptic}
      onPress={onPress}
      style={[
        styles.base,
        {
          minHeight: height,
          paddingHorizontal: size === 'sm' ? theme.space.sm : theme.space.md,
          borderRadius: size === 'sm' ? theme.radius.control : theme.radius.group,
          backgroundColor: bg
        },
        fullWidth ? styles.fullWidth : null,
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} accessibilityElementsHidden importantForAccessibility="no" />
      ) : (
        <View style={styles.content}>
          {icon != null ? <Ionicons name={icon} size={theme.size.icon.sm} color={fg} /> : null}
          <Text variant={size === 'sm' ? 'subhead' : 'headline'} color={fg} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 }
});
