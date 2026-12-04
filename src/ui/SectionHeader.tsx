import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';

export type SectionHeaderProps = {
  title: string;
  /** Optional trailing text action (e.g. "Ver todo"). */
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  style?: StyleProp<ViewStyle> | undefined;
  testID?: string | undefined;
};

/** Section title (title2, accessibility header) with an optional trailing tertiary action. */
export const SectionHeader = ({
  title,
  actionLabel,
  onAction,
  style,
  testID
}: SectionHeaderProps): React.JSX.Element => (
  <View style={[styles.row, style]} testID={testID}>
    <Text variant="title2" accessibilityRole="header" style={styles.title}>
      {title}
    </Text>
    {actionLabel != null && onAction != null ? (
      <Button label={actionLabel} onPress={() => onAction()} variant="tertiary" size="sm" />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, gap: 12 },
  title: { flex: 1 }
});
