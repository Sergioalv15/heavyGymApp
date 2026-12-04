import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import type { SessionExerciseRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { Button, easing, PressableScale, Skeleton, Text, useReducedMotion } from '@/src/ui';

import { isSetCompleted, type SetDraft } from './sessionLogic';
import { SessionSetRow, SET_TABLE } from './SessionSetRow';

const DURATION = 200;

export type SessionExerciseSectionProps = {
  exercise: SessionExerciseRecord;
  readOnly: boolean;
  collapsed: boolean;
  adding: boolean;
  onToggle: (exerciseId: number) => void;
  onAddSet: (exerciseId: number) => void;
  getDraft: (setId: number) => SetDraft | undefined;
  onDraftChange: (setId: number, draft: SetDraft) => void;
  onComplete: (setId: number, draft: SetDraft) => void;
  onDelete: (setId: number) => void;
  onFieldFocus: () => void;
};

/** Column titles of the set table (Serie | kg | Reps | RIR | ✓). No "Anterior": the data layer has no previous values. */
export const SetTableHeader = (): React.JSX.Element => (
  <View
    importantForAccessibility="no-hide-descendants"
    accessibilityElementsHidden
    style={[styles.tableHeader, { gap: SET_TABLE.gap, paddingHorizontal: SET_TABLE.rowPadding }]}
  >
    <Text variant="caption" tone="tertiary" align="center" style={{ width: SET_TABLE.setColumn }}>
      Serie
    </Text>
    <Text variant="caption" tone="tertiary" align="center" style={styles.flex}>
      kg
    </Text>
    <Text variant="caption" tone="tertiary" align="center" style={styles.flex}>
      Reps
    </Text>
    <Text variant="caption" tone="tertiary" align="center" style={styles.flex}>
      RIR
    </Text>
    <View style={{ width: SET_TABLE.checkColumn, alignItems: 'center' }}>
      <Ionicons name="checkmark" size={14} color="transparent" />
    </View>
  </View>
);

/** Exercise block: tappable header (name, progress, chevron) that expands/collapses the set table in 200 ms. */
export const SessionExerciseSection = memo(function SessionExerciseSection({
  exercise,
  readOnly,
  collapsed,
  adding,
  onToggle,
  onAddSet,
  getDraft,
  onDraftChange,
  onComplete,
  onDelete,
  onFieldFocus
}: SessionExerciseSectionProps): React.JSX.Element {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const done = exercise.sets.filter(isSetCompleted).length;
  const total = exercise.sets.length;
  const motionProps = reducedMotion
    ? {}
    : {
        entering: FadeIn.duration(DURATION).easing(easing.standard),
        exiting: FadeOut.duration(DURATION).easing(easing.exit),
        layout: LinearTransition.duration(DURATION).easing(easing.standard)
      };

  return (
    <View style={{ paddingHorizontal: theme.space.gutter, paddingBottom: theme.space.xl }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${exercise.exerciseNameSnapshot}, ${done} de ${total} series`}
        accessibilityState={{ expanded: !collapsed }}
        accessibilityHint={collapsed ? 'Muestra las series' : 'Oculta las series'}
        haptic="selection"
        pressedScale={0.99}
        onPress={() => onToggle(exercise.id)}
        style={[styles.header, { minHeight: theme.size.rowMin, gap: theme.space.xs }]}
      >
        <Text variant="headline" accessibilityRole="header" numberOfLines={2} style={styles.flex}>
          {exercise.exerciseNameSnapshot}
        </Text>
        <Text variant="footnote" tabular tone={total > 0 && done === total ? 'accent' : 'secondary'}>
          {done}/{total}
        </Text>
        <Ionicons
          name={collapsed ? 'chevron-down' : 'chevron-up'}
          size={theme.size.icon.sm}
          color={theme.colors.textTertiary}
        />
      </PressableScale>

      {collapsed ? null : (
        <Animated.View {...motionProps} style={{ gap: theme.space.xxs }}>
          {total === 0 ? (
            <Text variant="callout" tone="secondary" style={{ paddingVertical: theme.space.sm }}>
              Todavía no agregaste series para este ejercicio.
            </Text>
          ) : (
            <>
              <SetTableHeader />
              {exercise.sets.map((set) => (
                <Animated.View key={set.id} {...motionProps}>
                  <SessionSetRow
                    set={set}
                    readOnly={readOnly}
                    getDraft={getDraft}
                    onDraftChange={onDraftChange}
                    onComplete={onComplete}
                    onDelete={onDelete}
                    onFieldFocus={onFieldFocus}
                  />
                </Animated.View>
              ))}
            </>
          )}
          {readOnly ? null : (
            <Button
              label="Añadir serie"
              icon="add"
              variant="secondary"
              size="sm"
              loading={adding}
              haptic="selection"
              accessibilityHint="Añade una serie con los valores de la última"
              onPress={() => onAddSet(exercise.id)}
              style={{ marginTop: theme.space.xs }}
            />
          )}
        </Animated.View>
      )}
    </View>
  );
});

/** Loading placeholder with the same geometry as a section (header + table header + rows + add button). */
export const SessionExerciseSkeleton = ({ rows = 3 }: { rows?: number }): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View style={{ paddingHorizontal: theme.space.gutter, paddingBottom: theme.space.xl, gap: theme.space.xxs }}>
      <View style={[styles.header, { minHeight: theme.size.rowMin }]}>
        <Skeleton width="55%" height={20} />
      </View>
      <View style={[styles.tableHeader, { height: 16 }]} />
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          style={[
            styles.tableHeader,
            { gap: SET_TABLE.gap, paddingHorizontal: SET_TABLE.rowPadding, paddingVertical: 2 }
          ]}
        >
          <Skeleton width={SET_TABLE.setColumn} height={SET_TABLE.rowHeight} radius={theme.radius.control} />
          <Skeleton height={SET_TABLE.rowHeight} radius={theme.radius.input} style={styles.flex} />
          <Skeleton height={SET_TABLE.rowHeight} radius={theme.radius.input} style={styles.flex} />
          <Skeleton height={SET_TABLE.rowHeight} radius={theme.radius.input} style={styles.flex} />
          <Skeleton width={SET_TABLE.checkColumn} height={SET_TABLE.checkColumn} radius={theme.radius.control} />
        </View>
      ))}
      <Skeleton height={theme.size.button.sm} radius={theme.radius.control} style={{ marginTop: theme.space.xs }} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center' },
  tableHeader: { flexDirection: 'row', alignItems: 'center' }
});
