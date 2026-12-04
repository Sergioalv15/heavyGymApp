import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type ChipProps = {
  label: string;
  selected?: boolean | undefined;
  onPress?: (() => void) | undefined;
  icon?: keyof typeof Ionicons.glyphMap | undefined;
  disabled?: boolean | undefined;
  accessibilityLabel?: string | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

/** Selectable chip (filters, muscle groups) with selection haptic; accent-subtle when selected. */
export const Chip = ({
  label,
  selected = false,
  onPress,
  icon,
  disabled = false,
  accessibilityLabel,
  testID,
  style
}: ChipProps): React.JSX.Element => {
  const { theme } = useTheme();
  const fg = disabled ? theme.colors.textTertiary : selected ? theme.colors.accent : theme.colors.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled || onPress == null}
      haptic="selection"
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      testID={testID}
      style={[
        styles.chip,
        {
          minHeight: theme.size.control,
          paddingHorizontal: theme.space.sm,
          borderRadius: theme.radius.control,
          backgroundColor: selected ? theme.colors.accentSubtle : theme.colors.fill
        },
        style
      ]}
    >
      {icon != null ? <Ionicons name={icon} size={16} color={fg} /> : null}
      <Text variant="subhead" color={fg} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }
});
