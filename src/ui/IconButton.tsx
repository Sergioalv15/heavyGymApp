import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { PressableScale } from './PressableScale';
import type { HapticKind } from './tokens';

export type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  /** Required: icon-only controls need a spoken name. */
  accessibilityLabel: string;
  onPress: (event: GestureResponderEvent) => void;
  size?: 20 | 24 | 28 | undefined;
  variant?: 'plain' | 'filled' | 'accent' | undefined;
  color?: string | undefined;
  disabled?: boolean | undefined;
  haptic?: HapticKind | undefined;
  accessibilityHint?: string | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

/** 44pt icon-only button (Ionicons) in plain, filled or accent style. */
export const IconButton = ({
  icon,
  accessibilityLabel,
  onPress,
  size = 24,
  variant = 'plain',
  color,
  disabled = false,
  haptic,
  accessibilityHint,
  testID,
  style
}: IconButtonProps): React.JSX.Element => {
  const { theme } = useTheme();
  const bg = variant === 'filled' ? theme.colors.fill : variant === 'accent' ? theme.colors.accent : 'transparent';
  const fg = disabled
    ? theme.colors.textTertiary
    : (color ?? (variant === 'accent' ? theme.colors.onAccent : theme.colors.text));
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      haptic={haptic}
      onPress={onPress}
      testID={testID}
      style={[
        styles.base,
        { width: theme.size.hit, height: theme.size.hit, borderRadius: theme.size.hit / 2, backgroundColor: bg },
        style
      ]}
    >
      <Ionicons name={icon} size={size} color={fg} />
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' }
});
