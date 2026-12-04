import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type TextInput } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import type { WorkoutSetRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { IconButton, NumericField, Text } from '@/src/ui';

import { draftFromSet, isDraftDirty, isSetCompleted, type SetDraft } from './sessionLogic';

/** Column geometry shared by the table header, the rows and the loading skeleton. */
export const SET_TABLE = {
  setColumn: 36,
  checkColumn: 44,
  gap: 8,
  rowHeight: 50,
  rowPadding: 4
} as const;

export type SessionSetRowProps = {
  set: WorkoutSetRecord;
  readOnly: boolean;
  /** Uncommitted text for a set (survives virtualization and optimistic reverts). */
  getDraft: (setId: number) => SetDraft | undefined;
  onDraftChange: (setId: number, draft: SetDraft) => void;
  onComplete: (setId: number, draft: SetDraft) => void;
  onDelete: (setId: number) => void;
  /** A field of this row gained focus (keeps it above the keyboard). */
  onFieldFocus: () => void;
};

type Field = keyof SetDraft;

/**
 * One set: Serie | kg | Reps | RIR | ✓. Typing stays in local state (no parent re-render); the draft is mirrored
 * to the parent cache and committed by ✓. Swipe left (or the accessibility action on the set number) deletes.
 */
export const SessionSetRow = memo(function SessionSetRow({
  set,
  readOnly,
  getDraft,
  onDraftChange,
  onComplete,
  onDelete,
  onFieldFocus
}: SessionSetRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const c = theme.colors;
  const [source, setSource] = useState(set);
  const [fields, setFields] = useState<SetDraft>(() => getDraft(set.id) ?? draftFromSet(set));
  const [focused, setFocused] = useState(false);
  const repsRef = useRef<TextInput>(null);
  const rirRef = useRef<TextInput>(null);

  // A new record (saved, reverted, reindexed) re-seeds the inputs from the pending draft or the stored values.
  if (source !== set) {
    setSource(set);
    setFields(getDraft(set.id) ?? draftFromSet(set));
  }

  const completed = isSetCompleted(set);
  const dirty = isDraftDirty(fields, set);

  const change = useCallback(
    (field: Field, value: string) => {
      setFields((previous) => {
        const next = { ...previous, [field]: value };
        onDraftChange(set.id, next);
        return next;
      });
    },
    [onDraftChange, set.id]
  );

  const handleFocus = useCallback(() => {
    setFocused(true);
    onFieldFocus();
  }, [onFieldFocus]);
  const handleBlur = useCallback(() => setFocused(false), []);

  const rowBackground = completed ? c.accentSubtle : focused ? c.surface : 'transparent';

  // ReanimatedSwipeable mounts its actions with every row (hidden at opacity 0), so the action is a plain Pressable
  // with opacity feedback: no per-row shared value or animated-style mapper.
  const renderRightActions = useCallback(
    (_progress: unknown, _translation: unknown, methods: SwipeableMethods) => (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Eliminar"
        accessibilityHint={`Elimina la serie ${set.setIndex}`}
        onPress={() => {
          methods.close();
          onDelete(set.id);
        }}
        style={({ pressed }) => [
          styles.deleteAction,
          {
            backgroundColor: c.surfaceRaised,
            borderRadius: theme.radius.control,
            marginLeft: theme.space.xs,
            opacity: pressed ? theme.motion.press.opacity : 1
          }
        ]}
      >
        <Ionicons name="trash-outline" size={theme.size.icon.sm} color={c.danger} />
        <Text variant="caption" tone="danger">
          Eliminar
        </Text>
      </Pressable>
    ),
    [
      c.danger,
      c.surfaceRaised,
      onDelete,
      set.id,
      set.setIndex,
      theme.motion.press.opacity,
      theme.radius.control,
      theme.size.icon.sm,
      theme.space.xs
    ]
  );

  const cell = (field: Field, label: string, placeholder: string) => {
    const value = fields[field];
    return (
      <View
        accessible
        accessibilityLabel={`${label}: ${value === '' ? 'sin dato' : value}`}
        style={[styles.cell, { minHeight: SET_TABLE.rowHeight }]}
      >
        <Text variant="body" tabular align="center" tone={value === '' ? 'tertiary' : 'primary'}>
          {value === '' ? placeholder : value}
        </Text>
      </View>
    );
  };

  const content = (
    <View
      style={[
        styles.row,
        {
          gap: SET_TABLE.gap,
          paddingHorizontal: SET_TABLE.rowPadding,
          paddingVertical: 2,
          borderRadius: theme.radius.control,
          backgroundColor: rowBackground
        }
      ]}
    >
      <View
        accessible
        accessibilityLabel={`Serie ${set.setIndex}${completed ? ', completada' : ''}`}
        accessibilityActions={readOnly ? undefined : [{ name: 'delete', label: 'Eliminar' }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'delete') onDelete(set.id);
        }}
        style={[styles.setColumn, { width: SET_TABLE.setColumn }]}
      >
        <Text variant="headline" tabular tone={completed ? 'accent' : 'secondary'}>
          {set.setIndex}
        </Text>
      </View>

      {readOnly ? (
        <>
          {cell('weight', 'Peso', '–')}
          {cell('reps', 'Reps', '–')}
          {cell('rir', 'RIR', '–')}
          <View style={[styles.check, { width: SET_TABLE.checkColumn }]}>
            {completed ? (
              <Ionicons
                name="checkmark-circle"
                size={theme.size.icon.md}
                color={c.accent}
                accessibilityLabel="Completada"
              />
            ) : null}
          </View>
        </>
      ) : (
        <>
          <NumericField
            accessibilityLabel="Peso"
            placeholder="kg"
            decimal
            centered
            value={fields.weight}
            onChangeText={(value) => change('weight', value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => repsRef.current?.focus()}
            containerStyle={styles.cell}
            inputStyle={styles.input}
          />
          <NumericField
            ref={repsRef}
            accessibilityLabel="Reps"
            placeholder="reps"
            decimal={false}
            centered
            value={fields.reps}
            onChangeText={(value) => change('reps', value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => rirRef.current?.focus()}
            containerStyle={styles.cell}
            inputStyle={styles.input}
          />
          <NumericField
            ref={rirRef}
            accessibilityLabel="RIR"
            placeholder="RIR"
            decimal={false}
            centered
            value={fields.rir}
            onChangeText={(value) => change('rir', value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            returnKeyType="done"
            containerStyle={styles.cell}
            inputStyle={styles.input}
          />
          <IconButton
            icon="checkmark"
            size={24}
            accessibilityLabel="Guardar"
            accessibilityHint={
              completed && !dirty
                ? `La serie ${set.setIndex} ya está guardada`
                : `Guarda y completa la serie ${set.setIndex}`
            }
            variant={completed && !dirty ? 'accent' : 'filled'}
            color={completed && dirty ? c.accent : undefined}
            onPress={() => onComplete(set.id, fields)}
            style={{ width: SET_TABLE.checkColumn, height: SET_TABLE.checkColumn, borderRadius: theme.radius.control }}
          />
        </>
      )}
    </View>
  );

  if (readOnly) {
    return content;
  }

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={renderRightActions}
    >
      {content}
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  setColumn: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  cell: { flex: 1, alignItems: 'stretch', justifyContent: 'center' },
  input: { paddingHorizontal: 4 },
  check: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  deleteAction: { width: 88, alignItems: 'center', justifyContent: 'center', gap: 2 }
});
