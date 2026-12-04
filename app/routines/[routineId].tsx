import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/build/react-navigation/elements';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ListRenderItem } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createGymRepository, type ExerciseRecord, type RoutineRecord } from '@/src/db/gymRepository';
import { GroupedListSkeleton, GroupedRowSeparator, useGroupedRowStyle } from '@/src/features/exercises';
import {
  AddExercisesSheet,
  appendExercises,
  createBlockKeyFactory,
  insertBlockAt,
  isRoutineDraftDirty,
  moveBlock,
  removeBlockAt,
  RoutineBlockRow,
  toRoutineDraft,
  useDiscardChangesGuard,
  validateRoutineDraft,
  type RoutineBlock,
  type RoutineDraft
} from '@/src/features/routines';
import { useTheme } from '@/src/theme';
import {
  Button,
  easing,
  ErrorState,
  ListGroup,
  ListRow,
  Screen,
  SectionHeader,
  Skeleton,
  Text,
  TextField,
  triggerHaptic,
  useReducedMotion,
  useToast
} from '@/src/ui';
import { confirmAsync } from '@/src/utils/confirm';
import { toUserMessage } from '@/src/utils/userError';

/** Toasts sit above the sticky save bar. */
const TOAST_OFFSET = 88;
const EMPTY_DRAFT: RoutineDraft = { name: '', notes: '', exerciseIds: [] };

const keyByBlock = (block: RoutineBlock): string => block.key;

export default function RoutineFormScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const toast = useToast();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const reducedMotion = useReducedMotion();
  const groupedRowStyle = useGroupedRowStyle();
  const params = useLocalSearchParams<{ routineId?: string }>();

  const rawRoutineId = params.routineId ?? 'new';
  const isCreateMode = rawRoutineId === 'new';
  const routineId = isCreateMode ? null : Number(rawRoutineId);

  const [nextBlockKey] = useState(createBlockKeyFactory);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [blocks, setBlocks] = useState<RoutineBlock[]>([]);
  const [availableExercises, setAvailableExercises] = useState<ExerciseRecord[]>([]);
  const [initialDraft, setInitialDraft] = useState<RoutineDraft>(EMPTY_DRAFT);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [exercisesError, setExercisesError] = useState<string | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  /** Remounts the sheet on every open so search, filter and selection start fresh. */
  const [sheetSession, setSheetSession] = useState(0);

  /** Latest blocks, updated synchronously so stable row callbacks can read them. */
  const blocksRef = useRef<RoutineBlock[]>([]);
  const updateBlocks = useCallback((update: (current: RoutineBlock[]) => RoutineBlock[]) => {
    const next = update(blocksRef.current);
    if (next === blocksRef.current) return;
    blocksRef.current = next;
    setBlocks(next);
  }, []);

  const dirty = status === 'ready' && isRoutineDraftDirty(initialDraft, toRoutineDraft(name, notes, blocks));
  const allowLeave = useDiscardChangesGuard(dirty);

  const goBackToList = useCallback(() => {
    router.replace('/(tabs)/routines');
  }, [router]);

  const hydrateFromRoutine = useCallback(
    (routine: RoutineRecord): void => {
      const loaded = routine.exercises.map((exercise) => ({
        key: nextBlockKey(exercise.exerciseId),
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.exerciseName
      }));
      setName(routine.name);
      setNotes(routine.notes ?? '');
      blocksRef.current = loaded;
      setBlocks(loaded);
      setInitialDraft(toRoutineDraft(routine.name, routine.notes ?? '', loaded));
    },
    [nextBlockKey]
  );

  const loadData = useCallback(async () => {
    try {
      setStatus('loading');
      const exercisesPromise = repository.listExercises();

      if (!isCreateMode) {
        if (routineId == null || Number.isNaN(routineId)) {
          setStatus('error');
          return;
        }

        const [routine, exercises] = await Promise.all([repository.getRoutineById(routineId), exercisesPromise]);

        if (routine == null) {
          setStatus('error');
          return;
        }

        hydrateFromRoutine(routine);
        setAvailableExercises(exercises);
        setStatus('ready');
        return;
      }

      const exercises = await exercisesPromise;
      setAvailableExercises(exercises);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [hydrateFromRoutine, isCreateMode, repository, routineId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMoveUp = useCallback(
    (key: string) => {
      updateBlocks((current) => {
        const index = current.findIndex((block) => block.key === key);
        return moveBlock(current, index, index - 1);
      });
    },
    [updateBlocks]
  );

  const handleMoveDown = useCallback(
    (key: string) => {
      updateBlocks((current) => {
        const index = current.findIndex((block) => block.key === key);
        return moveBlock(current, index, index + 1);
      });
    },
    [updateBlocks]
  );

  /** No confirm: nothing is persisted until "Guardar rutina"; the toast offers Deshacer. */
  const handleRemove = useCallback(
    (key: string) => {
      const index = blocksRef.current.findIndex((block) => block.key === key);
      const { items, removed } = removeBlockAt(blocksRef.current, index);
      if (removed == null) return;
      updateBlocks(() => items);
      setSaveError(null);
      toast.show({
        message: `${removed.exerciseName} quitado de la rutina.`,
        actionLabel: 'Deshacer',
        onAction: () => updateBlocks((current) => insertBlockAt(current, index, removed)),
        bottomOffset: TOAST_OFFSET
      });
    },
    [toast, updateBlocks]
  );

  const openSheet = useCallback(() => {
    setSheetSession((value) => value + 1);
    setSheetVisible(true);
  }, []);
  const closeSheet = useCallback(() => setSheetVisible(false), []);

  const handleAddExercises = useCallback(
    (exercises: ExerciseRecord[]) => {
      setSheetVisible(false);
      if (exercises.length === 0) return;
      updateBlocks((current) => appendExercises(current, exercises, nextBlockKey));
      setExercisesError(null);
      setSaveError(null);
    },
    [nextBlockKey, updateBlocks]
  );

  const handleSave = async (): Promise<void> => {
    const validation = validateRoutineDraft(name, blocks);
    setNameError(validation.nameError);
    setExercisesError(validation.exercisesError);
    if (validation.nameError != null || validation.exercisesError != null) {
      triggerHaptic('warning');
      return;
    }

    try {
      setSaving(true);
      setSaveError(null);

      await repository.saveRoutine({
        ...(routineId != null ? { routineId } : {}),
        name,
        notes,
        exerciseIdsInOrder: blocks.map((block) => block.exerciseId)
      });

      triggerHaptic('success');
      toast.show({ message: 'Rutina guardada correctamente.', tone: 'success' });
      allowLeave();
      goBackToList();
    } catch (error) {
      setSaving(false);
      setSaveError(toUserMessage(error, 'No pudimos guardar la rutina. Reintentá en unos segundos.'));
    }
  };

  const handleDeleteRoutine = async (): Promise<void> => {
    if (!routineId) {
      return;
    }
    const confirmed = await confirmAsync({
      title: 'Eliminar rutina',
      message: '¿Estás seguro de que deseas eliminar toda esta rutina? Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
      cancelLabel: 'Cancelar',
      destructive: true
    });
    if (!confirmed) {
      return;
    }
    try {
      setDeleting(true);
      setSaveError(null);
      await repository.deleteRoutine(routineId);
      triggerHaptic('warning');
      allowLeave();
      goBackToList();
    } catch (error) {
      setDeleting(false);
      setSaveError(error instanceof Error ? error.message : 'Error al eliminar rutina');
    }
  };

  const inRoutineIds = useMemo(() => new Set(blocks.map((block) => block.exerciseId)), [blocks]);
  const blockCount = blocks.length;
  const renderBlock = useCallback<ListRenderItem<RoutineBlock>>(
    ({ item, index }) => (
      <RoutineBlockRow
        block={item}
        index={index}
        count={blockCount}
        rowStyle={groupedRowStyle(index, blockCount)}
        onMoveUp={handleMoveUp}
        onMoveDown={handleMoveDown}
        onRemove={handleRemove}
      />
    ),
    [blockCount, groupedRowStyle, handleMoveDown, handleMoveUp, handleRemove]
  );

  const title = isCreateMode ? 'Nueva rutina' : 'Editar rutina';
  const busy = saving || deleting;

  if (status === 'error') {
    return (
      <Screen testID="routine-form-screen">
        <Stack.Screen options={{ title }} />
        <ErrorState
          title="No pudimos abrir esta rutina"
          description="Verificá que exista y volvé a intentarlo desde la lista de rutinas."
          onRetry={routineId != null && !Number.isNaN(routineId) ? () => void loadData() : undefined}
        />
        <Button label="Volver a rutinas" variant="tertiary" onPress={goBackToList} />
      </Screen>
    );
  }

  if (status === 'loading') {
    return (
      <Screen testID="routine-form-screen" scroll={false}>
        <Stack.Screen options={{ title }} />
        <View accessible accessibilityLabel="Cargando formulario de rutina..." style={{ gap: theme.space.md }}>
          <Skeleton height={48} radius={theme.radius.input} />
          <Skeleton height={48} radius={theme.radius.input} />
          <GroupedListSkeleton rows={3} />
        </View>
      </Screen>
    );
  }

  const header = (
    <View style={{ gap: theme.space.md, paddingBottom: theme.space.xs }}>
      <TextField
        label="Nombre"
        accessibilityLabel="Nombre de la rutina"
        placeholder="Ej: Push A"
        value={name}
        onChangeText={(value) => {
          setName(value);
          if (nameError != null) setNameError(null);
        }}
        error={nameError}
        returnKeyType="next"
        maxLength={80}
      />
      <TextField
        label="Notas (opcional)"
        accessibilityLabel="Notas de la rutina"
        placeholder="Ej: Mantener 1 RIR en todos los compuestos"
        multiline
        value={notes}
        onChangeText={setNotes}
        inputStyle={styles.notesInput}
      />
      <SectionHeader title={blockCount > 0 ? `Ejercicios · ${blockCount}` : 'Ejercicios'} />
    </View>
  );

  const footer = (
    <View style={{ gap: theme.space.md, paddingTop: theme.space.md }}>
      <Button
        label="Añadir ejercicios"
        icon="add"
        variant="secondary"
        fullWidth
        disabled={busy}
        testID="routine-add-exercises"
        onPress={openSheet}
      />
      {exercisesError != null ? (
        <Text variant="footnote" tone="danger" accessibilityRole="alert">
          {exercisesError}
        </Text>
      ) : null}
      <Text variant="footnote" tone="secondary">
        El orden guardado se copiará igual cuando inicies una sesión desde esta rutina.
      </Text>
      {isCreateMode ? null : (
        <ListGroup style={{ marginTop: theme.space.md }}>
          <ListRow
            title={deleting ? 'Eliminando rutina...' : 'Eliminar rutina'}
            icon="trash-outline"
            destructive
            disabled={busy}
            onPress={() => {
              void handleDeleteRoutine();
            }}
          />
        </ListGroup>
      )}
    </View>
  );

  return (
    <Screen
      testID="routine-form-screen"
      scroll={false}
      padded={false}
      keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
    >
      <Stack.Screen options={{ title }} />
      <Animated.FlatList
        data={blocks}
        keyExtractor={keyByBlock}
        renderItem={renderBlock}
        extraData={renderBlock}
        {...(reducedMotion ? {} : { itemLayoutAnimation: LinearTransition.duration(200).easing(easing.standard) })}
        ItemSeparatorComponent={GroupedRowSeparator}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyBlocks,
              { backgroundColor: theme.colors.surface, borderRadius: theme.radius.group, padding: theme.space.md }
            ]}
          >
            <Text variant="headline">Todavía no hay ejercicios</Text>
            <Text variant="footnote" tone="secondary">
              Añadí ejercicios desde tu biblioteca. Podés repetir el mismo ejercicio en bloques independientes.
            </Text>
          </View>
        }
        contentContainerStyle={{
          paddingHorizontal: theme.space.gutter,
          paddingTop: theme.space.md,
          paddingBottom: theme.space.xl
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        removeClippedSubviews={false}
      />

      <View
        style={[
          styles.bottomBar,
          {
            gap: theme.space.xs,
            paddingHorizontal: theme.space.gutter,
            paddingTop: theme.space.xs,
            paddingBottom: insets.bottom + theme.space.xs,
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.separator
          }
        ]}
      >
        {saveError != null ? (
          <Text variant="footnote" tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">
            {saveError}
          </Text>
        ) : null}
        <Button
          label="Guardar rutina"
          accessibilityLabel={saving ? 'Guardando rutina...' : 'Guardar rutina'}
          size="lg"
          fullWidth
          haptic={null}
          loading={saving}
          disabled={busy}
          testID="routine-save"
          onPress={() => {
            void handleSave();
          }}
        />
      </View>

      <AddExercisesSheet
        key={sheetSession}
        visible={sheetVisible}
        exercises={availableExercises}
        inRoutineIds={inRoutineIds}
        onClose={closeSheet}
        onConfirm={handleAddExercises}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notesInput: { minHeight: 88, textAlignVertical: 'top' },
  emptyBlocks: { gap: 4 },
  bottomBar: { borderTopWidth: StyleSheet.hairlineWidth }
});
