import { useCallback } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { Divider, Skeleton } from '@/src/ui';

/** Rounds the first/last row so consecutive FlatList rows read as one inset grouped list. */
export const useGroupedRowStyle = (): ((index: number, count: number) => ViewStyle) => {
  const { theme } = useTheme();
  return useCallback(
    (index: number, count: number): ViewStyle => ({
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: index === 0 ? theme.radius.group : 0,
      borderTopRightRadius: index === 0 ? theme.radius.group : 0,
      borderBottomLeftRadius: index === count - 1 ? theme.radius.group : 0,
      borderBottomRightRadius: index === count - 1 ? theme.radius.group : 0,
      overflow: 'hidden'
    }),
    [theme]
  );
};

/** Hairline between grouped rows, inset like ListGroup. */
export const GroupedRowSeparator = (): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View style={{ backgroundColor: theme.colors.surface }}>
      <Divider inset={theme.space.md} />
    </View>
  );
};

/** Grouped-list placeholder with the same row geometry as the loaded list. */
export const GroupedListSkeleton = ({
  rows = 4,
  accessibilityLabel = 'Cargando'
}: {
  rows?: number;
  accessibilityLabel?: string;
}): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{ backgroundColor: theme.colors.surface, borderRadius: theme.radius.group, padding: theme.space.md }}
    >
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={[styles.row, { gap: theme.space.xs, minHeight: theme.size.rowMin }]}>
          <Skeleton width="60%" height={16} />
          <Skeleton width="30%" height={12} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { justifyContent: 'center' }
});
