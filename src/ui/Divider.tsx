import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';

export type DividerProps = { inset?: number | undefined; style?: StyleProp<ViewStyle> | undefined };

/** Hairline separator, optionally inset from the leading edge. */
export const Divider = ({ inset = 0, style }: DividerProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ height: StyleSheet.hairlineWidth, marginLeft: inset, backgroundColor: theme.colors.separator }, style]}
    />
  );
};
