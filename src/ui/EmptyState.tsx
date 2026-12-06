import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { Button } from './Button';
import { Text } from './Text';

export type EmptyStateProps = {
  title: string;
  description?: string | undefined;
  icon?: keyof typeof Ionicons.glyphMap | undefined;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

/** Centered empty state: icon, title, description and one primary action. */
export const EmptyState = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  testID,
  style
}: EmptyStateProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.root,
        { paddingVertical: theme.space.xxl, paddingHorizontal: theme.space.xl, gap: theme.space.xs },
        style
      ]}
    >
      {icon != null ? (
        <Ionicons name={icon} size={40} color={theme.colors.textTertiary} style={{ marginBottom: theme.space.xs }} />
      ) : null}
      <Text variant="title2" align="center" accessibilityRole="header">
        {title}
      </Text>
      {description != null ? (
        <Text variant="callout" tone="secondary" align="center">
          {description}
        </Text>
      ) : null}
      {actionLabel != null && onAction != null ? (
        <Button label={actionLabel} onPress={() => onAction()} style={{ marginTop: theme.space.md }} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' }
});
