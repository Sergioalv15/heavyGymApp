import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { Button } from './Button';
import { Text } from './Text';

export type ErrorStateProps = {
  title?: string | undefined;
  description?: string | undefined;
  onRetry?: (() => void) | undefined;
  retryLabel?: string | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

/** Error state announced as an alert, with an optional retry. */
export const ErrorState = ({
  title = 'No se pudo cargar',
  description,
  onRetry,
  retryLabel = 'Reintentar',
  testID,
  style
}: ErrorStateProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      testID={testID}
      style={[
        styles.root,
        { paddingVertical: theme.space.xxl, paddingHorizontal: theme.space.xl, gap: theme.space.xs },
        style
      ]}
    >
      <Ionicons name="alert-circle-outline" size={40} color={theme.colors.danger} />
      <Text variant="headline" align="center">
        {title}
      </Text>
      {description != null ? (
        <Text variant="callout" tone="secondary" align="center">
          {description}
        </Text>
      ) : null}
      {onRetry != null ? (
        <Button
          label={retryLabel}
          variant="secondary"
          onPress={() => onRetry()}
          style={{ marginTop: theme.space.md }}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' }
});
