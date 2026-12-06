import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/build/react-navigation/elements';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MUSCLE_GROUPS, type MuscleGroupValue } from '@/src/constants/muscleGroups';
import { createGymRepository } from '@/src/db/gymRepository';
import {
  isExerciseDraftDirty,
  resolveExerciseBackPath,
  resolveReturnTo,
  validateExerciseDraft,
  type ExerciseDraft
} from '@/src/features/exercises';
import { useDiscardChangesGuard } from '@/src/features/routines';
import { useTheme } from '@/src/theme';
import {
  Button,
  Chip,
  ErrorState,
  ListGroup,
  ListRow,
  Screen,
  Skeleton,
  Text,
  TextField,
  triggerHaptic,
  useToast
} from '@/src/ui';
import { confirmAsync } from '@/src/utils/confirm';
import { toUserMessage } from '@/src/utils/userError';

const EMPTY_DRAFT: ExerciseDraft = { name: '', notes: '', muscleGroup: null };

export default function ExerciseFormScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const toast = useToast();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const params = useLocalSearchParams<{ exerciseId?: string; returnTo?: string | string[] }>();

  const rawExerciseId = params.exerciseId ?? 'new';
  const isCreateMode = rawExerciseId === 'new';
  const exerciseId = isCreateMode ? null : Number(rawExerciseId);

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroupValue | null>(null);
  const [initialDraft, setInitialDraft] = useState<ExerciseDraft>(EMPTY_DRAFT);

  const [nameError, setNameError] = useState<string | null>(null);
  const [muscleGroupError, setMuscleGroupError] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteStatus, setDeleteStatus] = useState<'idle' | 'deleting' | 'error'>('idle');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const returnTo = resolveReturnTo(params.returnTo);
  const dirty = status === 'ready' && isExerciseDraftDirty(initialDraft, { name, notes, muscleGroup });
  const allowLeave = useDiscardChangesGuard(dirty);

  const goBack = useCallback(() => {
    router.replace(resolveExerciseBackPath(returnTo));
  }, [returnTo, router]);

  const loadExercise = useCallback(async () => {
    if (isCreateMode) {
      setStatus('ready');
      return;
    }

    if (exerciseId == null || Number.isNaN(exerciseId)) {
      setStatus('error');
      return;
    }

    try {
      setStatus('loading');
      const exercise = await repository.getExerciseById(exerciseId);
      if (exercise == null) {
        setStatus('error');
        return;
      }

      const loaded: ExerciseDraft = {
        name: exercise.name,
        notes: exercise.notes ?? '',
        muscleGroup: (exercise.muscleGroup as MuscleGroupValue | null) ?? null
      };
      setName(loaded.name);
      setNotes(loaded.notes);
      setMuscleGroup(loaded.muscleGroup);
      setInitialDraft(loaded);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [exerciseId, isCreateMode, repository]);

  useEffect(() => {
    void loadExercise();
  }, [loadExercise]);

  const handleSave = async (): Promise<void> => {
    const validation = validateExerciseDraft({ name, notes, muscleGroup });
    setNameError(validation.nameError);
    setMuscleGroupError(validation.muscleGroupError);
    if (validation.nameError != null || validation.muscleGroupError != null) {
      triggerHaptic('warning');
      return;
    }

    try {
      setSaving(true);
      setSaveError(null);

      const payload = {
        name,
        notes,
        muscleGroup,
        ...(exerciseId != null ? { exerciseId } : {})
      };

      await repository.saveExercise(payload);

      triggerHaptic('success');
      toast.show({ message: 'Ejercicio guardado correctamente.', tone: 'success' });
      allowLeave();
      goBack();
    } catch (error) {
      setSaving(false);
      setSaveError(toUserMessage(error, 'No pudimos guardar el ejercicio. Reintentá en unos segundos.'));
    }
  };

  const handleDel = async (id: number | null): Promise<void> => {
    if (id == null) {
      return;
    }
    const confirmed = await confirmAsync({
      title: 'Eliminar ejercicio',
      message: '¿Estás seguro de que deseas eliminar este ejercicio? Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
      cancelLabel: 'Cancelar',
      destructive: true
    });
    if (!confirmed) {
      return;
    }
    try {
      setDeleteStatus('deleting');
      setDeleteError(null);
      await repository.deleteExercise(id);
      setDeleteStatus('idle');
      triggerHaptic('warning');
      allowLeave();
      goBack();
    } catch (error) {
      setDeleteStatus('error');
      setDeleteError(error instanceof Error ? error.message : 'Error al eliminar ejercicio');
    }
  };

  const title = isCreateMode ? 'Nuevo ejercicio' : 'Editar ejercicio';
  const deleting = deleteStatus === 'deleting';
  const busy = saving || deleting;

  if (status === 'error') {
    return (
      <Screen testID="exercise-form-screen">
        <Stack.Screen options={{ title }} />
        <ErrorState
          title="No pudimos abrir este ejercicio"
          description="Verificá que el ejercicio exista y volvé a intentarlo desde la biblioteca."
          onRetry={exerciseId != null && !Number.isNaN(exerciseId) ? () => void loadExercise() : undefined}
        />
        <Button label="Volver" variant="tertiary" onPress={goBack} />
      </Screen>
    );
  }

  if (status === 'loading') {
    return (
      <Screen testID="exercise-form-screen" scroll={false}>
        <Stack.Screen options={{ title }} />
        <View accessible accessibilityLabel="Cargando datos del ejercicio..." style={{ gap: theme.space.md }}>
          <Skeleton height={48} radius={theme.radius.input} />
          <View style={[styles.chips, { gap: theme.space.xs }]}>
            {[72, 88, 64, 96, 80, 70].map((width, index) => (
              <Skeleton key={index} width={width} height={theme.size.control} radius={theme.radius.control} />
            ))}
          </View>
          <Skeleton height={88} radius={theme.radius.input} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      testID="exercise-form-screen"
      scroll={false}
      padded={false}
      keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
    >
      <Stack.Screen options={{ title }} />
      <ScrollView
        style={styles.fill}
        contentContainerStyle={{
          gap: theme.space.lg,
          paddingHorizontal: theme.space.gutter,
          paddingTop: theme.space.md,
          paddingBottom: theme.space.xl
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <TextField
          label="Nombre"
          accessibilityLabel="Nombre del ejercicio"
          placeholder="Ej: Press banca"
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (nameError != null) setNameError(null);
          }}
          error={nameError}
          maxLength={80}
        />

        <View style={{ gap: theme.space.xs }}>
          <Text variant="subhead" tone="secondary">
            Grupo muscular principal
          </Text>
          <View style={[styles.chips, { gap: theme.space.xs }]}>
            {MUSCLE_GROUPS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={muscleGroup === option.value}
                onPress={() => {
                  setMuscleGroup(option.value);
                  setMuscleGroupError(null);
                }}
              />
            ))}
          </View>
          {muscleGroupError != null ? (
            <Text variant="footnote" tone="danger" accessibilityRole="alert">
              {muscleGroupError}
            </Text>
          ) : null}
        </View>

        <TextField
          label="Notas (opcional)"
          accessibilityLabel="Notas del ejercicio"
          placeholder="Ej: Mantener escápulas retraídas"
          multiline
          value={notes}
          onChangeText={setNotes}
          inputStyle={styles.notesInput}
        />

        {isCreateMode ? null : (
          <View style={{ gap: theme.space.xs, marginTop: theme.space.md }}>
            <ListGroup>
              <ListRow
                title={deleting ? 'Eliminando...' : 'Eliminar Ejercicio'}
                icon="trash-outline"
                destructive
                disabled={busy}
                onPress={() => {
                  void handleDel(exerciseId);
                }}
              />
            </ListGroup>
            {deleteStatus === 'error' && deleteError != null ? (
              <Text
                variant="footnote"
                tone="danger"
                accessibilityRole="alert"
                style={{ paddingHorizontal: theme.space.md }}
              >
                {deleteError}
              </Text>
            ) : null}
          </View>
        )}
      </ScrollView>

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
          label="Guardar ejercicio"
          accessibilityLabel={saving ? 'Guardando...' : 'Guardar ejercicio'}
          size="lg"
          fullWidth
          haptic={null}
          loading={saving}
          disabled={busy}
          testID="exercise-save"
          onPress={() => {
            void handleSave();
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  notesInput: { minHeight: 96, textAlignVertical: 'top' },
  bottomBar: { borderTopWidth: StyleSheet.hairlineWidth }
});
