import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View, type ListRenderItem } from 'react-native';

import { getMuscleGroupLabel, MUSCLE_GROUPS } from '@/src/constants/muscleGroups';
import type { ExerciseRecord } from '@/src/db/gymRepository';
import { filterExercises, type GroupFilter } from '@/src/features/exercises/exerciseLogic';
import { useTheme } from '@/src/theme';
import { BottomSheet, Button, Chip, Divider, EmptyState, PressableScale, Text, TextField } from '@/src/ui';
import { toggleSelection } from './routineEditorLogic';

export type AddExercisesSheetProps = {
  visible: boolean;
  exercises: readonly ExerciseRecord[];
  /** Exercise ids already in the routine (marked "En la rutina"; still selectable, blocks may repeat). */
  inRoutineIds: ReadonlySet<number>;
  onClose: () => void;
  /** Selected exercises in tap order. */
  onConfirm: (exercises: ExerciseRecord[]) => void;
};

const keyById = (item: ExerciseRecord): string => String(item.id);

type SelectableRowProps = {
  exercise: ExerciseRecord;
  selected: boolean;
  inRoutine: boolean;
  onToggle: (exerciseId: number) => void;
};

const SelectableExerciseRow = memo(function SelectableExerciseRow({
  exercise,
  selected,
  inRoutine,
  onToggle
}: SelectableRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const group = getMuscleGroupLabel(exercise.muscleGroup);
  const subtitle = inRoutine ? `${group} · En la rutina` : group;
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityLabel={`${exercise.name}, ${subtitle}`}
      accessibilityState={{ checked: selected }}
      haptic="selection"
      pressedScale={0.99}
      onPress={() => onToggle(exercise.id)}
      style={[styles.row, { minHeight: theme.size.rowMin, gap: theme.space.sm, paddingVertical: theme.space.xs }]}
    >
      <View style={styles.body}>
        <Text variant="body" numberOfLines={2}>
          {exercise.name}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Ionicons
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={theme.size.icon.md}
        color={selected ? theme.colors.accent : theme.colors.textTertiary}
      />
    </PressableScale>
  );
});

const Separator = (): React.JSX.Element => <Divider />;

/** Multi-select picker: search + muscle-group chips + checkmark list; one confirm adds every selection. */
export const AddExercisesSheet = ({
  visible,
  exercises,
  inRoutineIds,
  onClose,
  onConfirm
}: AddExercisesSheetProps): React.JSX.Element => {
  const { theme } = useTheme();
  const { height } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<GroupFilter>('all');
  const [selected, setSelected] = useState<number[]>([]);

  const filtered = useMemo(() => filterExercises(exercises, query, group), [exercises, query, group]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const handleToggle = useCallback((exerciseId: number) => {
    setSelected((previous) => toggleSelection(previous, exerciseId));
  }, []);

  const renderItem = useCallback<ListRenderItem<ExerciseRecord>>(
    ({ item }) => (
      <SelectableExerciseRow
        exercise={item}
        selected={selectedSet.has(item.id)}
        inRoutine={inRoutineIds.has(item.id)}
        onToggle={handleToggle}
      />
    ),
    [handleToggle, inRoutineIds, selectedSet]
  );

  const confirm = () => {
    const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
    onConfirm(selected.map((id) => byId.get(id)).filter((exercise): exercise is ExerciseRecord => exercise != null));
  };

  const count = selected.length;
  const confirmLabel = count === 0 ? 'Añadir ejercicios' : `Añadir ${count} ejercicio${count === 1 ? '' : 's'}`;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Añadir ejercicios"
      closeLabel="Cerrar selector de ejercicios"
      testID="routine-add-exercises-sheet"
    >
      {exercises.length === 0 ? (
        <EmptyState
          icon="barbell-outline"
          title="Tu biblioteca está vacía"
          description="No hay ejercicios en la biblioteca. Creá ejercicios desde la pestaña Ejercicios para poder componer una rutina."
        />
      ) : (
        <View style={{ gap: theme.space.sm }}>
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar por nombre"
            accessibilityLabel="Buscar ejercicios"
            clearable
            autoCorrect={false}
            returnKeyType="search"
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ marginHorizontal: -theme.space.gutter }}
            contentContainerStyle={{ gap: theme.space.xs, paddingHorizontal: theme.space.gutter }}
          >
            <Chip label="Todos" selected={group === 'all'} onPress={() => setGroup('all')} />
            {MUSCLE_GROUPS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={group === option.value}
                onPress={() => setGroup(group === option.value ? 'all' : option.value)}
              />
            ))}
          </ScrollView>
          <FlatList
            data={filtered}
            keyExtractor={keyById}
            renderItem={renderItem}
            ItemSeparatorComponent={Separator}
            keyboardShouldPersistTaps="handled"
            style={{ height: Math.round(height * 0.42) }}
            initialNumToRender={12}
            ListEmptyComponent={
              <EmptyState
                icon="search-outline"
                title="Sin resultados"
                description="Probá con otro nombre o grupo muscular."
                actionLabel="Limpiar filtros"
                onAction={() => {
                  setQuery('');
                  setGroup('all');
                }}
              />
            }
          />
          <Button
            label={confirmLabel}
            icon="add"
            size="lg"
            fullWidth
            disabled={count === 0}
            testID="routine-add-exercises-confirm"
            onPress={confirm}
          />
        </View>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  body: { flex: 1, gap: 2 }
});
