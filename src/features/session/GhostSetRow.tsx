import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/src/theme';
import { Text } from '@/src/ui';

import type { GhostSet } from './ghostSets';
import { SET_TABLE } from './SessionSetRow';

const formatValue = (value: number | null): string => (value == null ? '–' : String(value).replace('.', ','));

/**
 * Informative row with what was done at this position last time (or the best mark): dashed, muted, no inputs and
 * no ✓, so it never reads as a logged set. Same column geometry as SessionSetRow.
 */
export const GhostSetRow = memo(function GhostSetRow({
  ghost,
  tag
}: {
  ghost: GhostSet;
  /** Short source under the ✓ column: the last session day, or "Mejor". */
  tag: string;
}): React.JSX.Element {
  const { theme } = useTheme();
  const best = ghost.source === 'best';
  const tone = best ? 'accent' : 'tertiary';
  const borderColor = best ? theme.colors.accent : theme.colors.textTertiary;

  const cell = (value: number | null) => (
    <View
      style={[styles.cell, { minHeight: SET_TABLE.rowHeight - 10, borderRadius: theme.radius.control, borderColor }]}
    >
      <Text variant="body" tabular align="center" tone={tone}>
        {formatValue(value)}
      </Text>
    </View>
  );

  return (
    <View
      accessible
      accessibilityLabel={`Serie ${ghost.setIndex} de referencia${best ? ', mejor marca' : ', última sesión'}: ${formatValue(ghost.weight)} kg, ${formatValue(ghost.reps)} repeticiones, RIR ${formatValue(ghost.rir)}`}
      testID={`ghost-set-${ghost.setIndex}`}
      style={[
        styles.row,
        // Muted as a whole so even the accent-tinted best mark stays below real sets.
        { gap: SET_TABLE.gap, paddingHorizontal: SET_TABLE.rowPadding, paddingVertical: 2, opacity: best ? 0.7 : 1 }
      ]}
    >
      <View style={[styles.center, { width: SET_TABLE.setColumn, minHeight: SET_TABLE.rowHeight - 6 }]}>
        <Text variant="callout" tabular tone="tertiary">
          {ghost.setIndex}
        </Text>
      </View>
      {cell(ghost.weight)}
      {cell(ghost.reps)}
      {cell(ghost.rir)}
      <View style={[styles.center, { width: SET_TABLE.checkColumn }]}>
        <Text variant="caption" tone={tone} align="center" numberOfLines={1}>
          {best ? 'Mejor' : tag}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1, justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed' }
});
