import { memo } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { IconButton, Text } from '@/src/ui';
import type { RoutineBlock } from './routineEditorLogic';

export type RoutineBlockRowProps = {
  block: RoutineBlock;
  index: number;
  count: number;
  rowStyle: ViewStyle;
  onMoveUp: (key: string) => void;
  onMoveDown: (key: string) => void;
  onRemove: (key: string) => void;
};

/** Ordered routine block: position number, exercise name, up/down reorder and a trailing remove action. */
export const RoutineBlockRow = memo(function RoutineBlockRow({
  block,
  index,
  count,
  rowStyle,
  onMoveUp,
  onMoveDown,
  onRemove
}: RoutineBlockRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const position = index + 1;
  return (
    <View
      style={[
        rowStyle,
        styles.row,
        { minHeight: theme.size.rowMin, paddingLeft: theme.space.md, paddingRight: theme.space.xxs }
      ]}
    >
      <View
        accessible
        accessibilityLabel={`Bloque ${position}, ${block.exerciseName}`}
        style={[styles.body, { gap: theme.space.sm, paddingVertical: theme.space.xs }]}
      >
        <Text variant="headline" tone="secondary" tabular style={styles.position}>
          {position}
        </Text>
        <Text variant="body" numberOfLines={2} style={styles.name}>
          {block.exerciseName}
        </Text>
      </View>
      <IconButton
        icon="chevron-up"
        size={20}
        accessibilityLabel={`Subir ${block.exerciseName}`}
        disabled={index === 0}
        haptic="selection"
        onPress={() => onMoveUp(block.key)}
      />
      <IconButton
        icon="chevron-down"
        size={20}
        accessibilityLabel={`Bajar ${block.exerciseName}`}
        disabled={index === count - 1}
        haptic="selection"
        onPress={() => onMoveDown(block.key)}
      />
      <IconButton
        icon="remove-circle-outline"
        size={20}
        color={theme.colors.danger}
        accessibilityLabel={`Quitar ${block.exerciseName}`}
        onPress={() => onRemove(block.key)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  position: { minWidth: 24 },
  name: { flex: 1 }
});
